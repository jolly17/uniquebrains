-- homework and course resources. safe to run on top of the old tables, run in one go

begin;

-- tables ----------------------------------------------------------------------

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);
alter table public.resources
  add column if not exists description text,
  add column if not exists resource_type text not null default 'link',
  add column if not exists file_url text, -- path in the course-files bucket
  add column if not exists link_url text,
  add column if not exists file_size integer,
  add column if not exists file_type text;
alter table public.resources alter column file_url drop not null;
alter table public.resources drop constraint if exists resources_resource_type_check;
alter table public.resources add constraint resources_resource_type_check
  check (resource_type in ('document', 'video', 'link', 'image', 'file', 'other'));
alter table public.resources drop constraint if exists resources_link_is_web;
alter table public.resources add constraint resources_link_is_web
  check (link_url is null or link_url ~* '^https?://') not valid;

create table if not exists public.homework (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null,
  created_at timestamptz not null default now()
);
alter table public.homework
  add column if not exists due_date timestamptz,
  add column if not exists submission_type text not null default 'text',
  add column if not exists is_published boolean not null default false;
alter table public.homework alter column due_date drop not null;
alter table public.homework drop constraint if exists homework_submission_type_check;
alter table public.homework add constraint homework_submission_type_check
  check (submission_type in ('text', 'file', 'checkmark'));

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  homework_id uuid not null references public.homework(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  unique (homework_id, student_id)
);
alter table public.submissions
  add column if not exists content text,
  add column if not exists file_url text, -- path in the course-files bucket
  add column if not exists grade integer,
  add column if not exists feedback text,
  add column if not exists graded_at timestamptz,
  add column if not exists status text not null default 'submitted';

-- who is who. definer so policies don't recurse through courses/enrollments ----

create or replace function public.teaches_course(course uuid)
returns boolean as $$
  select exists (select 1 from public.courses c
                 where c.id = course and c.instructor_id = auth.uid());
$$ language sql stable security definer set search_path = '';

create or replace function public.takes_course(course uuid)
returns boolean as $$
  select exists (select 1 from public.enrollments e
                 where e.course_id = course and e.student_id = auth.uid()
                   and e.status in ('active', 'completed'));
$$ language sql stable security definer set search_path = '';

revoke execute on function public.teaches_course(uuid), public.takes_course(uuid) from public, anon;
grant execute on function public.teaches_course(uuid), public.takes_course(uuid) to authenticated;

-- policies. old ones are a mess of generations, so start over ------------------

do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in ('resources', 'homework', 'submissions')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.resources enable row level security;
alter table public.homework enable row level security;
alter table public.submissions enable row level security;

create policy resources_admin on public.resources for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy homework_admin on public.homework for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy submissions_admin on public.submissions for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy resources_read on public.resources for select to authenticated
  using (public.teaches_course(course_id) or public.takes_course(course_id));
create policy resources_teach on public.resources for all to authenticated
  using (public.teaches_course(course_id))
  with check (public.teaches_course(course_id));

create policy homework_read on public.homework for select to authenticated
  using (public.teaches_course(course_id)
    or (is_published and public.takes_course(course_id)));
create policy homework_teach on public.homework for all to authenticated
  using (public.teaches_course(course_id))
  with check (public.teaches_course(course_id));

-- the inner select on homework is itself filtered by homework_read
create policy submissions_read on public.submissions for select to authenticated
  using (student_id = auth.uid() or exists (
    select 1 from public.homework h
    where h.id = homework_id and public.teaches_course(h.course_id)));
create policy submissions_hand_in on public.submissions for insert to authenticated
  with check (student_id = auth.uid() and exists (
    select 1 from public.homework h
    where h.id = homework_id and h.is_published and public.takes_course(h.course_id)));
create policy submissions_redo on public.submissions for update to authenticated
  using (student_id = auth.uid() and status <> 'graded')
  with check (student_id = auth.uid());
create policy submissions_review on public.submissions for update to authenticated
  using (exists (select 1 from public.homework h
                 where h.id = homework_id and public.teaches_course(h.course_id)))
  with check (exists (select 1 from public.homework h
                      where h.id = homework_id and public.teaches_course(h.course_id)));

-- students can't review themselves, instructors can't rewrite the work
create or replace function public.guard_submission()
returns trigger as $$
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    new.homework_id := old.homework_id;
    new.student_id := old.student_id;
  end if;
  if exists (select 1 from public.homework h
             where h.id = new.homework_id and public.teaches_course(h.course_id)) then
    if tg_op = 'UPDATE' then
      new.content := old.content;
      new.file_url := old.file_url;
      new.submitted_at := old.submitted_at;
    end if;
    return new;
  end if;
  new.grade := null;
  new.feedback := null;
  new.graded_at := null;
  new.status := 'submitted';
  new.submitted_at := now();
  return new;
end;
$$ language plpgsql security definer set search_path = '';

drop trigger if exists guard_submission on public.submissions;
create trigger guard_submission before insert or update on public.submissions
  for each row execute function public.guard_submission();

-- private files: <course>/resources/<name> and <course>/submissions/<student>/<name>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('course-files', 'course-files', false, 10485760, array[
  'application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain', 'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'audio/mpeg', 'audio/mp4', 'audio/wav', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists course_files_read on storage.objects;
drop policy if exists course_files_add on storage.objects;
drop policy if exists course_files_remove on storage.objects;

-- case keeps the uuid casts away from other buckets
create policy course_files_read on storage.objects for select to authenticated
  using (case when bucket_id = 'course-files' then
    public.teaches_course((storage.foldername(name))[1]::uuid)
    or ((storage.foldername(name))[2] = 'resources'
        and public.takes_course((storage.foldername(name))[1]::uuid))
    or ((storage.foldername(name))[2] = 'submissions'
        and (storage.foldername(name))[3] = auth.uid()::text)
  else false end);

create policy course_files_add on storage.objects for insert to authenticated
  with check (case when bucket_id = 'course-files' then
    ((storage.foldername(name))[2] = 'resources'
      and public.teaches_course((storage.foldername(name))[1]::uuid))
    or ((storage.foldername(name))[2] = 'submissions'
      and (storage.foldername(name))[3] = auth.uid()::text
      and public.takes_course((storage.foldername(name))[1]::uuid))
  else false end);

create policy course_files_remove on storage.objects for delete to authenticated
  using (case when bucket_id = 'course-files' then
    public.teaches_course((storage.foldername(name))[1]::uuid)
    or ((storage.foldername(name))[2] = 'submissions'
      and (storage.foldername(name))[3] = auth.uid()::text)
  else false end);

commit;
