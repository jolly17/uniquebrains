-- verification policy and reported content (#19, #17).
-- claims expire after a year, admins recheck them, lapsed ones lose the badge. people can report posts.

begin;

-- 1. claims carry an expiry --------------------------------------------------------
alter table public.care_claims
  add column if not exists verified_until timestamptz,
  add column if not exists license_expires_at date;

-- claims approved before this get a year from their review
update public.care_claims
  set verified_until = coalesce(reviewed_at, created_at) + interval '1 year'
  where status = 'approved' and verified_until is null;

create index if not exists care_claims_verified_until on public.care_claims(verified_until)
  where status = 'approved';

-- people can't set their own expiry
drop policy if exists care_claims_insert_own on public.care_claims;
create policy care_claims_insert_own on public.care_claims for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and reason is null
    and verified_until is null
  );

-- 2. approve starts the year ---------------------------------------------------------
create or replace function public.approve_claim(claim uuid)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  c public.care_claims;
  owner uuid;
begin
  if not public.is_admin(auth.uid()) then raise exception 'Admins only'; end if;
  select * into c from public.care_claims where id = claim for update;
  if not found then raise exception 'Claim not found'; end if;
  if c.status <> 'pending' then raise exception 'This claim was already reviewed'; end if;

  select claimed_by into owner from public.care_resources where id = c.resource_id for update;
  if owner is not null and owner <> c.user_id then
    raise exception 'This listing already has a verified owner, revoke that claim first';
  end if;

  update public.care_claims
    set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), proof_url = null,
        verified_until = now() + interval '1 year'
    where id = claim;
  update public.care_resources set claimed_by = c.user_id where id = c.resource_id;
  update public.profiles
    set is_verified_professional = true, professional_title = c.profession
    where id = c.user_id;
  return c.proof_url;
end;
$$;

-- 3. recheck: another year, and a new licence date if the licence was renewed -----------
create or replace function public.reverify_claim(claim uuid, new_license_expiry date default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare c public.care_claims;
begin
  if not public.is_admin(auth.uid()) then raise exception 'Admins only'; end if;
  select * into c from public.care_claims where id = claim for update;
  if not found then raise exception 'Claim not found'; end if;
  if c.status <> 'approved' then raise exception 'Only approved claims can be re-verified'; end if;

  update public.care_claims
    set verified_until = now() + interval '1 year', reviewed_by = auth.uid(), reviewed_at = now(),
        license_expires_at = coalesce(new_license_expiry, license_expires_at)
    where id = claim;
end;
$$;

-- 4. one way to take a claim back, used by admins and the daily job -----------------------
create or replace function public.drop_claim(claim uuid, why text, who uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.care_claims;
  other text;
begin
  select * into c from public.care_claims where id = claim for update;
  if not found then raise exception 'Claim not found'; end if;
  if c.status <> 'approved' then raise exception 'Only approved claims can be revoked'; end if;

  update public.care_claims
    set status = 'rejected', reason = nullif(trim(why), ''), reviewed_by = who,
        reviewed_at = now()
    where id = claim;
  update public.care_resources set claimed_by = null
    where id = c.resource_id and claimed_by = c.user_id;

  select profession into other from public.care_claims
    where user_id = c.user_id and status = 'approved'
    order by reviewed_at desc limit 1;
  update public.profiles
    set is_verified_professional = other is not null, professional_title = other
    where id = c.user_id;
end;
$$;

create or replace function public.revoke_claim(claim uuid, why text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin(auth.uid()) then raise exception 'Admins only'; end if;
  perform public.drop_claim(claim, why, auth.uid());
end;
$$;

-- a month of grace after the date, then the badge goes. the claimant hears through notify()
create or replace function public.lapse_expired_claims()
returns int
language plpgsql security definer set search_path = '' as $$
declare
  c uuid;
  n int := 0;
begin
  for c in
    select id from public.care_claims
    where status = 'approved'
      and (verified_until < now() - interval '30 days'
           or license_expires_at < current_date - 30)
  loop
    perform public.drop_claim(c, 'Verification lapsed', null);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- the decision notice says so when the badge lapsed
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
    when old.status = 'approved' and new.status = 'rejected' and new.reason = 'Verification lapsed'
      then 'Your verification lapsed, send a new claim to renew it'
    when old.status = 'approved' and new.status = 'rejected' then 'Your claim was revoked'
  end;
  if headline is null then return new; end if;
  select id, name, milestone into r from public.care_resources where id = new.resource_id;
  perform public.notify(new.user_id, 'claim_decision', headline, r.name,
    case when r.id is null then '/' else '/care/' || r.milestone || '/' || r.id end);
  return new;
end;
$$;

revoke execute on function public.reverify_claim(uuid, date) from public, anon;
grant execute on function public.reverify_claim(uuid, date) to authenticated;
revoke execute on function public.drop_claim(uuid, text, uuid) from public, anon, authenticated;
revoke execute on function public.lapse_expired_claims() from public, anon, authenticated;
revoke execute on function public.notify_claim_decision() from public, anon, authenticated;

select cron.schedule('lapse-expired-claims', '30 3 * * *', $$ select public.lapse_expired_claims(); $$);

-- 5. reports ------------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_kind text not null check (target_kind in ('answer', 'question', 'listing', 'profile')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 3 and 1000),
  -- the page the reporter was on, so admins can open it
  link text check (link is null or (link like '/%' and char_length(link) <= 300)),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- one open report per person per post
create unique index if not exists reports_one_open
  on public.reports(reporter_id, target_kind, target_id) where status = 'open';
create index if not exists reports_status on public.reports(status, created_at desc);

alter table public.reports enable row level security;

create policy reports_select on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_admin(auth.uid())));

create policy reports_insert_own on public.reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open' and resolved_by is null and resolved_at is null
  );

create policy reports_admin_all on public.reports for all to authenticated
  using ((select public.is_admin(auth.uid())))
  with check ((select public.is_admin(auth.uid())));

revoke all on public.reports from anon;

-- who closed it and when is filled in here, not by the app
create or replace function public.stamp_report() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.resolved_by := case when new.status = 'open' then null else auth.uid() end;
    new.resolved_at := case when new.status = 'open' then null else now() end;
  end if;
  return new;
end;
$$;
drop trigger if exists stamp_report on public.reports;
create trigger stamp_report before update on public.reports
  for each row execute function public.stamp_report();

-- 6. admins hear about reports -----------------------------------------------------------------
create or replace function public.notification_types() returns text[]
language sql immutable set search_path = ''
as $$ select array['community_reply','enrollment_new','enrollment_dropped','chat_message',
                   'session_scheduled','session_changed','session_cancelled',
                   'professional_answer','claim_submitted','claim_decision','claim_dispute',
                   'course_capacity','course_review','new_course','followed_activity',
                   'report_submitted'] $$;

create or replace function public.notification_default(p_type text) returns text
language sql immutable set search_path = ''
as $$
  select case p_type
    when 'community_reply' then 'email'
    when 'professional_answer' then 'email'
    when 'enrollment_new' then 'email'
    when 'session_changed' then 'email'
    when 'session_cancelled' then 'email'
    when 'report_submitted' then 'email'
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

create or replace function public.notify_report_submitted() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.notify_admins('report_submitted', 'A ' || new.target_kind || ' was reported',
    left(new.reason, 120), '/admin/reports');
  return new;
end;
$$;
drop trigger if exists notify_report_submitted on public.reports;
create trigger notify_report_submitted after insert on public.reports
  for each row execute function public.notify_report_submitted();

revoke execute on function public.stamp_report(), public.notify_report_submitted()
  from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
