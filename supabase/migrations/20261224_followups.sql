-- notification follow-ups (#17, #19): professional answers, claims, capacity, reviews,
-- claim disputes, the claimant edit log, the daily digest and unsubscribe. adds things only

begin;

-- 1. types ------------------------------------------------------------------------
create or replace function public.notification_types() returns text[]
language sql immutable set search_path = ''
as $$ select array['community_reply','enrollment_new','enrollment_dropped','chat_message',
                   'session_scheduled','session_changed','session_cancelled',
                   'professional_answer','claim_submitted','claim_decision','claim_dispute',
                   'course_capacity','course_review'] $$;

create or replace function public.notification_default(p_type text) returns text
language sql immutable set search_path = ''
as $$
  select case p_type
    when 'community_reply' then 'email'
    when 'professional_answer' then 'email'
    when 'enrollment_new' then 'email'
    when 'session_changed' then 'email'
    when 'session_cancelled' then 'email'
    when 'chat_message' then 'digest'
    when 'course_capacity' then 'digest'
    when 'course_review' then 'digest'
    when 'enrollment_dropped' then 'in_app'
    when 'session_scheduled' then 'in_app'
    when 'claim_submitted' then 'in_app'
    when 'claim_decision' then 'in_app'
    when 'claim_dispute' then 'in_app'
  end
$$;

-- 2. the people who run the site hear about claims and disputes ------------------------
create or replace function public.notify_admins(p_type text, p_title text, p_body text, p_link text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare a uuid;
begin
  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a, p_type, p_title, p_body, p_link);
  end loop;
end;
$$;
revoke execute on function public.notify_admins(text, text, text, text) from public, anon, authenticated;

-- 3. a verified professional answered your question -------------------------------------
create or replace function public.notify_community_reply() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  q record;
  parent_author uuid;
  link text;
  pro boolean;
begin
  select qu.author_id, qu.title, t.slug into q
  from public.questions qu left join public.topics t on t.id = qu.topic_id
  where qu.id = new.question_id;
  if q is null then return new; end if;
  link := '/community/' || coalesce(q.slug, '') || '/question/' || new.question_id;

  -- anonymous answers never show the badge
  select coalesce(is_verified_professional, false) and not coalesce(new.is_anonymous, false) into pro
  from public.profiles where id = new.author_id;

  if new.parent_id is not null then
    select author_id into parent_author from public.answers where id = new.parent_id;
    if parent_author <> new.author_id then
      perform public.notify(parent_author, 'community_reply', 'New reply to your answer', q.title, link);
    end if;
  end if;
  if q.author_id <> new.author_id and q.author_id is distinct from parent_author then
    if coalesce(pro, false) then
      perform public.notify(q.author_id, 'professional_answer',
        'A verified professional answered your question', q.title, link);
    else
      perform public.notify(q.author_id, 'community_reply', 'New answer to your question', q.title, link);
    end if;
  end if;
  return new;
end;
$$;

-- 4. claims -----------------------------------------------------------------------------
create or replace function public.notify_claim_submitted() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare listing text;
begin
  select name into listing from public.care_resources where id = new.resource_id;
  perform public.notify_admins('claim_submitted', 'A claim needs review', listing, '/admin/claims');
  return new;
end;
$$;
drop trigger if exists notify_claim_submitted on public.care_claims;
create trigger notify_claim_submitted after insert on public.care_claims
  for each row execute function public.notify_claim_submitted();

-- the reason is left out, it can be personal. they see it on the listing page
create or replace function public.notify_claim_decision() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  headline text;
begin
  if new.status is not distinct from old.status then return new; end if;
  headline := case
    when old.status = 'pending' and new.status = 'approved' then 'Your claim was approved'
    when old.status = 'pending' and new.status = 'rejected' then 'Your claim was not approved'
    when old.status = 'approved' and new.status = 'rejected' then 'Your claim was revoked'
  end;
  if headline is null then return new; end if;
  select id, name, milestone into r from public.care_resources where id = new.resource_id;
  perform public.notify(new.user_id, 'claim_decision', headline, r.name,
    case when r.id is null then '/' else '/care/' || r.milestone || '/' || r.id end);
  return new;
end;
$$;
drop trigger if exists notify_claim_decision on public.care_claims;
create trigger notify_claim_decision after update of status on public.care_claims
  for each row execute function public.notify_claim_decision();

-- 5. course nearly full, full, and new reviews -------------------------------------------
create or replace function public.notify_course_capacity() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  c record;
  taken int;
begin
  if not (new.status in ('active','pending') and (tg_op = 'INSERT' or old.status = 'dropped')) then
    return new;
  end if;
  select id, title, instructor_id, enrollment_limit into c from public.courses where id = new.course_id;
  if c is null or c.enrollment_limit is null then return new; end if;
  select count(*) into taken from public.enrollments e
    where e.course_id = c.id and e.status in ('active','pending');

  if taken = c.enrollment_limit then
    perform public.notify(c.instructor_id, 'course_capacity', 'Your course is full', c.title,
      '/teach/course/' || c.id || '/manage?tab=students');
  elsif taken = ceil(c.enrollment_limit * 0.8) then
    perform public.notify(c.instructor_id, 'course_capacity', 'Your course is nearly full', c.title,
      '/teach/course/' || c.id || '/manage?tab=students');
  end if;
  return new;
end;
$$;
drop trigger if exists notify_course_capacity on public.enrollments;
create trigger notify_course_capacity after insert or update of status on public.enrollments
  for each row execute function public.notify_course_capacity();

create or replace function public.notify_course_review() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare c record;
begin
  select id, title, instructor_id into c from public.courses where id = new.course_id;
  if c is null or c.instructor_id = new.student_id then return new; end if;
  perform public.notify(c.instructor_id, 'course_review', 'New review on your course', c.title,
    '/courses/' || c.id);
  return new;
end;
$$;
drop trigger if exists notify_course_review on public.reviews;
create trigger notify_course_review after insert on public.reviews
  for each row execute function public.notify_course_review();

-- 6. disputes: anyone signed in can say a claimed listing is theirs or is wrong ---------------
create table if not exists public.care_claim_disputes (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.care_resources(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null check (char_length(message) between 10 and 1000),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create unique index if not exists care_claim_disputes_one_open
  on public.care_claim_disputes(resource_id, user_id) where status = 'open';

alter table public.care_claim_disputes enable row level security;

create policy care_claim_disputes_select on public.care_claim_disputes for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin(auth.uid())));
create policy care_claim_disputes_insert_own on public.care_claim_disputes for insert to authenticated
  with check (
    user_id = (select auth.uid()) and status = 'open' and resolved_at is null
    and exists (select 1 from public.care_resources r where r.id = resource_id and r.claimed_by is not null)
  );
create policy care_claim_disputes_admin on public.care_claim_disputes for all to authenticated
  using ((select public.is_admin(auth.uid())))
  with check ((select public.is_admin(auth.uid())));

create or replace function public.notify_claim_dispute() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare listing text;
begin
  select name into listing from public.care_resources where id = new.resource_id;
  perform public.notify_admins('claim_dispute', 'A claim was disputed', listing, '/admin/claims');
  return new;
end;
$$;
drop trigger if exists notify_claim_dispute on public.care_claim_disputes;
create trigger notify_claim_dispute after insert on public.care_claim_disputes
  for each row execute function public.notify_claim_dispute();

-- 7. what claimants change on their listing, admins read it -------------------------------
create table if not exists public.care_resource_edits (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.care_resources(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  changes jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists care_resource_edits_resource on public.care_resource_edits(resource_id, created_at desc);

alter table public.care_resource_edits enable row level security;
create policy care_resource_edits_admin on public.care_resource_edits for select to authenticated
  using ((select public.is_admin(auth.uid())));
revoke insert, update, delete, truncate on public.care_resource_edits from anon, authenticated;

create or replace function public.log_claimant_edit() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare diff jsonb;
begin
  if auth.uid() is null or old.claimed_by is distinct from auth.uid() or public.is_admin(auth.uid()) then
    return new;
  end if;
  select jsonb_object_agg(n.key, jsonb_build_object('from', o.value, 'to', n.value)) into diff
  from jsonb_each(to_jsonb(new)) n
  join jsonb_each(to_jsonb(old)) o using (key)
  where n.value is distinct from o.value and n.key <> 'updated_at';
  if diff is not null then
    insert into public.care_resource_edits (resource_id, user_id, changes) values (new.id, auth.uid(), diff);
  end if;
  return new;
end;
$$;
drop trigger if exists log_claimant_edit on public.care_resources;
create trigger log_claimant_edit after update on public.care_resources
  for each row execute function public.log_claimant_edit();

-- 8. daily digest ---------------------------------------------------------------------------
alter table public.notifications add column if not exists digested_at timestamptz;
create index if not exists notifications_digest_pending on public.notifications (created_at)
  where digested_at is null and read_at is null;

-- the edge function marks rows as sent, people still can't change anything else
create or replace function public.guard_notification_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (select auth.uid()) is null then return new; end if;
  if (new.id, new.user_id, new.type, new.title, new.body, new.link, new.created_at, new.digested_at)
     is distinct from (old.id, old.user_id, old.type, old.title, old.body, old.link, old.created_at, old.digested_at) then
    raise exception 'Only read_at can change';
  end if;
  return new;
end;
$$;

-- unread digest items from the last day, marked as taken so two runs can't both send them
create or replace function public.claim_digest()
returns table (id uuid, user_id uuid, email text, name text, title text, body text, link text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
    with taken as (
      update public.notifications n set digested_at = now()
      where n.digested_at is null and n.read_at is null
        and n.created_at > now() - interval '24 hours'
        and public.notification_channel(n.user_id, n.type) = 'digest'
      returning n.id, n.user_id, n.title, n.body, n.link, n.created_at
    )
    select taken.id, taken.user_id, p.email, coalesce(p.first_name, p.full_name, 'there'),
           taken.title, taken.body, taken.link
    from taken join public.profiles p on p.id = taken.user_id
    where p.email is not null
    order by taken.user_id, taken.created_at;
end $$;
revoke execute on function public.claim_digest() from public, anon, authenticated;
grant execute on function public.claim_digest() to service_role;

-- 9. unsubscribe: a type goes off, 'digest' moves every digest type to the bell only ----------
create or replace function public.unsubscribe_notifications(p_user uuid, p_type text) returns void
language plpgsql security definer set search_path = ''
as $$
declare t text;
begin
  if p_type = 'digest' then
    for t in select unnest(public.notification_types()) loop
      if public.notification_channel(p_user, t) = 'digest' then
        insert into public.notification_preferences (user_id, type, channel) values (p_user, t, 'in_app')
        on conflict (user_id, type) do update set channel = 'in_app', updated_at = now();
      end if;
    end loop;
  elsif p_type = any (public.notification_types()) then
    insert into public.notification_preferences (user_id, type, channel) values (p_user, p_type, 'off')
    on conflict (user_id, type) do update set channel = 'off', updated_at = now();
  end if;
end;
$$;
revoke execute on function public.unsubscribe_notifications(uuid, text) from public, anon, authenticated;
grant execute on function public.unsubscribe_notifications(uuid, text) to service_role;

revoke execute on function
  public.notify_community_reply(), public.notify_claim_submitted(), public.notify_claim_decision(),
  public.notify_course_capacity(), public.notify_course_review(), public.notify_claim_dispute(),
  public.log_claimant_edit(), public.guard_notification_update()
  from public, anon, authenticated;

-- once a day at 08:00 UTC. needs send-daily-digest deployed with --no-verify-jwt
select cron.schedule('send-daily-digest', '0 8 * * *', $cmd$
  select net.http_post(
    url := 'https://wxfxvuvlpjxnyxhpquyw.supabase.co/functions/v1/send-daily-digest',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')));
$cmd$);

notify pgrst, 'reload schema';

commit;
