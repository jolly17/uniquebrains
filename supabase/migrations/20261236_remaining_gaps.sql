-- run before deploying the matching frontend, everything here is additive

-- your own care reviews, since user_id stops being readable
create or replace function public.my_care_reviews()
returns setof public.care_reviews
language sql stable security definer set search_path to ''
as $$
  select * from public.care_reviews where user_id = auth.uid();
$$;
revoke all on function public.my_care_reviews() from public, anon;
grant execute on function public.my_care_reviews() to authenticated;

-- the admin instructor and member edit forms, never email or role
create or replace function public.admin_update_profile(
  p_user uuid,
  p_first_name text,
  p_last_name text,
  p_bio text default null,
  p_expertise text[] default null
) returns void
language plpgsql security definer set search_path to ''
as $$
begin
  if not public.is_admin(auth.uid()) then raise exception 'Admins only'; end if;
  if coalesce(btrim(p_first_name), '') = '' or coalesce(btrim(p_last_name), '') = '' then
    raise exception 'First and last name are required';
  end if;
  update public.profiles
  set first_name = btrim(p_first_name),
      last_name = btrim(p_last_name),
      bio = coalesce(p_bio, bio),
      expertise = coalesce(p_expertise, expertise)
  where id = p_user;
  if not found then raise exception 'Profile not found'; end if;
end $$;
revoke all on function public.admin_update_profile(uuid, text, text, text, text[]) from public, anon;
grant execute on function public.admin_update_profile(uuid, text, text, text, text[]) to authenticated;

-- unpublished listings only match for their creator, team and admins
create or replace function public.find_similar_resources(
  p_name text,
  p_address text default null,
  p_phone text default null,
  p_website text default null
)
returns table (
  id uuid, name character varying, address text, city character varying, state character varying,
  country character varying, phone character varying, website character varying, website_domain text,
  milestone character varying, status text, claimed_by uuid, match_reason text, similarity_score real
)
language plpgsql stable security definer set search_path to ''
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
      r.id, r.name, r.address, r.city, r.state, r.country, r.phone, r.website, r.website_domain,
      r.milestone, r.status, r.claimed_by,
      (length(v_phone_digits) >= 7 and regexp_replace(coalesce(r.phone, ''), '\D', '', 'g') = v_phone_digits) as phone_match,
      (v_domain is not null and r.website_domain = v_domain) as domain_match,
      case when v_name <> '' then extensions.similarity(lower(r.name), v_name) else 0::real end as name_sim,
      case when v_addr <> '' and r.address is not null then extensions.similarity(lower(r.address), v_addr) else 0::real end as addr_sim
    from public.care_resources r
    where r.status = 'published'
       or (r.status <> 'hidden' and (
         r.created_by = auth.uid()
         or public.is_care_member(r.id, auth.uid())
         or public.is_admin(auth.uid())
       ))
  )
  select
    c.id, c.name, c.address, c.city, c.state, c.country, c.phone, c.website, c.website_domain,
    c.milestone, c.status, c.claimed_by,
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
