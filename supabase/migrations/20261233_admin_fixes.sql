-- suspension that actually does something, and a claim revoke that ends the membership

begin;

-- 1. suspension ------------------------------------------------------------------
create or replace function public.is_suspended(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = uid and is_suspended);
$$;
-- policies run it for visitors too
grant execute on function public.is_suspended(uuid) to anon, authenticated;

-- admins have no update policy on other people's profiles
create or replace function public.set_suspended(p_user uuid, p_suspended boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin(auth.uid()) then raise exception 'Admins only'; end if;
  if public.is_admin(p_user) then raise exception 'Admins cannot be suspended'; end if;
  update public.profiles set is_suspended = p_suspended where id = p_user;
  if not found then raise exception 'Profile not found'; end if;
  -- fires the webhook that rebuilds the static course pages
  update public.courses set updated_at = now() where instructor_id = p_user;
end $$;
revoke execute on function public.set_suspended(uuid, boolean) from public, anon;
grant execute on function public.set_suspended(uuid, boolean) to authenticated;

-- courses keep is_published, so unsuspending brings back exactly what was there
drop policy if exists courses_public_published on public.courses;
create policy courses_public_published on public.courses for select
  using (is_published = true and not public.is_suspended(instructor_id));

drop policy if exists courses_not_suspended on public.courses;
create policy courses_not_suspended on public.courses as restrictive for insert
  with check (not public.is_suspended(instructor_id));

-- also covers rejoining and the waitlist
create or replace function public.course_open_for(course uuid, person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.courses c
    where c.id = course and c.is_published and c.instructor_id <> person
      and not public.is_suspended(c.instructor_id)
      and (c.enrollment_limit is null or (
        select count(*) from public.enrollments e
        where e.course_id = course and e.status in ('active','pending')) < c.enrollment_limit)
  );
$$;

create or replace function public.notify_new_course() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r uuid;
begin
  if not new.is_published or new.category is null or public.is_suspended(new.instructor_id) then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.is_published then return new; end if;
  for r in select f.user_id from public.follows f
           where f.kind = 'course_category' and f.target = new.category
             and f.user_id is distinct from new.instructor_id loop
    perform public.notify(r, 'new_course', 'New course in a category you follow', new.title,
      '/courses/' || new.id);
  end loop;
  return new;
end $$;

-- 2. claims ------------------------------------------------------------------------
-- revoking also ends the team membership, which is what grants edit rights
create or replace function public.drop_claim(claim uuid, why text, who uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.care_claims;
  title text;
begin
  select * into c from public.care_claims where id = claim for update;
  if not found then raise exception 'Claim not found'; end if;
  if c.status <> 'approved' then raise exception 'Only approved claims can be revoked'; end if;

  update public.care_claims
    set status = 'rejected', reason = nullif(trim(why), ''), reviewed_by = who,
        reviewed_at = now()
    where id = claim;
  -- the care_members trigger resyncs claimed_by
  update public.care_members
    set status = 'ended', ended_at = current_date, ended_reason = 'claim_revoked'
    where resource_id = c.resource_id and user_id = c.user_id and status = 'active';
  update public.care_resources set claimed_by = null
    where id = c.resource_id and claimed_by = c.user_id;

  -- a credential still earns the badge. older claims (they have verified_until) earn it alone
  perform public.refresh_professional_flag(c.user_id);
  select profession into title from public.care_claims
    where user_id = c.user_id and status = 'approved' and verified_until is not null
    order by reviewed_at desc nulls last limit 1;
  if title is not null then
    update public.profiles
      set is_verified_professional = true,
          professional_title = coalesce(professional_title, title)
      where id = c.user_id;
  end if;
end $$;

-- replaced by approve_request and reject_request, these skip the team tables
revoke execute on function public.approve_claim(uuid) from authenticated;
revoke execute on function public.reject_claim(uuid, text) from authenticated;

commit;
