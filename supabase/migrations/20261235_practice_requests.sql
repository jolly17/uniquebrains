-- Practice requests no longer get stuck, and owners see joins and disputes.

begin;

-- blank or free work email goes to an admin instead of waiting for a link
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

  -- no domain to prove, so straight to the admin queue
  if v_work_email is null or exists (
    select 1 from public.free_email_domains f where f.domain = split_part(v_work_email, '@', 2)
  ) then
    v_initial_status := 'pending';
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

-- admins can approve when the confirmation email never got clicked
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

  if v_claim.status not in ('awaiting_email', 'awaiting_owner', 'pending') then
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

-- owners can't read other people's claims or disputes, so only hand them numbers
create or replace function public.get_owner_flags(p_resource uuid)
returns table (pending_joins int, open_dispute boolean)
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
    or exists (
      select 1 from public.care_resources r
      where r.id = p_resource and r.claimed_by = auth.uid()
    )
  ) then
    raise exception 'Not allowed';
  end if;

  return query
  select
    (select count(*)::int from public.care_claims c
      where c.resource_id = p_resource
        and c.type = 'join'
        and c.status in ('awaiting_owner', 'pending')),
    exists (
      select 1 from public.care_claim_disputes d
      where d.resource_id = p_resource and d.status = 'open'
    );
end;
$$;

revoke execute on function public.get_owner_flags(uuid) from public, anon;
grant execute on function public.get_owner_flags(uuid) to authenticated;

-- the owner hears about a dispute too, without who or why
create or replace function public.notify_claim_dispute()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res public.care_resources;
begin
  select * into v_res from public.care_resources where id = new.resource_id;
  perform public.notify_admins('dispute_opened', 'A listing dispute was opened', v_res.name, '/admin/claims');
  if v_res.claimed_by <> new.user_id then
    perform public.notify(
      v_res.claimed_by,
      'dispute_opened',
      'A dispute was opened on your listing',
      v_res.name,
      '/care/' || v_res.milestone || '/' || v_res.id
    );
  end if;
  return new;
end;
$$;

commit;
