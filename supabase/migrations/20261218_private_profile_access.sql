-- step 1 of 2: only adds things, safe to run while the old site is still live

begin;

-- private columns: your own row, or anyone's for admins
create or replace function public.profile_details(ids uuid[] default null)
returns setof public.profiles
language sql stable security definer set search_path = '' as $$
  select * from public.profiles
  where (ids is null or id = any (ids))
    and (id = auth.uid() or (select public.is_admin(auth.uid())));
$$;

-- instructors see the learning needs of their own students, nothing else private
create or replace function public.student_needs(course uuid)
returns table (student_id uuid, neurodiversity_profile text[])
language sql stable security definer set search_path = '' as $$
  select p.id, p.neurodiversity_profile
  from public.enrollments e
  join public.courses c on c.id = e.course_id
  join public.profiles p on p.id = e.student_id
  where e.course_id = course and e.status <> 'dropped'
    and (c.instructor_id = auth.uid() or public.is_admin(auth.uid()));
$$;

-- author ids that stay empty on anonymous posts
alter table public.questions add column if not exists public_author_id uuid
  generated always as (case when is_anonymous then null else author_id end) stored
  references public.profiles(id) on delete cascade;
alter table public.answers add column if not exists public_author_id uuid
  generated always as (case when is_anonymous then null else author_id end) stored
  references public.profiles(id) on delete cascade;
alter table public.content_comments add column if not exists public_user_id uuid
  generated always as (case when is_anonymous then null else user_id end) stored;

-- so people can still edit and delete their own anonymous posts
create or replace function public.my_anonymous_posts()
returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.questions where is_anonymous and author_id = auth.uid()
  union all
  select id from public.answers where is_anonymous and author_id = auth.uid()
  union all
  select id from public.content_comments where is_anonymous and user_id = auth.uid();
$$;

revoke execute on function public.profile_details(uuid[]) from public, anon;
revoke execute on function public.student_needs(uuid) from public, anon;
revoke execute on function public.my_anonymous_posts() from public, anon;
grant execute on function public.profile_details(uuid[]) to authenticated;
grant execute on function public.student_needs(uuid) to authenticated;
grant execute on function public.my_anonymous_posts() to authenticated;

-- email functions send to profiles.email, so it has to be the login address
create or replace function public.guard_profile()
returns trigger as $$
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    return new;
  end if;
  select u.email into new.email from auth.users u where u.id = new.id;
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

notify pgrst, 'reload schema';

commit;
