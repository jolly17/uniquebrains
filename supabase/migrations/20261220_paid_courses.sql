-- paid courses, money changes hands off site

alter table public.courses add column if not exists currency text not null default 'USD';
alter table public.courses drop constraint if exists courses_currency_known;
alter table public.courses add constraint courses_currency_known check (currency in ('USD','INR','GBP','EUR'));
alter table public.courses drop constraint if exists courses_price_positive;
alter table public.courses add constraint courses_price_positive check (price >= 0);
grant select (currency), insert (currency), update (currency) on public.courses to authenticated;
grant select (currency) on public.courses to anon;

-- the teacher's payment details, and the join link of paid courses
create table if not exists public.course_payment (
  course_id uuid primary key references public.courses(id) on delete cascade,
  instructions text not null check (length(instructions) <= 2000)
);
create table if not exists public.course_links (
  course_id uuid primary key references public.courses(id) on delete cascade,
  meeting_link text not null
);
alter table public.course_payment enable row level security;
alter table public.course_links enable row level security;
revoke all on public.course_payment, public.course_links from anon, authenticated;
grant select, insert, update, delete on public.course_payment to authenticated;
grant select on public.course_links to authenticated;

drop policy if exists payment_teach on public.course_payment;
create policy payment_teach on public.course_payment for all to authenticated
  using (public.teaches_course(course_id) or public.is_admin((select auth.uid())))
  with check (public.teaches_course(course_id) or public.is_admin((select auth.uid())));
drop policy if exists payment_asked on public.course_payment;
create policy payment_asked on public.course_payment for select to authenticated
  using (exists (select 1 from public.enrollments e where e.course_id = course_payment.course_id
    and e.student_id = (select auth.uid()) and e.status in ('pending','active','completed')));

drop policy if exists links_members on public.course_links;
create policy links_members on public.course_links for select to authenticated
  using (public.teaches_course(course_id) or public.takes_course(course_id)
    or public.is_admin((select auth.uid())));

-- keeps the link of a paid course out of the public courses row
create or replace function public.keep_paid_link_private() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.price > 0 then
    if new.meeting_link <> '' then
      insert into public.course_links (course_id, meeting_link) values (new.id, new.meeting_link)
        on conflict (course_id) do update set meeting_link = excluded.meeting_link;
    elsif new.meeting_link = '' then
      delete from public.course_links where course_id = new.id;
    end if;
    -- null means untouched, so this second pass stops here
    if new.meeting_link is not null then
      update public.courses set meeting_link = null where id = new.id;
    end if;
  else
    -- free again: the link goes back and nobody is left waiting to pay
    with gone as (delete from public.course_links where course_id = new.id returning meeting_link)
    update public.courses c set meeting_link = coalesce(nullif(new.meeting_link, ''), gone.meeting_link)
      from gone where c.id = new.id;
    update public.enrollments set status = 'active' where course_id = new.id and status = 'pending';
  end if;
  return null;
end $$;
drop trigger if exists keep_paid_link_private on public.courses;
create trigger keep_paid_link_private after insert or update of price, meeting_link on public.courses
  for each row execute function public.keep_paid_link_private();

-- pending people hold a seat
create or replace function public.course_open_for(course uuid, person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.courses c
    where c.id = course and c.is_published and c.instructor_id <> person
      and (c.enrollment_limit is null or (
        select count(*) from public.enrollments e
        where e.course_id = course and e.status in ('active','pending')) < c.enrollment_limit)
  );
$$;

create or replace function public.enrollment_counts(course_ids uuid[])
returns table(course_id uuid, active bigint)
language sql stable security definer set search_path = '' as $$
  select e.course_id, count(*)
  from public.enrollments e
  join public.courses c on c.id = e.course_id and c.is_published
  where e.course_id = any (course_ids) and e.status in ('active','pending')
  group by e.course_id;
$$;

-- what a new enrollment has to start as
create or replace function public.joins_as(course uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case when c.price > 0 then 'pending' else 'active' end from public.courses c where c.id = course;
$$;

drop policy if exists enrollments_student_insert on public.enrollments;
create policy enrollments_student_insert on public.enrollments for insert to authenticated
  with check (student_id = auth.uid() and status = public.joins_as(course_id)
    and public.course_open_for(course_id, auth.uid()));

create or replace function public.guard_enrollment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  student boolean := new.student_id = auth.uid();
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    return new;
  end if;
  if new.course_id is distinct from old.course_id or new.student_id is distinct from old.student_id then
    raise exception 'Enrollments cannot be moved';
  end if;
  if student then
    -- coming back after dropping out goes through the same checks as a new enrollment
    if new.status <> old.status and new.status <> 'dropped'
       and not (old.status in ('active','completed') and new.status in ('active','completed')) then
      if new.status <> public.joins_as(new.course_id)
         or not public.course_open_for(new.course_id, auth.uid()) then
        raise exception 'This course is not open for enrollment';
      end if;
    end if;
    -- the 7 days can't be pushed back
    if new.status = 'pending' and old.status = 'pending' then
      new.enrolled_at := old.enrolled_at;
    end if;
  end if;
  return new;
end $$;

-- the clock for unpaid requests is ours, not the browser's
create or replace function public.stamp_pending() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'pending' and (tg_op = 'INSERT' or old.status <> 'pending') then
    new.enrolled_at := now();
  end if;
  return new;
end $$;
drop trigger if exists stamp_pending on public.enrollments;
create trigger stamp_pending before insert or update on public.enrollments
  for each row execute function public.stamp_pending();

-- calendar invites once the teacher confirms
drop trigger if exists trigger_send_calendar_invite_on_confirm on public.enrollments;
create trigger trigger_send_calendar_invite_on_confirm after update on public.enrollments
  for each row when (old.status = 'pending' and new.status = 'active')
  execute function public.send_calendar_invite_on_enrollment();

-- sessions are for people who are in, not people still waiting or gone
drop policy if exists "Students can view sessions for enrolled courses" on public.sessions;
create policy "Students can view sessions for enrolled courses" on public.sessions for select
  using (public.takes_course(course_id) and (student_id is null or student_id = auth.uid()));

create or replace function public.claim_waitlist()
returns table (id uuid, course_id uuid, title text, email text, name text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  delete from public.course_waitlist w using public.enrollments e
    where e.course_id = w.course_id and e.student_id = w.user_id and e.status in ('active','pending');
  -- full again, so they hear about the next opening too
  update public.course_waitlist w set notified_at = null
    where w.notified_at is not null and not public.course_open_for(w.course_id, w.user_id);
  return query
    with claimed as (
      update public.course_waitlist w set notified_at = now()
      where w.notified_at is null and public.course_open_for(w.course_id, w.user_id)
      returning w.id, w.course_id, w.user_id
    )
    select claimed.id, c.id, c.title, p.email, coalesce(p.full_name, p.first_name, 'there')
    from claimed
    join public.courses c on c.id = claimed.course_id
    join public.profiles p on p.id = claimed.user_id;
end $$;

-- drops requests nobody confirmed and says who to tell
create or replace function public.expire_pending()
returns table (title text, email text, name text)
language sql security definer set search_path = '' as $$
  with gone as (
    update public.enrollments set status = 'dropped'
    where status = 'pending' and enrolled_at < now() - interval '7 days'
    returning course_id, student_id
  )
  select c.title, p.email, coalesce(p.full_name, p.first_name, 'there')
  from gone
  join public.courses c on c.id = gone.course_id
  join public.profiles p on p.id = gone.student_id;
$$;
revoke execute on function public.expire_pending() from public, anon, authenticated;
grant execute on function public.expire_pending() to service_role;

select cron.schedule('expire-pending-enrollments', '45 3 * * *', $$
  select net.http_post(
    url := 'https://wxfxvuvlpjxnyxhpquyw.supabase.co/functions/v1/expire-pending-enrollments',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')));
$$);

notify pgrst, 'reload schema';
