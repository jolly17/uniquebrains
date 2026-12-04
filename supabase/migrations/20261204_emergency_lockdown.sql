-- Emergency fixes that need no app change. Run in the SQL editor in one go.
-- Written against the live policies as of 2026-12-04.

begin;

-- 1. nobody becomes admin by signing up or editing their own profile ---------

create or replace function public.handle_new_user()
returns trigger as $$
declare
  wanted text := new.raw_user_meta_data ->> 'role';
begin
  insert into public.profiles (id, email, first_name, last_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    case when wanted in ('student', 'instructor', 'parent') then wanted else 'student' end
  );
  return new;
end;
$$ language plpgsql security definer set search_path = '';

-- switching between student/instructor/parent is still allowed, the app does that
create or replace function public.guard_profile()
returns trigger as $$
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.role = 'admin' then new.role := 'student'; end if;
    new.is_suspended := false;
    return new;
  end if;
  if new.role is distinct from old.role and 'admin' in (new.role, old.role) then
    raise exception 'Not allowed to change this role';
  end if;
  if new.is_suspended is distinct from old.is_suspended then
    raise exception 'Not allowed to change suspension';
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = '';

drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before insert or update on public.profiles
  for each row execute function public.guard_profile();

-- 2. leftover debug function that hands out any profile -----------------------

drop function if exists public.debug_student_access(uuid);

-- these leak who submitted what. is_admin and user_enrolled_in_course stay open,
-- policies anon hits call them and would error without execute
revoke execute on function public.has_submitted_homework(uuid, uuid) from public, anon;
revoke execute on function public.get_homework_stats(uuid) from public, anon;
grant execute on function public.has_submitted_homework(uuid, uuid) to authenticated;
grant execute on function public.get_homework_stats(uuid) to authenticated;

-- 3. messages: dms stay between the two people, no posting as someone else ----

create or replace function public.can_post_message(course uuid, recipient uuid)
returns boolean as $$
  select
    exists (
      select 1 from public.courses c
      where c.id = course and c.instructor_id = auth.uid()
        and (recipient is null or exists (
          select 1 from public.enrollments e
          where e.course_id = course and e.student_id = recipient and e.status = 'active'))
    )
    or exists (
      select 1 from public.enrollments e
      join public.courses c on c.id = e.course_id
      where e.course_id = course and e.student_id = auth.uid() and e.status = 'active'
        and (recipient is null or recipient = c.instructor_id)
    );
$$ language sql stable security definer set search_path = '';

revoke execute on function public.can_post_message(uuid, uuid) from public, anon;
grant execute on function public.can_post_message(uuid, uuid) to authenticated;

drop policy if exists "Users can view messages in their courses" on public.messages;
drop policy if exists "Course participants can create messages" on public.messages;
drop policy if exists "Users can send messages in their courses" on public.messages;
drop policy if exists "Users can update own messages" on public.messages;

create policy "messages_select_participants" on public.messages for select
  using (
    sender_id = auth.uid()
    or recipient_id = auth.uid()
    or exists (select 1 from public.courses c
               where c.id = messages.course_id and c.instructor_id = auth.uid())
    or (recipient_id is null and exists (
          select 1 from public.enrollments e
          where e.course_id = messages.course_id and e.student_id = auth.uid()
            and e.status = 'active'))
  );

create policy "messages_insert_participants" on public.messages for insert
  with check (sender_id = auth.uid() and public.can_post_message(course_id, recipient_id));

create policy "messages_update_own" on public.messages for update
  using (sender_id = auth.uid())
  with check (sender_id = auth.uid() and public.can_post_message(course_id, recipient_id));

-- 4. enrollments: only published courses with room, and rows can't be moved ----

create or replace function public.course_open_for(course uuid, person uuid)
returns boolean as $$
  select exists (
    select 1 from public.courses c
    where c.id = course
      and c.is_published
      and c.instructor_id <> person
      and (c.enrollment_limit is null or (
        select count(*) from public.enrollments e
        where e.course_id = course and e.status = 'active') < c.enrollment_limit)
  );
$$ language sql stable security definer set search_path = '';

revoke execute on function public.course_open_for(uuid, uuid) from public, anon;
grant execute on function public.course_open_for(uuid, uuid) to authenticated;

drop policy if exists "Students can enroll in courses" on public.enrollments;
create policy "enrollments_student_insert" on public.enrollments for insert
  with check (
    student_id = auth.uid()
    and status = 'active'
    and public.course_open_for(course_id, auth.uid())
  );

create or replace function public.guard_enrollment()
returns trigger as $$
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    return new;
  end if;
  if new.course_id is distinct from old.course_id or new.student_id is distinct from old.student_id then
    raise exception 'Enrollments cannot be moved';
  end if;
  -- coming back after dropping out goes through the same checks as a new enrollment
  if new.student_id = auth.uid() and new.status = 'active' and old.status <> 'active'
     and not public.course_open_for(new.course_id, auth.uid()) then
    raise exception 'This course is not open for enrollment';
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = '';

drop trigger if exists guard_enrollment on public.enrollments;
create trigger guard_enrollment before update on public.enrollments
  for each row execute function public.guard_enrollment();

-- 5. students can't grade themselves -------------------------------------------

create or replace function public.guard_submission()
returns trigger as $$
begin
  if auth.uid() is null or public.is_admin(auth.uid()) or exists (
    select 1 from public.homework h join public.courses c on c.id = h.course_id
    where h.id = new.homework_id and c.instructor_id = auth.uid()
  ) then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.grade := null;
    new.feedback := null;
    new.graded_at := null;
    if new.status = 'graded' then new.status := 'submitted'; end if;
  else
    new.homework_id := old.homework_id;
    new.student_id := old.student_id;
    new.grade := old.grade;
    new.feedback := old.feedback;
    new.graded_at := old.graded_at;
    if new.status = 'graded' and old.status <> 'graded' then new.status := old.status; end if;
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = '';

drop trigger if exists guard_submission on public.submissions;
create trigger guard_submission before insert or update on public.submissions
  for each row execute function public.guard_submission();

-- 6. enrollment rows stop being public ----------------------------------------
-- until the app reads counts from enrollment_counts(), visitors see 0 enrolled on
-- course cards, and students sending a group message won't email classmates

drop policy if exists "Anyone can view enrollment counts for published courses" on public.enrollments;

create or replace function public.enrollment_counts(course_ids uuid[])
returns table (course_id uuid, active bigint) as $$
  select e.course_id, count(*)
  from public.enrollments e
  join public.courses c on c.id = e.course_id and c.is_published
  where e.course_id = any (course_ids) and e.status = 'active'
  group by e.course_id;
$$ language sql stable security definer set search_path = '';

grant execute on function public.enrollment_counts(uuid[]) to anon, authenticated;

commit;
