-- last seat race + class email rate limit

-- one lock per course, then count with a fresh snapshot, so two people can't both take the last seat
create or replace function public.check_enrollment_room(course uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare lim int;
begin
  perform pg_advisory_xact_lock(hashtext(course::text));
  select enrollment_limit into lim from public.courses where id = course;
  if lim is not null and (
    select count(*) from public.enrollments e where e.course_id = course and e.status in ('active','pending')
  ) >= lim then
    raise exception 'This course is full';
  end if;
end $$;
revoke execute on function public.check_enrollment_room(uuid) from public, anon, authenticated;

create or replace function public.enrollment_room_on_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status in ('active','pending') then
    perform public.check_enrollment_room(new.course_id);
  end if;
  return new;
end $$;
revoke execute on function public.enrollment_room_on_insert() from public, anon, authenticated;
drop trigger if exists enrollment_room_insert on public.enrollments;
create trigger enrollment_room_insert before insert on public.enrollments
  for each row execute function public.enrollment_room_on_insert();

-- coming back after dropping out takes a seat too
create or replace function public.enrollment_room_on_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status in ('dropped') and new.status in ('active','pending') then
    perform public.check_enrollment_room(new.course_id);
  end if;
  return new;
end $$;
revoke execute on function public.enrollment_room_on_update() from public, anon, authenticated;
drop trigger if exists enrollment_room_update on public.enrollments;
create trigger enrollment_room_update before update on public.enrollments
  for each row execute function public.enrollment_room_on_update();

-- one row per class email
create table if not exists public.bulk_email_log (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  sender_id uuid references auth.users(id) on delete set null,
  sent_at timestamptz not null default now()
);
create index if not exists bulk_email_log_course_idx on public.bulk_email_log (course_id, sent_at desc);
alter table public.bulk_email_log enable row level security;
