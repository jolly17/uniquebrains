-- Privacy fixes, part 1. Additive or invisible to the old frontend: apply BEFORE deploying.
-- Part 2 (20261235) hides the real name columns, apply it AFTER the new frontend is live.

begin;

-- 1. real names -----------------------------------------------------------------
-- column grants can't depend on the row, so public people get a copy of their name
alter table public.profiles
  add column if not exists shown_first_name text,
  add column if not exists shown_last_name text,
  add column if not exists shown_full_name text,
  add column if not exists shown_avatar_url text;

grant select (shown_first_name, shown_last_name, shown_full_name, shown_avatar_url)
  on public.profiles to anon, authenticated;

-- public = chose it, verified, teaches a published course, or on a practice team
create or replace function public.set_shown_name()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  open boolean := new.identity_mode = 'public'
    or coalesce(new.is_verified_professional, false)
    or exists (select 1 from public.courses c where c.instructor_id = new.id and c.is_published)
    or exists (select 1 from public.care_members m where m.user_id = new.id and m.status = 'active');
begin
  new.shown_first_name := case when open then new.first_name end;
  new.shown_last_name := case when open then new.last_name end;
  -- full_name is generated, so it isn't filled in yet here
  new.shown_full_name := case when open then new.first_name || ' ' || new.last_name end;
  new.shown_avatar_url := case when open then new.avatar_url end;
  return new;
end $$;

-- zz so it runs after the guard triggers
drop trigger if exists zz_shown_name on public.profiles;
create trigger zz_shown_name before insert or update on public.profiles
  for each row execute function public.set_shown_name();

-- touching the profile makes the trigger above work it out again
create or replace function public.refresh_shown_name()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  ids uuid[];
begin
  if tg_table_name = 'courses' then
    if tg_op = 'UPDATE' and old.is_published is not distinct from new.is_published
       and old.instructor_id is not distinct from new.instructor_id then
      return null;
    end if;
    ids := array[
      case when tg_op <> 'INSERT' then old.instructor_id end,
      case when tg_op <> 'DELETE' then new.instructor_id end];
  else
    ids := array[
      case when tg_op <> 'INSERT' then old.user_id end,
      case when tg_op <> 'DELETE' then new.user_id end];
  end if;
  update public.profiles set shown_first_name = null where id = any (ids);
  return null;
end $$;

revoke execute on function public.set_shown_name(), public.refresh_shown_name()
  from public, anon, authenticated;

-- no column list: is_published can be changed by another trigger
drop trigger if exists refresh_shown_name on public.courses;
create trigger refresh_shown_name after insert or update or delete on public.courses
  for each row execute function public.refresh_shown_name();
drop trigger if exists refresh_shown_name on public.care_members;
create trigger refresh_shown_name after insert or update or delete on public.care_members
  for each row execute function public.refresh_shown_name();

-- backfill
update public.profiles set shown_first_name = null;

-- real names for the people you have a reason to see
create or replace function public.member_names(ids uuid[])
returns table (id uuid, first_name text, last_name text, full_name text, avatar_url text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.first_name, p.last_name, p.full_name, p.avatar_url
  from public.profiles p
  where p.id = any (ids) and (
    p.shown_first_name is not null
    or p.id = auth.uid()
    or public.is_admin(auth.uid())
    -- your students
    or exists (
      select 1 from public.enrollments e
      join public.courses c on c.id = e.course_id
      where e.student_id = p.id and c.instructor_id = auth.uid())
    -- your teachers, and classmates who posted in the group chat
    or exists (
      select 1 from public.enrollments mine
      join public.courses c on c.id = mine.course_id
      where mine.student_id = auth.uid() and mine.status in ('active', 'completed')
        and (c.instructor_id = p.id or exists (
          select 1 from public.messages m
          where m.course_id = c.id and m.sender_id = p.id and m.recipient_id is null)))
  );
$$;

revoke execute on function public.member_names(uuid[]) from public;
grant execute on function public.member_names(uuid[]) to anon, authenticated;

-- 2. votes ----------------------------------------------------------------------
-- totals live in vote_count (kept by definer triggers), so only your own rows are needed
drop policy if exists "Votes are viewable by everyone" on public.votes;
drop policy if exists votes_read_own on public.votes;
create policy votes_read_own on public.votes for select to authenticated
  using (user_id = (select auth.uid()));

-- 3. chat attachments -----------------------------------------------------------
-- you can open a file if you uploaded it or can read a message that sent it.
-- messages rls applies inside the subquery. the sender check stops borrowing paths
drop policy if exists "Course participants can view attachments" on storage.objects;
drop policy if exists course_attachments_read on storage.objects;
create policy course_attachments_read on storage.objects for select to authenticated
  using (
    bucket_id = 'course-attachments' and (
      owner_id = (select auth.uid())::text
      or exists (
        select 1 from public.messages m
        where m.attachment_url = objects.name and m.sender_id::text = objects.owner_id)
    )
  );

-- 4. unused helpers that told any member about other people's homework ----------
revoke execute on function public.get_homework_stats(uuid) from public, anon, authenticated;
revoke execute on function public.has_submitted_homework(uuid, uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
