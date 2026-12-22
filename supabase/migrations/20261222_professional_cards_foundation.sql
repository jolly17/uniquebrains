-- PR 1: Database foundation for professional credentials, care card memberships,
-- and extended care_claims / care_resources (#69). Additive + idempotent, no UI changes.

begin;

-- 1. professional_credentials -------------------------------------------------------
create table if not exists public.professional_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  profession text not null check (char_length(profession) between 2 and 100),
  country text not null check (country ~ '^[A-Z]{2}$'),
  regulator text not null check (char_length(regulator) between 2 and 200),
  license_number text not null check (char_length(license_number) between 2 and 100),
  license_expires_at date,
  proof_url text check (char_length(proof_url) <= 500),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'lapsed', 'revoked')),
  reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  verified_until timestamptz,
  created_at timestamptz not null default now()
);

-- one live credential per person, regulator and licence number
create unique index if not exists professional_credentials_one_live
  on public.professional_credentials(user_id, regulator, license_number)
  where status in ('pending', 'approved');

-- the same licence cannot be approved for two different people
create unique index if not exists professional_credentials_licence_once
  on public.professional_credentials(regulator, license_number)
  where status = 'approved';

create index if not exists professional_credentials_expiry
  on public.professional_credentials(verified_until)
  where status = 'approved';

alter table public.professional_credentials enable row level security;

drop policy if exists professional_credentials_select on public.professional_credentials;
create policy professional_credentials_select on public.professional_credentials
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin(auth.uid())));

drop policy if exists professional_credentials_insert_own on public.professional_credentials;
create policy professional_credentials_insert_own on public.professional_credentials
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reason is null
    and reviewed_by is null
    and reviewed_at is null
    and verified_until is null
  );

drop policy if exists professional_credentials_admin_all on public.professional_credentials;
create policy professional_credentials_admin_all on public.professional_credentials
  for all to authenticated
  using ((select public.is_admin(auth.uid())))
  with check ((select public.is_admin(auth.uid())));

revoke all on public.professional_credentials from anon;

-- 2. free_email_domains -------------------------------------------------------------
create table if not exists public.free_email_domains (
  domain text primary key check (domain = lower(trim(domain)) and domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$')
);

alter table public.free_email_domains enable row level security;

drop policy if exists free_email_domains_select on public.free_email_domains;
create policy free_email_domains_select on public.free_email_domains
  for select to authenticated
  using (true);

drop policy if exists free_email_domains_admin_all on public.free_email_domains;
create policy free_email_domains_admin_all on public.free_email_domains
  for all to authenticated
  using ((select public.is_admin(auth.uid())))
  with check ((select public.is_admin(auth.uid())));

revoke all on public.free_email_domains from anon;

insert into public.free_email_domains (domain) values
  ('gmail.com'),
  ('googlemail.com'),
  ('yahoo.com'),
  ('yahoo.co.uk'),
  ('yahoo.co.in'),
  ('ymail.com'),
  ('rocketmail.com'),
  ('outlook.com'),
  ('hotmail.com'),
  ('hotmail.co.uk'),
  ('live.com'),
  ('msn.com'),
  ('icloud.com'),
  ('me.com'),
  ('mac.com'),
  ('proton.me'),
  ('protonmail.com'),
  ('pm.me'),
  ('aol.com'),
  ('zoho.com'),
  ('gmx.com'),
  ('gmx.net'),
  ('mail.com'),
  ('fastmail.com'),
  ('tutanota.com'),
  ('tuta.io'),
  ('hey.com'),
  ('yandex.com'),
  ('rediffmail.com')
on conflict (domain) do nothing;

-- 3. extend care_claims -------------------------------------------------------------
alter table public.care_claims
  add column if not exists type text not null default 'claim'
    check (type in ('claim', 'join', 'create')),
  add column if not exists role text not null default 'owner'
    check (role in ('owner', 'practitioner')),
  add column if not exists credential_id uuid references public.professional_credentials(id) on delete set null,
  add column if not exists work_email text
    check (work_email is null or char_length(work_email) <= 200),
  add column if not exists email_token_hash text,
  add column if not exists email_token_expires_at timestamptz,
  add column if not exists email_confirmed_at timestamptz,
  add column if not exists domain_matches boolean,
  add column if not exists owner_decision text
    check (owner_decision in ('approved', 'rejected')),
  add column if not exists owner_decided_by uuid references public.profiles(id) on delete set null,
  add column if not exists owner_decided_at timestamptz,
  add column if not exists auto_approved boolean not null default false,
  add column if not exists escalated_at timestamptz,
  add column if not exists expires_at timestamptz not null default now() + interval '30 days';

alter table public.care_claims drop constraint if exists care_claims_status_check;
alter table public.care_claims add constraint care_claims_status_check
  check (status in ('awaiting_email', 'awaiting_owner', 'pending', 'approved', 'rejected', 'expired'));

drop index if exists public.care_claims_one_pending;
create unique index if not exists care_claims_one_open
  on public.care_claims(resource_id, user_id)
  where status in ('awaiting_email', 'awaiting_owner', 'pending');

create index if not exists care_claims_owner_queue
  on public.care_claims(resource_id, status)
  where type = 'join';

drop policy if exists care_claims_insert_own on public.care_claims;
create policy care_claims_insert_own on public.care_claims
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and reason is null
    and verified_until is null
    and auto_approved = false
    and owner_decision is null
    and owner_decided_by is null
    and owner_decided_at is null
    and email_confirmed_at is null
    and domain_matches is null
  );

-- 4. extend care_resources (before care_members policies reference r.status) --------
alter table public.care_resources
  add column if not exists status text not null default 'published'
    check (status in ('pending', 'published', 'hidden')),
  add column if not exists kind text not null default 'practice'
    check (kind in ('practice', 'solo', 'organization')),
  add column if not exists service_mode text not null default 'in_person'
    check (service_mode in ('in_person', 'online', 'both')),
  add column if not exists created_by uuid references public.profiles(id) on delete set null,
  add column if not exists edits_frozen boolean not null default false;

-- 5. care_members -------------------------------------------------------------------
create table if not exists public.care_members (
  resource_id uuid not null references public.care_resources(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'practitioner')),
  status text not null default 'active' check (status in ('active', 'ended')),
  credential_id uuid references public.professional_credentials(id) on delete set null,
  request_id uuid references public.care_claims(id) on delete set null,
  started_at date not null default current_date,
  ended_at date,
  ended_reason text,
  created_at timestamptz not null default now(),
  primary key (resource_id, user_id, started_at),
  check (status = 'active' or ended_at is not null)
);

-- one active membership per person per card, and at most one active owner per card
create unique index if not exists care_members_one_active
  on public.care_members(resource_id, user_id)
  where status = 'active';

create unique index if not exists care_members_one_owner
  on public.care_members(resource_id)
  where status = 'active' and role = 'owner';

create index if not exists care_members_user
  on public.care_members(user_id)
  where status = 'active';

alter table public.care_members enable row level security;

drop policy if exists care_members_select_published on public.care_members;
create policy care_members_select_published on public.care_members
  for select
  using (
    exists (
      select 1 from public.care_resources r
      where r.id = resource_id and r.status = 'published'
    )
  );

drop policy if exists care_members_select_own_or_admin on public.care_members;
create policy care_members_select_own_or_admin on public.care_members
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin(auth.uid())));

revoke insert, update, delete, truncate on public.care_members from anon, authenticated;

-- 5b. care_resources derived columns, constraints, and RLS --------------------------

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'care_resources' and column_name = 'website_domain'
  ) then
    alter table public.care_resources
      add column website_domain text generated always as (
        nullif(lower(regexp_replace(coalesce(website, ''), '^https?://(www\.)?([^/:?#]+).*$', '\2')), '')
      ) stored;
  end if;
end $$;

alter table public.care_resources alter column coordinates drop not null;
alter table public.care_resources alter column address drop not null;

alter table public.care_resources drop constraint if exists care_resources_place_check;
alter table public.care_resources add constraint care_resources_place_check
  check (service_mode = 'online' or (coordinates is not null and address is not null));

create index if not exists care_resources_website_domain
  on public.care_resources(website_domain);

-- Helper to break RLS recursion between care_resources and care_members
create or replace function public.is_care_member(p_resource uuid, p_user uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (
    select 1 from public.care_members m
    where m.resource_id = p_resource and m.user_id = p_user
  );
$$;

revoke execute on function public.is_care_member(uuid, uuid) from public;
grant execute on function public.is_care_member(uuid, uuid) to anon, authenticated;

drop policy if exists "care_resources_public_read" on public.care_resources;
create policy "care_resources_public_read" on public.care_resources
  for select
  using (
    status = 'published'
    or (
      (select auth.uid()) is not null
      and (
        created_by = (select auth.uid())
        or public.is_care_member(id, (select auth.uid()))
        or (select public.is_admin(auth.uid()))
      )
    )
  );

-- 6. sync claimed_by with care_members, derived professional flag, and edit guards --
create or replace function public.sync_care_resource_claimed_by()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  target_resource uuid;
  new_owner uuid;
begin
  target_resource := case when tg_op = 'DELETE' then old.resource_id else new.resource_id end;

  select m.user_id into new_owner
  from public.care_members m
  where m.resource_id = target_resource
    and m.role = 'owner'
    and m.status = 'active'
  limit 1;

  update public.care_resources
  set claimed_by = new_owner
  where id = target_resource
    and claimed_by is distinct from new_owner;

  return coalesce(new, old);
end;
$$;

revoke execute on function public.sync_care_resource_claimed_by() from public, anon, authenticated;

drop trigger if exists sync_care_resource_claimed_by on public.care_members;
create trigger sync_care_resource_claimed_by
  after insert or update of role, status, user_id or delete on public.care_members
  for each row execute function public.sync_care_resource_claimed_by();

create or replace function public.refresh_professional_flag(p_user uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  select profession into t
  from public.professional_credentials
  where user_id = p_user and status = 'approved'
  order by reviewed_at desc nulls last, created_at desc
  limit 1;

  update public.profiles
  set is_verified_professional = (t is not null),
      professional_title = t
  where id = p_user;
end;
$$;

revoke execute on function public.refresh_professional_flag(uuid) from public, anon, authenticated;

drop policy if exists care_resources_claimant_update on public.care_resources;
create policy care_resources_claimant_update on public.care_resources
  for update to authenticated
  using (
    exists (
      select 1 from public.care_members m
      where m.resource_id = id
        and m.user_id = (select auth.uid())
        and m.role = 'owner'
        and m.status = 'active'
    )
  )
  with check (
    exists (
      select 1 from public.care_members m
      where m.resource_id = id
        and m.user_id = (select auth.uid())
        and m.role = 'owner'
        and m.status = 'active'
    )
  );

create or replace function public.guard_care_resource()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  free text[] := array['phone', 'email', 'website', 'tags', 'hours', 'description', 'updated_at'];
begin
  if auth.uid() is null or pg_trigger_depth() > 1 or public.is_admin(auth.uid()) then
    return new;
  end if;
  if new.claimed_by is distinct from old.claimed_by then
    raise exception 'Not allowed to change who owns a listing';
  end if;
  if old.edits_frozen then
    raise exception 'Edits are frozen on this listing';
  end if;
  if exists (
    select 1 from public.care_members m
    where m.resource_id = old.id
      and m.user_id = auth.uid()
      and m.role = 'owner'
      and m.status = 'active'
  ) and (to_jsonb(new) - free) is distinct from (to_jsonb(old) - free) then
    raise exception 'You can only edit contact details, services, hours and description';
  end if;
  return new;
end;
$$;

create or replace function public.log_claimant_edit()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare diff jsonb;
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    return new;
  end if;
  if not exists (
    select 1 from public.care_members m
    where m.resource_id = new.id
      and m.user_id = auth.uid()
      and m.role = 'owner'
      and m.status = 'active'
  ) then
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

-- 7. idempotent backfill ------------------------------------------------------------
insert into public.professional_credentials (
  user_id, profession, country, regulator, license_number, license_expires_at,
  proof_url, status, reviewed_by, reviewed_at, verified_until, created_at
)
select distinct on (c.user_id, c.license_number)
  c.user_id,
  c.profession,
  'ZZ',
  'Unknown (migrated)',
  c.license_number,
  c.license_expires_at,
  null,
  'approved',
  c.reviewed_by,
  coalesce(c.reviewed_at, c.created_at),
  coalesce(c.verified_until, coalesce(c.reviewed_at, c.created_at) + interval '1 year'),
  c.created_at
from public.care_claims c
where c.status = 'approved'
order by c.user_id, c.license_number, c.reviewed_at desc nulls last, c.created_at desc
on conflict do nothing;

update public.care_claims c
set credential_id = pc.id
from public.professional_credentials pc
where c.status = 'approved'
  and c.credential_id is null
  and pc.user_id = c.user_id
  and pc.regulator = 'Unknown (migrated)'
  and pc.license_number = c.license_number
  and pc.status = 'approved';

insert into public.care_members (
  resource_id, user_id, role, status, credential_id, request_id, started_at
)
select
  r.id,
  r.claimed_by,
  'owner',
  'active',
  coalesce(
    c.credential_id,
    (
      select pc.id from public.professional_credentials pc
      where pc.user_id = r.claimed_by and pc.status = 'approved'
      order by pc.reviewed_at desc nulls last, pc.created_at desc
      limit 1
    )
  ),
  c.id,
  coalesce(c.reviewed_at::date, c.created_at::date, current_date)
from public.care_resources r
left join lateral (
  select cc.id, cc.credential_id, cc.reviewed_at, cc.created_at
  from public.care_claims cc
  where cc.resource_id = r.id
    and cc.user_id = r.claimed_by
    and cc.status = 'approved'
  order by cc.reviewed_at desc nulls last, cc.created_at desc
  limit 1
) c on true
where r.claimed_by is not null
on conflict do nothing;

-- 8. register new notification types from #69 ---------------------------------------
create or replace function public.notification_types() returns text[]
language sql immutable set search_path = ''
as $$ select array['community_reply','enrollment_new','enrollment_dropped','chat_message',
                   'session_scheduled','session_changed','session_cancelled','session_reminder',
                   'professional_answer','claim_submitted','claim_decision','claim_dispute',
                   'course_capacity','course_review','new_course','followed_activity',
                   'report_submitted',
                   'join_request','join_escalated','membership_added','credential_expiring',
                   'card_contact_changed','review_reply'] $$;

create or replace function public.notification_default(p_type text) returns text
language sql immutable set search_path = ''
as $$
  select case p_type
    when 'community_reply' then 'email'
    when 'professional_answer' then 'email'
    when 'enrollment_new' then 'email'
    when 'session_changed' then 'email'
    when 'session_cancelled' then 'email'
    when 'session_reminder' then 'email'
    when 'report_submitted' then 'email'
    when 'join_request' then 'email'
    when 'membership_added' then 'email'
    when 'credential_expiring' then 'email'
    when 'card_contact_changed' then 'email'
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
    when 'join_escalated' then 'in_app'
    when 'review_reply' then 'in_app'
  end
$$;

notify pgrst, 'reload schema';

commit;
