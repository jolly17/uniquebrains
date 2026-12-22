-- PRs 2-6: RPCs, daily jobs, review/dispute updates, and notifications for professional cards (#69).

begin;

-- 1. pg_trgm & duplicate detection ---------------------------------------------------
create extension if not exists pg_trgm with schema extensions;

create or replace function public.find_similar_resources(
  p_name text,
  p_address text default null,
  p_phone text default null,
  p_website text default null
)
returns table (
  id uuid,
  name varchar(255),
  address text,
  city varchar(100),
  state varchar(50),
  country varchar(2),
  phone varchar(50),
  website varchar(500),
  website_domain text,
  milestone varchar(50),
  status text,
  claimed_by uuid,
  match_reason text,
  similarity_score real
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_name text := lower(trim(coalesce(p_name, '')));
  v_addr text := lower(trim(coalesce(p_address, '')));
  v_phone_digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_domain text := nullif(lower(regexp_replace(coalesce(p_website, ''), '^https?://(www\.)?([^/:?#]+).*$', '\2')), '');
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  return query
  with candidates as (
    select
      r.id,
      r.name,
      r.address,
      r.city,
      r.state,
      r.country,
      r.phone,
      r.website,
      r.website_domain,
      r.milestone,
      r.status,
      r.claimed_by,
      (length(v_phone_digits) >= 7 and regexp_replace(coalesce(r.phone, ''), '\D', '', 'g') = v_phone_digits) as phone_match,
      (v_domain is not null and r.website_domain = v_domain) as domain_match,
      case when v_name <> '' then extensions.similarity(lower(r.name), v_name) else 0::real end as name_sim,
      case when v_addr <> '' and r.address is not null then extensions.similarity(lower(r.address), v_addr) else 0::real end as addr_sim
    from public.care_resources r
    where r.status <> 'hidden'
  )
  select
    c.id,
    c.name,
    c.address,
    c.city,
    c.state,
    c.country,
    c.phone,
    c.website,
    c.website_domain,
    c.milestone,
    c.status,
    c.claimed_by,
    case
      when c.phone_match then 'phone'
      when c.domain_match then 'website'
      when c.name_sim >= 0.45 and c.addr_sim >= 0.35 then 'name_and_address'
      else 'name'
    end as match_reason,
    greatest(
      case when c.phone_match or c.domain_match then 1.0::real else 0::real end,
      (c.name_sim * 0.7::real + c.addr_sim * 0.3::real)
    ) as similarity_score
  from candidates c
  where c.phone_match
     or c.domain_match
     or c.name_sim >= 0.45
     or (c.name_sim >= 0.3 and c.addr_sim >= 0.4)
  order by
    (c.phone_match or c.domain_match) desc,
    similarity_score desc,
    c.name asc
  limit 5;
end;
$$;

revoke execute on function public.find_similar_resources(text, text, text, text) from public, anon;
grant execute on function public.find_similar_resources(text, text, text, text) to authenticated;

-- 2. Credential RPCs -----------------------------------------------------------------
create or replace function public.submit_credential(
  p_profession text,
  p_country text,
  p_regulator text,
  p_license_number text,
  p_license_expires_at date default null,
  p_proof_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  insert into public.professional_credentials (
    user_id,
    profession,
    country,
    regulator,
    license_number,
    license_expires_at,
    proof_url,
    status
  )
  values (
    auth.uid(),
    trim(p_profession),
    upper(trim(p_country)),
    trim(p_regulator),
    trim(p_license_number),
    p_license_expires_at,
    nullif(trim(p_proof_url), ''),
    'pending'
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.submit_credential(text, text, text, text, date, text) from public, anon;
grant execute on function public.submit_credential(text, text, text, text, date, text) to authenticated;

create or replace function public.approve_credential(p_cred uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cred public.professional_credentials;
  v_proof text;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only';
  end if;

  select * into v_cred
  from public.professional_credentials
  where id = p_cred
  for update;

  if not found then
    raise exception 'Credential not found';
  end if;
  if v_cred.status <> 'pending' then
    raise exception 'Only pending credentials can be approved';
  end if;

  v_proof := v_cred.proof_url;

  update public.professional_credentials
  set status = 'approved',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      verified_until = now() + interval '1 year',
      proof_url = null
  where id = p_cred;

  perform public.refresh_professional_flag(v_cred.user_id);

  return v_proof;
end;
$$;

revoke execute on function public.approve_credential(uuid) from public, anon;
grant execute on function public.approve_credential(uuid) to authenticated;

create or replace function public.reject_credential(p_cred uuid, p_reason text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cred public.professional_credentials;
  v_proof text;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only';
  end if;

  select * into v_cred
  from public.professional_credentials
  where id = p_cred
  for update;

  if not found then
    raise exception 'Credential not found';
  end if;
  if v_cred.status <> 'pending' then
    raise exception 'Only pending credentials can be rejected';
  end if;

  v_proof := v_cred.proof_url;

  update public.professional_credentials
  set status = 'rejected',
      reason = nullif(trim(p_reason), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      proof_url = null
  where id = p_cred;

  return v_proof;
end;
$$;

revoke execute on function public.reject_credential(uuid, text) from public, anon;
grant execute on function public.reject_credential(uuid, text) to authenticated;

create or replace function public.reverify_credential(p_cred uuid, p_new_expiry date default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cred public.professional_credentials;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only';
  end if;

  select * into v_cred
  from public.professional_credentials
  where id = p_cred
  for update;

  if not found then
    raise exception 'Credential not found';
  end if;
  if v_cred.status <> 'approved' then
    raise exception 'Only approved credentials can be re-verified';
  end if;

  update public.professional_credentials
  set verified_until = now() + interval '1 year',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      license_expires_at = coalesce(p_new_expiry, license_expires_at)
  where id = p_cred;

  perform public.refresh_professional_flag(v_cred.user_id);
end;
$$;

revoke execute on function public.reverify_credential(uuid, date) from public, anon;
grant execute on function public.reverify_credential(uuid, date) to authenticated;

create or replace function public.revoke_credential(p_cred uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cred public.professional_credentials;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only';
  end if;

  select * into v_cred
  from public.professional_credentials
  where id = p_cred
  for update;

  if not found then
    raise exception 'Credential not found';
  end if;
  if v_cred.status <> 'approved' then
    raise exception 'Only approved credentials can be revoked';
  end if;

  update public.professional_credentials
  set status = 'revoked',
      reason = nullif(trim(p_reason), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_cred;

  perform public.refresh_professional_flag(v_cred.user_id);

  perform public.notify(
    v_cred.user_id,
    'claim_decision',
    'Your professional credential was revoked',
    nullif(trim(p_reason), ''),
    '/professional/listings'
  );
end;
$$;

revoke execute on function public.revoke_credential(uuid, text) from public, anon;
grant execute on function public.revoke_credential(uuid, text) to authenticated;

-- 3. Request submission, email confirmation, owner decision, admin review ----------
create or replace function public.submit_request(
  p_type text,
  p_resource uuid,
  p_role text,
  p_credential uuid,
  p_work_email text,
  p_card jsonb default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_cred public.professional_credentials;
  v_res public.care_resources;
  v_resource_id uuid := p_resource;
  v_work_email text := nullif(lower(trim(coalesce(p_work_email, ''))), '');
  v_initial_status text := 'awaiting_email';
  v_request_id uuid;
  v_lat double precision;
  v_lng double precision;
  v_coords public.geography;
  v_tags text[];
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;

  if p_type not in ('claim', 'join', 'create') then
    raise exception 'Invalid request type';
  end if;

  if p_role not in ('owner', 'practitioner') then
    raise exception 'Invalid role';
  end if;

  if p_type in ('claim', 'create') and p_role <> 'owner' then
    raise exception 'Claim and create requests must use owner role';
  end if;

  if p_type = 'join' and p_role <> 'practitioner' then
    raise exception 'Join requests must use practitioner role';
  end if;

  if p_credential is null then
    raise exception 'A professional credential is required';
  end if;

  select * into v_cred
  from public.professional_credentials
  where id = p_credential and user_id = v_user;

  if not found then
    raise exception 'Credential not found';
  end if;

  if v_cred.status not in ('pending', 'approved') then
    raise exception 'Credential must be pending or approved';
  end if;

  if p_type = 'create' then
    if p_card is null or nullif(trim(coalesce(p_card->>'name', '')), '') is null then
      raise exception 'Practice details are required to create a listing';
    end if;

    v_lat := nullif(p_card->>'lat', '')::double precision;
    v_lng := nullif(p_card->>'lng', '')::double precision;
    if v_lat is not null and v_lng is not null then
      v_coords := public.ST_SetSRID(public.ST_MakePoint(v_lng, v_lat), 4326)::public.geography;
    end if;

    if p_card ? 'tags' and jsonb_typeof(p_card->'tags') = 'array' then
      select coalesce(array_agg(x), '{}'::text[])
      into v_tags
      from jsonb_array_elements_text(p_card->'tags') x;
    else
      v_tags := '{}'::text[];
    end if;

    insert into public.care_resources (
      milestone,
      name,
      description,
      address,
      city,
      state,
      zip_code,
      country,
      coordinates,
      phone,
      email,
      website,
      tags,
      hours,
      kind,
      service_mode,
      status,
      created_by,
      verified
    )
    values (
      coalesce(nullif(trim(p_card->>'milestone'), ''), 'diagnosis'),
      trim(p_card->>'name'),
      nullif(trim(p_card->>'description'), ''),
      nullif(trim(p_card->>'address'), ''),
      nullif(trim(p_card->>'city'), ''),
      nullif(trim(p_card->>'state'), ''),
      nullif(trim(p_card->>'zip_code'), ''),
      upper(coalesce(nullif(trim(p_card->>'country'), ''), v_cred.country)),
      v_coords,
      nullif(trim(p_card->>'phone'), ''),
      nullif(trim(p_card->>'email'), ''),
      nullif(trim(p_card->>'website'), ''),
      v_tags,
      nullif(trim(p_card->>'hours'), ''),
      coalesce(nullif(trim(p_card->>'kind'), ''), 'practice'),
      coalesce(nullif(trim(p_card->>'service_mode'), ''), 'in_person'),
      'pending',
      v_user,
      false
    )
    returning * into v_res;

    v_resource_id := v_res.id;
  else
    if v_resource_id is null then
      raise exception 'Listing is required';
    end if;

    select * into v_res
    from public.care_resources
    where id = v_resource_id
    for update;

    if not found then
      raise exception 'Listing not found';
    end if;

    if exists (
      select 1 from public.care_members m
      where m.resource_id = v_resource_id
        and m.user_id = v_user
        and m.status = 'active'
    ) then
      raise exception 'You are already an active member of this listing';
    end if;

    if p_type = 'claim' then
      if v_res.status <> 'published' then
        raise exception 'Only published listings can be claimed';
      end if;
      if v_res.claimed_by is not null or exists (
        select 1 from public.care_members m
        where m.resource_id = v_resource_id
          and m.role = 'owner'
          and m.status = 'active'
      ) then
        raise exception 'This listing already has an active owner';
      end if;
      if v_res.kind = 'solo' and v_work_email is null then
        v_initial_status := 'pending';
      end if;
    elsif p_type = 'join' then
      if v_res.status <> 'published' then
        raise exception 'Only published listings can be joined';
      end if;
      if (
        select count(*) from public.care_claims c
        where c.user_id = v_user
          and c.type = 'join'
          and c.status in ('awaiting_email', 'awaiting_owner', 'pending')
      ) >= 3 then
        raise exception 'You can have at most 3 open join requests';
      end if;
    end if;
  end if;

  if v_initial_status = 'awaiting_email' and v_work_email is null then
    raise exception 'Work email is required';
  end if;

  insert into public.care_claims (
    resource_id,
    user_id,
    type,
    role,
    credential_id,
    work_email,
    status,
    profession,
    organization,
    work_email_or_website,
    license_number
  )
  values (
    v_resource_id,
    v_user,
    p_type,
    p_role,
    p_credential,
    v_work_email,
    v_initial_status,
    v_cred.profession,
    left(v_res.name, 200),
    left(coalesce(v_work_email, v_res.website, 'not-provided'), 200),
    v_cred.license_number
  )
  returning id into v_request_id;

  return v_request_id;
end;
$$;

revoke execute on function public.submit_request(text, uuid, text, uuid, text, jsonb) from public, anon;
grant execute on function public.submit_request(text, uuid, text, uuid, text, jsonb) to authenticated;

create or replace function public.confirm_work_email(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_hash text;
  v_claim public.care_claims;
  v_res public.care_resources;
  v_email_domain text;
  v_is_free boolean := false;
  v_domain_matches boolean := false;
  v_owner_id uuid;
  v_was_removed boolean := false;
  v_cred_approved boolean := false;
  v_next_status text;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;

  if nullif(trim(coalesce(p_token, '')), '') is null then
    raise exception 'Confirmation token is required';
  end if;

  v_hash := encode(pg_catalog.sha256(convert_to(trim(p_token), 'UTF8')), 'hex');

  select * into v_claim
  from public.care_claims
  where email_token_hash = v_hash
  for update;

  if not found then
    raise exception 'Invalid or already used confirmation link';
  end if;

  if v_claim.user_id <> v_user then
    raise exception 'This confirmation link belongs to another account';
  end if;

  if v_claim.status <> 'awaiting_email' or v_claim.email_confirmed_at is not null then
    raise exception 'This request has already been confirmed or closed';
  end if;

  if v_claim.email_token_expires_at is null or v_claim.email_token_expires_at <= now() then
    raise exception 'This confirmation link has expired';
  end if;

  select * into v_res
  from public.care_resources
  where id = v_claim.resource_id
  for update;

  v_email_domain := lower(split_part(trim(coalesce(v_claim.work_email, '')), '@', 2));

  if v_email_domain <> '' then
    select exists (
      select 1 from public.free_email_domains f where f.domain = v_email_domain
    ) into v_is_free;

    v_domain_matches := (not v_is_free)
      and v_res.website_domain is not null
      and (
        v_email_domain = v_res.website_domain
        or v_email_domain like ('%.' || v_res.website_domain)
      );
  end if;

  select m.user_id into v_owner_id
  from public.care_members m
  where m.resource_id = v_claim.resource_id
    and m.role = 'owner'
    and m.status = 'active'
  limit 1;

  select exists (
    select 1 from public.care_members m
    where m.resource_id = v_claim.resource_id
      and m.user_id = v_claim.user_id
      and m.status = 'ended'
      and m.ended_reason = 'removed_by_owner'
  ) into v_was_removed;

  select (pc.status = 'approved') into v_cred_approved
  from public.professional_credentials pc
  where pc.id = v_claim.credential_id;

  if v_claim.type = 'join'
    and v_res.status = 'published'
    and v_domain_matches
    and coalesce(v_cred_approved, false)
    and not v_was_removed
  then
    v_next_status := 'approved';
  else
    v_next_status := 'pending';
  end if;

  update public.care_claims
  set status = v_next_status,
      email_confirmed_at = now(),
      email_token_hash = null,
      email_token_expires_at = null,
      domain_matches = v_domain_matches,
      auto_approved = (v_next_status = 'approved'),
      reviewed_at = case when v_next_status = 'approved' then now() else reviewed_at end
  where id = v_claim.id;

  if v_next_status = 'approved' then
    insert into public.care_members (
      resource_id, user_id, role, status, credential_id, request_id, started_at
    )
    values (
      v_claim.resource_id, v_claim.user_id, v_claim.role, 'active', v_claim.credential_id, v_claim.id, current_date
    )
    on conflict (resource_id, user_id, started_at) do update
      set status = 'active',
          role = excluded.role,
          credential_id = excluded.credential_id,
          request_id = excluded.request_id,
          ended_at = null,
          ended_reason = null;

    perform public.notify(
      v_claim.user_id,
      'membership_added',
      'You joined ' || v_res.name,
      v_res.name,
      '/care/' || v_res.milestone || '/' || v_res.id
    );

    if v_owner_id is not null then
      perform public.notify(
        v_owner_id,
        'member_joined',
        'A verified practitioner joined ' || v_res.name,
        v_res.name,
        '/courses/my-courses?tab=teach'
      );
    end if;
  end if;

  return jsonb_build_object(
    'request_id', v_claim.id,
    'resource_id', v_claim.resource_id,
    'status', v_next_status,
    'domain_matches', v_domain_matches,
    'auto_approved', (v_next_status = 'approved')
  );
end;
$$;

revoke execute on function public.confirm_work_email(text) from public, anon;
grant execute on function public.confirm_work_email(text) to authenticated;

create or replace function public.owner_decide_join(
  p_request uuid,
  p_approve boolean,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claim public.care_claims;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_claim
  from public.care_claims
  where id = p_request
  for update;

  if not found then
    raise exception 'Request not found';
  end if;

  if v_claim.type <> 'join' or v_claim.status <> 'awaiting_owner' then
    raise exception 'This request is not awaiting owner decision';
  end if;

  if not exists (
    select 1 from public.care_members m
    where m.resource_id = v_claim.resource_id
      and m.user_id = auth.uid()
      and m.role = 'owner'
      and m.status = 'active'
  ) then
    raise exception 'Only the active listing owner can decide join requests';
  end if;

  if p_approve then
    update public.care_claims
    set owner_decision = 'approved',
        owner_decided_by = auth.uid(),
        owner_decided_at = now(),
        status = 'pending'
    where id = p_request;
  else
    update public.care_claims
    set owner_decision = 'rejected',
        owner_decided_by = auth.uid(),
        owner_decided_at = now(),
        status = 'rejected',
        reason = nullif(trim(p_reason), '')
    where id = p_request;
  end if;
end;
$$;

revoke execute on function public.owner_decide_join(uuid, boolean, text) from public, anon;
grant execute on function public.owner_decide_join(uuid, boolean, text) to authenticated;

create or replace function public.get_owner_join_requests(p_resource uuid)
returns table (
  id uuid,
  resource_id uuid,
  user_id uuid,
  role text,
  status text,
  domain_matches boolean,
  email_confirmed_at timestamptz,
  created_at timestamptz,
  expires_at timestamptz,
  applicant_name text,
  applicant_profession text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (
    public.is_admin(auth.uid())
    or exists (
      select 1 from public.care_members m
      where m.resource_id = p_resource
        and m.user_id = auth.uid()
        and m.role = 'owner'
        and m.status = 'active'
    )
  ) then
    raise exception 'Not allowed';
  end if;

  return query
  select
    c.id,
    c.resource_id,
    c.user_id,
    c.role,
    c.status,
    c.domain_matches,
    c.email_confirmed_at,
    c.created_at,
    c.expires_at,
    coalesce(p.full_name, nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''), 'Applicant') as applicant_name,
    c.profession as applicant_profession
  from public.care_claims c
  join public.profiles p on p.id = c.user_id
  where c.resource_id = p_resource
    and c.type = 'join'
    and c.status = 'awaiting_owner'
  order by c.created_at asc;
end;
$$;

revoke execute on function public.get_owner_join_requests(uuid) from public, anon;
grant execute on function public.get_owner_join_requests(uuid) to authenticated;

create or replace function public.approve_request(p_request uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claim public.care_claims;
  v_res public.care_resources;
  v_cred public.professional_credentials;
  v_existing_owner uuid;
  v_cred_proof text;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only';
  end if;

  select * into v_claim
  from public.care_claims
  where id = p_request
  for update;

  if not found then
    raise exception 'Request not found';
  end if;

  if v_claim.status not in ('pending', 'awaiting_owner') then
    raise exception 'This request was already reviewed';
  end if;

  select * into v_res
  from public.care_resources
  where id = v_claim.resource_id
  for update;

  if v_claim.role = 'owner' then
    select m.user_id into v_existing_owner
    from public.care_members m
    where m.resource_id = v_claim.resource_id
      and m.role = 'owner'
      and m.status = 'active'
    limit 1;

    if v_existing_owner is not null and v_existing_owner <> v_claim.user_id then
      raise exception 'This listing already has an active owner, transfer or revoke ownership first';
    end if;
  end if;

  if v_claim.credential_id is not null then
    select * into v_cred
    from public.professional_credentials
    where id = v_claim.credential_id
    for update;

    if v_cred.status = 'pending' then
      v_cred_proof := v_cred.proof_url;
      update public.professional_credentials
      set status = 'approved',
          reviewed_by = auth.uid(),
          reviewed_at = now(),
          verified_until = now() + interval '1 year',
          proof_url = null
      where id = v_cred.id;

      perform public.refresh_professional_flag(v_claim.user_id);
    elsif v_cred.status <> 'approved' then
      raise exception 'Associated credential is % and cannot be approved', v_cred.status;
    end if;
  end if;

  update public.care_claims
  set status = 'approved',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      proof_url = null
  where id = p_request;

  insert into public.care_members (
    resource_id, user_id, role, status, credential_id, request_id, started_at
  )
  values (
    v_claim.resource_id, v_claim.user_id, v_claim.role, 'active', v_claim.credential_id, v_claim.id, current_date
  )
  on conflict (resource_id, user_id, started_at) do update
    set status = 'active',
        role = excluded.role,
        credential_id = excluded.credential_id,
        request_id = excluded.request_id,
        ended_at = null,
        ended_reason = null;

  if v_claim.type = 'create' then
    update public.care_resources
    set status = 'published',
        verified = true
    where id = v_claim.resource_id;
  elsif v_claim.type = 'claim' then
    update public.care_resources
    set verified = true
    where id = v_claim.resource_id;
  end if;

  perform public.notify(
    v_claim.user_id,
    'membership_added',
    'Your request was approved',
    v_res.name,
    '/care/' || v_res.milestone || '/' || v_res.id
  );

  if v_claim.role = 'practitioner' then
    select m.user_id into v_existing_owner
    from public.care_members m
    where m.resource_id = v_claim.resource_id
      and m.role = 'owner'
      and m.status = 'active'
    limit 1;

    if v_existing_owner is not null and v_existing_owner <> v_claim.user_id then
      perform public.notify(
        v_existing_owner,
        'member_joined',
        'A practitioner joined your team',
        v_res.name,
        '/care/' || v_res.milestone || '/' || v_res.id
      );
    end if;
  end if;

  return coalesce(v_cred_proof, v_claim.proof_url);
end;
$$;

revoke execute on function public.approve_request(uuid) from public, anon;
grant execute on function public.approve_request(uuid) to authenticated;

create or replace function public.reject_request(p_request uuid, p_reason text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claim public.care_claims;
  v_proof text;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only';
  end if;

  select * into v_claim
  from public.care_claims
  where id = p_request
  for update;

  if not found then
    raise exception 'Request not found';
  end if;

  if v_claim.status not in ('awaiting_email', 'awaiting_owner', 'pending') then
    raise exception 'This request was already closed';
  end if;

  v_proof := v_claim.proof_url;

  update public.care_claims
  set status = 'rejected',
      reason = nullif(trim(p_reason), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      proof_url = null
  where id = p_request;

  if v_claim.type = 'create' then
    update public.care_resources
    set status = 'hidden'
    where id = v_claim.resource_id
      and status = 'pending';
  end if;

  return v_proof;
end;
$$;

revoke execute on function public.reject_request(uuid, text) from public, anon;
grant execute on function public.reject_request(uuid, text) to authenticated;

-- 4. Team management RPCs ------------------------------------------------------------
create or replace function public.remove_member(
  p_resource uuid,
  p_user uuid,
  p_reason text default 'removed_by_owner'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_admin boolean := public.is_admin(auth.uid());
  v_is_owner boolean;
  v_target public.care_members;
  v_res public.care_resources;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select exists (
    select 1 from public.care_members m
    where m.resource_id = p_resource
      and m.user_id = auth.uid()
      and m.role = 'owner'
      and m.status = 'active'
  ) into v_is_owner;

  if not (v_is_admin or v_is_owner) then
    raise exception 'Only the listing owner or an admin can remove members';
  end if;

  select * into v_target
  from public.care_members
  where resource_id = p_resource
    and user_id = p_user
    and status = 'active'
  for update;

  if not found then
    raise exception 'Active membership not found';
  end if;

  if v_target.role = 'owner' and not v_is_admin then
    raise exception 'Use leave_team or transfer_ownership to end owner membership';
  end if;

  update public.care_members
  set status = 'ended',
      ended_at = current_date,
      ended_reason = coalesce(nullif(trim(p_reason), ''), 'removed_by_owner')
  where resource_id = v_target.resource_id
    and user_id = v_target.user_id
    and started_at = v_target.started_at;

  select * into v_res from public.care_resources where id = p_resource;

  perform public.notify(
    p_user,
    'member_removed',
    'Your team membership ended',
    v_res.name,
    '/care/' || v_res.milestone || '/' || v_res.id
  );
end;
$$;

revoke execute on function public.remove_member(uuid, uuid, text) from public, anon;
grant execute on function public.remove_member(uuid, uuid, text) to authenticated;

create or replace function public.leave_team(p_resource uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_target public.care_members;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;

  select * into v_target
  from public.care_members
  where resource_id = p_resource
    and user_id = v_user
    and status = 'active'
  for update;

  if not found then
    raise exception 'Active membership not found';
  end if;

  update public.care_members
  set status = 'ended',
      ended_at = current_date,
      ended_reason = 'left_by_member'
  where resource_id = v_target.resource_id
    and user_id = v_target.user_id
    and started_at = v_target.started_at;
end;
$$;

revoke execute on function public.leave_team(uuid) from public, anon;
grant execute on function public.leave_team(uuid) to authenticated;

create or replace function public.transfer_ownership(p_resource uuid, p_new_owner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_admin boolean := public.is_admin(auth.uid());
  v_is_owner boolean;
  v_cred_id uuid;
  v_res public.care_resources;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select exists (
    select 1 from public.care_members m
    where m.resource_id = p_resource
      and m.user_id = auth.uid()
      and m.role = 'owner'
      and m.status = 'active'
  ) into v_is_owner;

  if not (v_is_admin or v_is_owner) then
    raise exception 'Only an admin or the active owner can transfer ownership';
  end if;

  if p_new_owner is null or not exists (select 1 from public.profiles where id = p_new_owner) then
    raise exception 'New owner profile not found';
  end if;

  update public.care_members
  set status = 'ended',
      ended_at = current_date,
      ended_reason = 'ownership_transferred'
  where resource_id = p_resource
    and role = 'owner'
    and status = 'active'
    and user_id <> p_new_owner;

  if exists (
    select 1 from public.care_members
    where resource_id = p_resource
      and user_id = p_new_owner
      and status = 'active'
  ) then
    update public.care_members
    set role = 'owner'
    where resource_id = p_resource
      and user_id = p_new_owner
      and status = 'active';
  else
    select pc.id into v_cred_id
    from public.professional_credentials pc
    where pc.user_id = p_new_owner
      and pc.status = 'approved'
    order by pc.reviewed_at desc nulls last, pc.created_at desc
    limit 1;

    insert into public.care_members (
      resource_id, user_id, role, status, credential_id, started_at
    )
    values (
      p_resource, p_new_owner, 'owner', 'active', v_cred_id, current_date
    )
    on conflict (resource_id, user_id, started_at) do update
      set status = 'active',
          role = 'owner',
          credential_id = coalesce(excluded.credential_id, public.care_members.credential_id),
          ended_at = null,
          ended_reason = null;
  end if;

  select * into v_res from public.care_resources where id = p_resource;

  perform public.notify(
    p_new_owner,
    'membership_added',
    'You are now the owner of ' || v_res.name,
    v_res.name,
    '/care/' || v_res.milestone || '/' || v_res.id
  );
end;
$$;

revoke execute on function public.transfer_ownership(uuid, uuid) from public, anon;
grant execute on function public.transfer_ownership(uuid, uuid) to authenticated;

-- 5. Disputes & edit freeze ----------------------------------------------------------
alter table public.care_claim_disputes
  add column if not exists resolution text check (resolution is null or char_length(resolution) <= 100),
  add column if not exists resolved_by uuid references public.profiles(id) on delete set null,
  add column if not exists admin_note text check (admin_note is null or char_length(admin_note) <= 2000);

create or replace function public.set_edits_frozen(p_resource uuid, p_frozen boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only';
  end if;

  update public.care_resources
  set edits_frozen = coalesce(p_frozen, false)
  where id = p_resource;

  if not found then
    raise exception 'Listing not found';
  end if;
end;
$$;

revoke execute on function public.set_edits_frozen(uuid, boolean) from public, anon;
grant execute on function public.set_edits_frozen(uuid, boolean) to authenticated;

create or replace function public.resolve_dispute(
  p_dispute uuid,
  p_resolution text,
  p_new_owner uuid default null,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dispute public.care_claim_disputes;
  v_res public.care_resources;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only';
  end if;

  select * into v_dispute
  from public.care_claim_disputes
  where id = p_dispute
  for update;

  if not found then
    raise exception 'Dispute not found';
  end if;

  if v_dispute.status <> 'open' then
    raise exception 'Dispute is already resolved';
  end if;

  update public.care_claim_disputes
  set status = 'resolved',
      resolution = nullif(trim(p_resolution), ''),
      resolved_by = auth.uid(),
      resolved_at = now(),
      admin_note = nullif(trim(p_note), '')
  where id = p_dispute;

  if p_new_owner is not null then
    perform public.transfer_ownership(v_dispute.resource_id, p_new_owner);
  elsif lower(trim(coalesce(p_resolution, ''))) in ('revoked', 'revoke') then
    update public.care_members
    set status = 'ended',
        ended_at = current_date,
        ended_reason = 'dispute_revoked'
    where resource_id = v_dispute.resource_id
      and role = 'owner'
      and status = 'active';
  end if;

  select * into v_res from public.care_resources where id = v_dispute.resource_id;

  perform public.notify(
    v_dispute.user_id,
    'dispute_resolved',
    'Your listing dispute was resolved',
    v_res.name,
    '/care/' || v_res.milestone || '/' || v_res.id
  );
end;
$$;

revoke execute on function public.resolve_dispute(uuid, text, uuid, text) from public, anon;
grant execute on function public.resolve_dispute(uuid, text, uuid, text) to authenticated;

-- 6. Daily jobs ----------------------------------------------------------------------
create or replace function public.lapse_expired_credentials()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cred record;
  v_count int := 0;
begin
  for v_cred in
    select id, user_id
    from public.professional_credentials
    where status = 'approved'
      and (
        verified_until < now() - interval '30 days'
        or license_expires_at < current_date - 30
      )
    for update
  loop
    update public.professional_credentials
    set status = 'lapsed',
        reason = 'Verification lapsed'
    where id = v_cred.id;

    perform public.refresh_professional_flag(v_cred.user_id);

    perform public.notify(
      v_cred.user_id,
      'credential_expiring',
      'Your verification lapsed, submit a renewal to keep your badge',
      null,
      '/professional/listings'
    );

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke execute on function public.lapse_expired_credentials() from public, anon, authenticated;

create or replace function public.escalate_stale_joins()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req record;
  v_res_name text;
  v_count int := 0;
begin
  for v_req in
    select id, resource_id
    from public.care_claims
    where type = 'join'
      and status = 'awaiting_owner'
      and coalesce(email_confirmed_at, created_at) < now() - interval '14 days'
    for update
  loop
    update public.care_claims
    set status = 'pending',
        escalated_at = now()
    where id = v_req.id;

    select name into v_res_name from public.care_resources where id = v_req.resource_id;

    perform public.notify_admins(
      'join_escalated',
      'A join request needs admin review',
      v_res_name,
      '/admin/claims'
    );

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke execute on function public.escalate_stale_joins() from public, anon, authenticated;

create or replace function public.expire_requests()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req record;
  v_count int := 0;
begin
  for v_req in
    select id, type, resource_id
    from public.care_claims
    where status in ('awaiting_email', 'awaiting_owner', 'pending')
      and expires_at < now()
    for update
  loop
    update public.care_claims
    set status = 'expired'
    where id = v_req.id;

    if v_req.type = 'create' then
      update public.care_resources
      set status = 'hidden'
      where id = v_req.resource_id
        and status = 'pending';
    end if;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke execute on function public.expire_requests() from public, anon, authenticated;

select cron.schedule('lapse-expired-credentials', '30 3 * * *', $$ select public.lapse_expired_credentials(); $$);
select cron.schedule('escalate-stale-joins', '35 3 * * *', $$ select public.escalate_stale_joins(); $$);
select cron.schedule('expire-requests', '40 3 * * *', $$ select public.expire_requests(); $$);

-- 7. Reviews, care_reviews, instructor_ratings, courses archive ----------------------
alter table public.reviews
  add column if not exists reply text check (reply is null or char_length(reply) <= 1000),
  add column if not exists reply_at timestamptz,
  add column if not exists reply_by uuid references public.profiles(id) on delete set null;

alter table public.care_reviews
  add column if not exists reply text check (reply is null or char_length(reply) <= 1000),
  add column if not exists reply_at timestamptz,
  add column if not exists reply_by uuid references public.profiles(id) on delete set null;

create or replace function public.block_own_course_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.courses c
    where c.id = new.course_id
      and c.instructor_id = new.student_id
  ) then
    raise exception 'Instructors cannot review their own course';
  end if;
  return new;
end;
$$;

revoke execute on function public.block_own_course_review() from public, anon, authenticated;

drop trigger if exists block_own_course_review on public.reviews;
create trigger block_own_course_review
  before insert or update of course_id, student_id on public.reviews
  for each row execute function public.block_own_course_review();

create or replace function public.guard_review_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_is_instructor boolean;
begin
  if v_uid is null or pg_trigger_depth() > 1 or public.is_admin(v_uid) then
    return new;
  end if;

  select exists (
    select 1 from public.courses c
    where c.id = old.course_id and c.instructor_id = v_uid
  ) into v_is_instructor;

  if v_is_instructor then
    if (to_jsonb(new) - array['reply', 'reply_at', 'reply_by', 'updated_at'])
       is distinct from (to_jsonb(old) - array['reply', 'reply_at', 'reply_by', 'updated_at']) then
      raise exception 'Instructors can only set reply fields on course reviews';
    end if;
    new.reply_by := v_uid;
    new.reply_at := coalesce(new.reply_at, now());
  else
    if new.reply is distinct from old.reply
       or new.reply_at is distinct from old.reply_at
       or new.reply_by is distinct from old.reply_by then
      raise exception 'Only the course instructor can reply to a review';
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_review_update() from public, anon, authenticated;

drop trigger if exists guard_review_update on public.reviews;
create trigger guard_review_update
  before update on public.reviews
  for each row execute function public.guard_review_update();

drop policy if exists "Instructors can reply to course reviews" on public.reviews;
create policy "Instructors can reply to course reviews" on public.reviews
  for update to authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = reviews.course_id and c.instructor_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.courses c
      where c.id = reviews.course_id and c.instructor_id = (select auth.uid())
    )
  );

create or replace function public.block_own_card_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is not null and exists (
    select 1 from public.care_members m
    where m.resource_id = new.resource_id
      and m.user_id = new.user_id
      and m.status = 'active'
  ) then
    raise exception 'Team members cannot review their own listing';
  end if;
  return new;
end;
$$;

revoke execute on function public.block_own_card_review() from public, anon, authenticated;

drop trigger if exists block_own_card_review on public.care_reviews;
create trigger block_own_card_review
  before insert or update of resource_id, user_id on public.care_reviews
  for each row execute function public.block_own_card_review();

create or replace function public.guard_care_review_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_is_member boolean;
begin
  if v_uid is null or pg_trigger_depth() > 1 or public.is_admin(v_uid) then
    return new;
  end if;

  select exists (
    select 1 from public.care_members m
    where m.resource_id = old.resource_id
      and m.user_id = v_uid
      and m.status = 'active'
  ) into v_is_member;

  if v_is_member then
    if (to_jsonb(new) - array['reply', 'reply_at', 'reply_by', 'updated_at'])
       is distinct from (to_jsonb(old) - array['reply', 'reply_at', 'reply_by', 'updated_at']) then
      raise exception 'Team members can only set reply fields on listing reviews';
    end if;
    new.reply_by := v_uid;
    new.reply_at := coalesce(new.reply_at, now());
  else
    if new.reply is distinct from old.reply
       or new.reply_at is distinct from old.reply_at
       or new.reply_by is distinct from old.reply_by then
      raise exception 'Only a team member can reply to a listing review';
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_care_review_update() from public, anon, authenticated;

drop trigger if exists guard_care_review_update on public.care_reviews;
create trigger guard_care_review_update
  before update on public.care_reviews
  for each row execute function public.guard_care_review_update();

alter table public.care_reviews enable row level security;

-- Tighten care_reviews insert policy (replace any permissive insert policy)
do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'care_reviews'
      and cmd = 'INSERT'
  loop
    execute format('drop policy if exists %I on public.care_reviews', pol.policyname);
  end loop;
end $$;

create policy care_reviews_insert_auth on public.care_reviews
  for insert to authenticated
  with check (auth.uid() is not null and user_id = (select auth.uid()));

drop policy if exists care_reviews_member_reply on public.care_reviews;
create policy care_reviews_member_reply on public.care_reviews
  for update to authenticated
  using (
    exists (
      select 1 from public.care_members m
      where m.resource_id = care_reviews.resource_id
        and m.user_id = (select auth.uid())
        and m.status = 'active'
    )
  )
  with check (
    exists (
      select 1 from public.care_members m
      where m.resource_id = care_reviews.resource_id
        and m.user_id = (select auth.uid())
        and m.status = 'active'
    )
  );

-- One review per user per card (safe if no duplicates exist)
do $$
begin
  if not exists (
    select 1 from public.care_reviews
    where user_id is not null
    group by resource_id, user_id
    having count(*) > 1
  ) then
    create unique index if not exists care_reviews_one_per_user
      on public.care_reviews(resource_id, user_id)
      where user_id is not null;
  end if;
end $$;

create or replace view public.instructor_ratings with (security_invoker = true) as
  select
    c.instructor_id,
    count(r.*)::integer as review_count,
    round(avg(r.rating)::numeric, 1) as average
  from public.reviews r
  join public.courses c on c.id = r.course_id
  where r.is_published
  group by c.instructor_id;

grant select on public.instructor_ratings to anon, authenticated;

-- Ensure courses.status allows 'archived' and block deleting courses with reviews
do $$
begin
  if exists (
    select 1 from information_schema.table_constraints
    where table_schema = 'public'
      and table_name = 'courses'
      and constraint_name = 'courses_status_check'
  ) then
    alter table public.courses drop constraint courses_status_check;
  end if;
  alter table public.courses
    add constraint courses_status_check check (status in ('draft', 'published', 'archived'));
end $$;

create or replace function public.block_delete_course_with_reviews()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null
     and not public.is_admin(auth.uid())
     and exists (select 1 from public.reviews r where r.course_id = old.id) then
    raise exception 'Courses with reviews cannot be deleted; archive the course instead';
  end if;
  return old;
end;
$$;

revoke execute on function public.block_delete_course_with_reviews() from public, anon, authenticated;

drop trigger if exists block_delete_course_with_reviews on public.courses;
create trigger block_delete_course_with_reviews
  before delete on public.courses
  for each row execute function public.block_delete_course_with_reviews();

-- 8. Notifications registration and triggers -----------------------------------------
create or replace function public.notification_types() returns text[]
language sql immutable set search_path = ''
as $$ select array['community_reply','enrollment_new','enrollment_dropped','chat_message',
                   'session_scheduled','session_changed','session_cancelled','session_reminder',
                   'professional_answer','claim_submitted','claim_decision','claim_dispute',
                   'course_capacity','course_review','new_course','followed_activity',
                   'report_submitted',
                   'join_request','join_escalated','membership_added','credential_expiring',
                   'card_contact_changed','review_reply',
                   'dispute_opened','dispute_resolved','member_joined','member_removed'] $$;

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
    when 'dispute_opened' then 'in_app'
    when 'dispute_resolved' then 'in_app'
    when 'member_joined' then 'in_app'
    when 'member_removed' then 'in_app'
  end
$$;

-- Notify admins only when a request enters 'pending' (not on initial 'awaiting_email')
create or replace function public.notify_claim_submitted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  listing text;
begin
  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from 'pending') then
    select name into listing from public.care_resources where id = new.resource_id;
    perform public.notify_admins('claim_submitted', 'A request needs review', listing, '/admin/claims');
  end if;
  return new;
end;
$$;

drop trigger if exists notify_claim_submitted on public.care_claims;
create trigger notify_claim_submitted
  after insert or update of status on public.care_claims
  for each row execute function public.notify_claim_submitted();

create or replace function public.notify_claim_dispute()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  listing text;
begin
  select name into listing from public.care_resources where id = new.resource_id;
  perform public.notify_admins('dispute_opened', 'A listing dispute was opened', listing, '/admin/claims');
  return new;
end;
$$;

drop trigger if exists notify_claim_dispute on public.care_claim_disputes;
create trigger notify_claim_dispute
  after insert on public.care_claim_disputes
  for each row execute function public.notify_claim_dispute();

create or replace function public.notify_review_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
begin
  if new.reply is not null and old.reply is null then
    select title into v_title from public.courses where id = new.course_id;
    perform public.notify(
      new.student_id,
      'review_reply',
      'The instructor replied to your review',
      v_title,
      '/courses/' || new.course_id
    );
  end if;
  return new;
end;
$$;

revoke execute on function public.notify_review_reply() from public, anon, authenticated;

drop trigger if exists notify_review_reply on public.reviews;
create trigger notify_review_reply
  after update of reply on public.reviews
  for each row execute function public.notify_review_reply();

create or replace function public.notify_care_review_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res record;
begin
  if new.reply is not null and old.reply is null and new.user_id is not null then
    select id, name, milestone into v_res from public.care_resources where id = new.resource_id;
    perform public.notify(
      new.user_id,
      'review_reply',
      'The team replied to your review',
      v_res.name,
      '/care/' || v_res.milestone || '/' || v_res.id
    );
  end if;
  return new;
end;
$$;

revoke execute on function public.notify_care_review_reply() from public, anon, authenticated;

drop trigger if exists notify_care_review_reply on public.care_reviews;
create trigger notify_care_review_reply
  after update of reply on public.care_reviews
  for each row execute function public.notify_care_review_reply();

-- 9. Rate-limit log for work-email confirmation edge function ----------------------
create table if not exists public.work_email_send_log (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.care_claims(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  sent_at timestamptz not null default now()
);
create index if not exists work_email_send_log_req_idx on public.work_email_send_log(request_id, sent_at desc);
create index if not exists work_email_send_log_user_idx on public.work_email_send_log(user_id, sent_at desc);
alter table public.work_email_send_log enable row level security;
revoke all on public.work_email_send_log from anon, authenticated;

notify pgrst, 'reload schema';

commit;
