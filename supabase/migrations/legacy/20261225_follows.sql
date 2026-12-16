-- follows (#17): topics, course categories and questions. adds things only

begin;

-- 1. who follows what. people only ever see their own rows ----------------------------
create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('topic','course_category','question')),
  target text not null check (char_length(target) between 1 and 100),
  created_at timestamptz not null default now(),
  unique (user_id, kind, target)
);
create index if not exists follows_target on public.follows (kind, target);

alter table public.follows enable row level security;

create policy "read own follows" on public.follows
  for select to authenticated using (user_id = (select auth.uid()));
create policy "add own follows" on public.follows
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "remove own follows" on public.follows
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.follows from anon;
revoke update, truncate on public.follows from authenticated;

-- 2. types ---------------------------------------------------------------------------
create or replace function public.notification_types() returns text[]
language sql immutable set search_path = ''
as $$ select array['community_reply','enrollment_new','enrollment_dropped','chat_message',
                   'session_scheduled','session_changed','session_cancelled',
                   'professional_answer','claim_submitted','claim_decision','claim_dispute',
                   'course_capacity','course_review','new_course','followed_activity'] $$;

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
    when 'new_course' then 'digest'
    when 'followed_activity' then 'digest'
    when 'enrollment_dropped' then 'in_app'
    when 'session_scheduled' then 'in_app'
    when 'claim_submitted' then 'in_app'
    when 'claim_decision' then 'in_app'
    when 'claim_dispute' then 'in_app'
  end
$$;

-- 3. a new course in a category you follow -----------------------------------------------
create or replace function public.notify_new_course() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare r uuid;
begin
  if not new.is_published or new.category is null then return new; end if;
  if tg_op = 'UPDATE' and old.is_published then return new; end if;
  for r in select f.user_id from public.follows f
           where f.kind = 'course_category' and f.target = new.category
             and f.user_id is distinct from new.instructor_id loop
    perform public.notify(r, 'new_course', 'New course in a category you follow', new.title,
      '/courses/' || new.id);
  end loop;
  return new;
end;
$$;
drop trigger if exists notify_new_course on public.courses;
create trigger notify_new_course after insert or update of is_published on public.courses
  for each row execute function public.notify_new_course();

-- 4. a new question in a topic you follow ---------------------------------------------------
create or replace function public.notify_followed_topic() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  slug text;
  r uuid;
begin
  if new.topic_id is null then return new; end if;
  select t.slug into slug from public.topics t where t.id = new.topic_id;
  for r in select f.user_id from public.follows f
           where f.kind = 'topic' and f.target = new.topic_id::text
             and f.user_id is distinct from new.author_id loop
    perform public.notify(r, 'followed_activity', 'New question in a topic you follow', new.title,
      '/community/' || coalesce(slug, '') || '/question/' || new.id);
  end loop;
  return new;
end;
$$;
drop trigger if exists notify_followed_topic on public.questions;
create trigger notify_followed_topic after insert on public.questions
  for each row execute function public.notify_followed_topic();

-- 5. a new answer on a question you follow. the asker and the person replied to
-- already hear about it through community_reply, so they're left out here --------------------
create or replace function public.notify_followed_question() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  q record;
  parent_author uuid;
  r uuid;
begin
  select qu.author_id, qu.title, t.slug into q
  from public.questions qu left join public.topics t on t.id = qu.topic_id
  where qu.id = new.question_id;
  if q is null then return new; end if;
  if new.parent_id is not null then
    select author_id into parent_author from public.answers where id = new.parent_id;
  end if;
  for r in select f.user_id from public.follows f
           where f.kind = 'question' and f.target = new.question_id::text
             and f.user_id is distinct from new.author_id
             and f.user_id is distinct from q.author_id
             and f.user_id is distinct from parent_author loop
    perform public.notify(r, 'followed_activity', 'New answer on a question you follow', q.title,
      '/community/' || coalesce(q.slug, '') || '/question/' || new.question_id);
  end loop;
  return new;
end;
$$;
drop trigger if exists notify_followed_question on public.answers;
create trigger notify_followed_question after insert on public.answers
  for each row execute function public.notify_followed_question();

revoke execute on function
  public.notify_new_course(), public.notify_followed_topic(), public.notify_followed_question()
  from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
