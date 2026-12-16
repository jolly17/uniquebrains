-- notification centre, p1 events. the old notifications table from 003 was never used by the app, keep it aside
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'notifications' and column_name = 'is_read') then
    alter table public.notifications rename to notifications_legacy;
    drop index if exists public.idx_notifications_user_id, public.idx_notifications_is_read,
      public.idx_notifications_created_at, public.idx_notifications_type;
  end if;
end $$;

-- types, and how loud each is until the person chooses. email means the bell plus an email,
-- digest means the bell plus a daily digest (sending digests comes later)
create or replace function public.notification_types() returns text[]
language sql immutable set search_path = ''
as $$ select array['community_reply','enrollment_new','enrollment_dropped','chat_message',
                   'session_scheduled','session_changed','session_cancelled'] $$;

create or replace function public.notification_default(p_type text) returns text
language sql immutable set search_path = ''
as $$
  select case p_type
    when 'community_reply' then 'email'
    when 'enrollment_new' then 'email'
    when 'session_changed' then 'email'
    when 'session_cancelled' then 'email'
    when 'chat_message' then 'digest'
    when 'enrollment_dropped' then 'in_app'
    when 'session_scheduled' then 'in_app'
  end
$$;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (public.notification_default(type) is not null),
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_created on public.notifications (user_id, created_at desc);
create index notifications_user_unread on public.notifications (user_id) where read_at is null;

create table public.notification_preferences (
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (public.notification_default(type) is not null),
  channel text not null check (channel in ('in_app','email','digest','off')),
  updated_at timestamptz not null default now(),
  primary key (user_id, type)
);

alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;

create policy "read own notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "mark own notifications" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "read own preferences" on public.notification_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "add own preferences" on public.notification_preferences
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "change own preferences" on public.notification_preferences
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- only the triggers below create rows, people can only mark them read.
-- no column grants (they break count embeds), a trigger keeps updates to read_at instead
revoke all on public.notifications from anon;
revoke insert, delete, truncate on public.notifications from authenticated;
revoke all on public.notification_preferences from anon;
revoke delete, truncate on public.notification_preferences from authenticated;

create or replace function public.guard_notification_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (new.id, new.user_id, new.type, new.title, new.body, new.link, new.created_at)
     is distinct from (old.id, old.user_id, old.type, old.title, old.body, old.link, old.created_at) then
    raise exception 'Only read_at can change';
  end if;
  return new;
end;
$$;
create trigger guard_notification_update before update on public.notifications
  for each row execute function public.guard_notification_update();

-- what the settings page shows: every type with the saved or default channel
create or replace function public.notification_settings() returns table (type text, channel text)
language sql stable set search_path = ''
as $$
  select t, coalesce(p.channel, public.notification_default(t))
  from unnest(public.notification_types()) t
  left join public.notification_preferences p on p.user_id = (select auth.uid()) and p.type = t
$$;
revoke execute on function public.notification_settings() from public, anon;
grant execute on function public.notification_settings() to authenticated;

-- someone else's channel is private, so these two are for the db and the edge functions only
create or replace function public.notification_channel(p_user uuid, p_type text) returns text
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select channel from public.notification_preferences where user_id = p_user and type = p_type),
    public.notification_default(p_type))
$$;

-- of these people, the ones who want an email for this type
create or replace function public.notification_email_users(p_users uuid[], p_type text) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select u from unnest(p_users) u where public.notification_channel(u, p_type) = 'email'
$$;

create or replace function public.notify(p_user uuid, p_type text, p_title text, p_body text, p_link text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_user is null or coalesce(public.notification_channel(p_user, p_type), 'off') = 'off' then
    return;
  end if;
  -- one unread of the same thing is enough, so a burst of messages or sessions is one line
  if exists (select 1 from public.notifications n
             where n.user_id = p_user and n.type = p_type and n.title = p_title
               and n.link is not distinct from p_link and n.read_at is null
               and n.created_at > now() - interval '10 minutes') then
    return;
  end if;
  insert into public.notifications (user_id, type, title, body, link)
  values (p_user, p_type, left(p_title, 120), left(p_body, 100), p_link);
end;
$$;

revoke execute on function public.notification_channel(uuid, text) from public, anon, authenticated;
revoke execute on function public.notification_email_users(uuid[], text) from public, anon, authenticated;
revoke execute on function public.notify(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.notification_channel(uuid, text) to service_role;
grant execute on function public.notification_email_users(uuid[], text) to service_role;

-- events. bodies are the course or question title only, never names or message text
create or replace function public.notify_community_reply() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  q record;
  parent_author uuid;
  link text;
begin
  select qu.author_id, qu.title, t.slug into q
  from public.questions qu left join public.topics t on t.id = qu.topic_id
  where qu.id = new.question_id;
  if q is null then return new; end if;
  link := '/community/' || coalesce(q.slug, '') || '/question/' || new.question_id;

  if new.parent_id is not null then
    select author_id into parent_author from public.answers where id = new.parent_id;
    if parent_author <> new.author_id then
      perform public.notify(parent_author, 'community_reply', 'New reply to your answer', q.title, link);
    end if;
  end if;
  if q.author_id <> new.author_id and q.author_id is distinct from parent_author then
    perform public.notify(q.author_id, 'community_reply', 'New answer to your question', q.title, link);
  end if;
  return new;
end;
$$;
create trigger notify_community_reply after insert on public.answers
  for each row execute function public.notify_community_reply();

create or replace function public.notify_enrollment() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  c record;
  joined boolean;
begin
  select id, title, instructor_id into c from public.courses where id = new.course_id;
  -- a deleted course, or the teacher acting on their own roster
  if c is null or c.instructor_id = (select auth.uid()) then return new; end if;

  joined := new.status in ('active','pending')
    and (tg_op = 'INSERT' or old.status in ('dropped'));
  if joined then
    perform public.notify(c.instructor_id, 'enrollment_new',
      case when new.status = 'pending' then 'A student wants a place' else 'New student enrolled' end,
      c.title, '/teach/course/' || c.id || '/manage?tab=students');
  elsif tg_op = 'UPDATE' and old.status = 'active' and new.status = 'dropped' then
    perform public.notify(c.instructor_id, 'enrollment_dropped', 'A student left',
      c.title, '/teach/course/' || c.id || '/manage?tab=students');
  end if;
  return new;
end;
$$;
create trigger notify_enrollment after insert or update of status on public.enrollments
  for each row execute function public.notify_enrollment();

create or replace function public.notify_chat_message() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  c record;
  r uuid;
begin
  select id, title, instructor_id into c from public.courses where id = new.course_id;
  if c is null then return new; end if;

  if new.recipient_id is not null then
    perform public.notify(new.recipient_id, 'chat_message', 'New message in a course', c.title,
      case when new.recipient_id = c.instructor_id then '/teach/course/' || c.id || '/manage'
           else '/learn/course/' || c.id || '/view' end);
    return new;
  end if;

  for r in select e.student_id from public.enrollments e
           where e.course_id = c.id and e.status = 'active' and e.student_id <> new.sender_id loop
    perform public.notify(r, 'chat_message', 'New message in a course', c.title, '/learn/course/' || c.id || '/view');
  end loop;
  if c.instructor_id <> new.sender_id then
    perform public.notify(c.instructor_id, 'chat_message', 'New message in a course', c.title,
      '/teach/course/' || c.id || '/manage');
  end if;
  return new;
end;
$$;
create trigger notify_chat_message after insert on public.messages
  for each row execute function public.notify_chat_message();

-- sessions tell the active students of the course
create or replace function public.notify_course_students(p_course uuid, p_type text, p_title text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  course_title text;
  r uuid;
begin
  select title into course_title from public.courses where id = p_course;
  if course_title is null then return; end if;
  for r in select student_id from public.enrollments where course_id = p_course and status = 'active' loop
    perform public.notify(r, p_type, p_title, course_title, '/learn/course/' || p_course || '/view');
  end loop;
end;
$$;
revoke execute on function public.notify_course_students(uuid, text, text) from public, anon, authenticated;

create or replace function public.notify_session_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'scheduled' then
      perform public.notify_course_students(new.course_id, 'session_scheduled', 'New session scheduled');
    end if;
  elsif tg_op = 'DELETE' then
    if old.status = 'scheduled' and old.session_date > now() then
      perform public.notify_course_students(old.course_id, 'session_cancelled', 'A session was cancelled');
    end if;
    return old;
  elsif new.status = 'cancelled' and old.status <> 'cancelled' then
    perform public.notify_course_students(new.course_id, 'session_cancelled', 'A session was cancelled');
  elsif new.status = 'scheduled' and new.session_date is distinct from old.session_date then
    perform public.notify_course_students(new.course_id, 'session_changed', 'A session time changed');
  end if;
  return new;
end;
$$;
create trigger notify_session_change after insert or update of status, session_date or delete on public.sessions
  for each row execute function public.notify_session_change();

revoke execute on function
  public.notify_community_reply(), public.notify_enrollment(), public.notify_chat_message(),
  public.notify_session_change(), public.guard_notification_update()
  from public, anon, authenticated;

-- the bell's unread count updates live
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
