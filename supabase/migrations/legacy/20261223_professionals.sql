-- verified professionals (#19): claim a care card, get a badge on answers, profile and courses.
-- only adds things, safe to run before the new site is live. the site needs it before it ships.

begin;

-- 1. profile fields. only the claim functions below may change them ---------------

alter table public.profiles
  add column if not exists professional_title text,
  add column if not exists is_verified_professional boolean not null default false;

-- same guard as before plus the two new fields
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
    new.is_verified_professional := false;
    new.professional_title := null;
    return new;
  end if;
  if new.role is distinct from old.role and 'admin' in (new.role, old.role) then
    raise exception 'Not allowed to change this role';
  end if;
  if new.is_suspended is distinct from old.is_suspended then
    raise exception 'Not allowed to change suspension';
  end if;
  if new.is_verified_professional is distinct from old.is_verified_professional
     or new.professional_title is distinct from old.professional_title then
    raise exception 'Not allowed to change professional status';
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = '';

-- the badge is public, so the columns are readable like the rest of the public profile
grant select (professional_title, is_verified_professional)
  on public.profiles to anon, authenticated;

-- 2. care cards get an owner and opening hours -------------------------------------

alter table public.care_resources
  add column if not exists claimed_by uuid references public.profiles(id) on delete set null,
  add column if not exists hours text;

create index if not exists idx_care_resources_claimed_by
  on public.care_resources(claimed_by) where claimed_by is not null;

-- 3. claims -------------------------------------------------------------------------

create table if not exists public.care_claims (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.care_resources(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  profession text not null check (char_length(profession) between 2 and 100),
  organization text not null check (char_length(organization) between 2 and 200),
  work_email_or_website text not null check (char_length(work_email_or_website) between 3 and 200),
  license_number text not null check (char_length(license_number) between 2 and 100),
  -- a link to a public registry page, or a path in the claim-proofs bucket
  proof_url text check (char_length(proof_url) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- one open claim per person per card
create unique index if not exists care_claims_one_pending
  on public.care_claims(resource_id, user_id) where status = 'pending';
create index if not exists care_claims_status on public.care_claims(status, created_at);

alter table public.care_claims enable row level security;

create policy care_claims_select on public.care_claims for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin(auth.uid())));

create policy care_claims_insert_own on public.care_claims for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and reason is null
  );

-- admins also use the functions below, which set the flags in the same step
create policy care_claims_admin_all on public.care_claims for all to authenticated
  using ((select public.is_admin(auth.uid())))
  with check ((select public.is_admin(auth.uid())));

-- 4. an approved claimant edits their own card, only these columns --------------------

create policy care_resources_claimant_update on public.care_resources for update to authenticated
  using (claimed_by = (select auth.uid()))
  with check (claimed_by = (select auth.uid()));

create or replace function public.guard_care_resource()
returns trigger as $$
declare
  free text[] := array['phone', 'email', 'website', 'tags', 'hours', 'description', 'updated_at'];
begin
  -- counters and other triggers update the row too
  if auth.uid() is null or pg_trigger_depth() > 1 or public.is_admin(auth.uid()) then
    return new;
  end if;
  if new.claimed_by is distinct from old.claimed_by then
    raise exception 'Not allowed to change who owns a listing';
  end if;
  if old.claimed_by = auth.uid()
     and (to_jsonb(new) - free) is distinct from (to_jsonb(old) - free) then
    raise exception 'You can only edit contact details, services, hours and description';
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = '';

drop trigger if exists guard_care_resource on public.care_resources;
create trigger guard_care_resource before update on public.care_resources
  for each row execute function public.guard_care_resource();

-- 5. proof documents: private, admins read, nobody else ---------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('claim-proofs', 'claim-proofs', false, 5242880,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists claim_proofs_add on storage.objects;
create policy claim_proofs_add on storage.objects for insert to authenticated
  with check (bucket_id = 'claim-proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists claim_proofs_read on storage.objects;
create policy claim_proofs_read on storage.objects for select to authenticated
  using (bucket_id = 'claim-proofs' and (select public.is_admin(auth.uid())));

-- admins delete the file once a claim is reviewed
drop policy if exists claim_proofs_remove on storage.objects;
create policy claim_proofs_remove on storage.objects for delete to authenticated
  using (bucket_id = 'claim-proofs' and (select public.is_admin(auth.uid())));

-- 6. review functions, they return the proof path so the app can delete the file ---------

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
    set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), proof_url = null
    where id = claim;
  update public.care_resources set claimed_by = c.user_id where id = c.resource_id;
  update public.profiles
    set is_verified_professional = true, professional_title = c.profession
    where id = c.user_id;
  return c.proof_url;
end;
$$;

create or replace function public.reject_claim(claim uuid, why text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  c public.care_claims;
begin
  if not public.is_admin(auth.uid()) then raise exception 'Admins only'; end if;
  select * into c from public.care_claims where id = claim for update;
  if not found then raise exception 'Claim not found'; end if;
  if c.status <> 'pending' then raise exception 'This claim was already reviewed'; end if;

  update public.care_claims
    set status = 'rejected', reason = nullif(trim(why), ''), reviewed_by = auth.uid(),
        reviewed_at = now(), proof_url = null
    where id = claim;
  return c.proof_url;
end;
$$;

-- takes the listing and the badge back. the badge stays if they hold another approved claim
create or replace function public.revoke_claim(claim uuid, why text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.care_claims;
  other text;
begin
  if not public.is_admin(auth.uid()) then raise exception 'Admins only'; end if;
  select * into c from public.care_claims where id = claim for update;
  if not found then raise exception 'Claim not found'; end if;
  if c.status <> 'approved' then raise exception 'Only approved claims can be revoked'; end if;

  update public.care_claims
    set status = 'rejected', reason = nullif(trim(why), ''), reviewed_by = auth.uid(),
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

revoke execute on function public.approve_claim(uuid) from public, anon;
revoke execute on function public.reject_claim(uuid, text) from public, anon;
revoke execute on function public.revoke_claim(uuid, text) from public, anon;
grant execute on function public.approve_claim(uuid) to authenticated;
grant execute on function public.reject_claim(uuid, text) to authenticated;
grant execute on function public.revoke_claim(uuid, text) to authenticated;

notify pgrst, 'reload schema';

commit;
