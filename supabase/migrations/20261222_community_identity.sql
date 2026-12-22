-- Community Identity & Brain Avatars
-- Adds community_handle, avatar_key, identity_mode, public_name, public_photo_url,
-- identity_confirmed_at, and handle_changed_at to profiles, plus RPCs and storage bucket.

begin;

-- 1. Columns on public.profiles --------------------------------------------------

alter table public.profiles
  add column if not exists community_handle text,
  add column if not exists avatar_key text,
  add column if not exists identity_mode text not null default 'avatar',
  add column if not exists public_name text,
  add column if not exists public_photo_url text,
  add column if not exists identity_confirmed_at timestamptz,
  add column if not exists handle_changed_at timestamptz;

alter table public.profiles
  drop constraint if exists profiles_identity_mode_check;
alter table public.profiles
  add constraint profiles_identity_mode_check check (identity_mode in ('avatar', 'public'));

alter table public.profiles
  drop constraint if exists profiles_avatar_key_check;
alter table public.profiles
  add constraint profiles_avatar_key_check check (
    avatar_key is null or avatar_key ~ '^brain-[0-7]-[0-3]-[0-5]-[0-3]$'
  );

alter table public.profiles
  drop constraint if exists profiles_public_photo_is_ours;
alter table public.profiles
  add constraint profiles_public_photo_is_ours check (
    public_photo_url is null
    or public_photo_url like 'https://wxfxvuvlpjxnyxhpquyw.supabase.co/storage/v1/object/public/public-identity-photos/%'
  );

create unique index if not exists profiles_community_handle_unique
  on public.profiles (lower(community_handle))
  where community_handle is not null;

-- Explicit column-level select grants for public community identity fields
grant select (community_handle, avatar_key, identity_mode, public_name, public_photo_url)
  on public.profiles to anon, authenticated;

-- 2. Helpers ---------------------------------------------------------------------

create or replace function public.can_use_public_identity(uid uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = '' as $$
  select
    uid is not null
    and (
      exists (
        select 1 from public.profiles p
        where p.id = uid and p.is_verified_professional = true
      )
      or exists (
        select 1 from public.courses c
        where c.instructor_id = uid and c.is_published = true
      )
    );
$$;

revoke execute on function public.can_use_public_identity(uuid) from public, anon;
grant execute on function public.can_use_public_identity(uuid) to authenticated;

create or replace function public.random_avatar_key()
returns text
language sql volatile set search_path = '' as $$
  select 'brain-'
    || floor(random() * 8)::int::text || '-'
    || floor(random() * 4)::int::text || '-'
    || floor(random() * 6)::int::text || '-'
    || floor(random() * 4)::int::text;
$$;

create or replace function public.random_community_handle()
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  adjs text[] := array[
    'Gentle','Calm','Curious','Cosy','Bright','Steady','Brave','Playful',
    'Thoughtful','Sunny','Patient','Mellow','Snug','Cheerful','Kind','Quiet',
    'Warm','Bold','Clever','Dreamy','Friendly','Glowing','Happy','Honest',
    'Joyful','Lively','Peaceful','Proud','Radiant','Smiling','Sparkly','Swift'
  ];
  nouns text[] := array[
    'Otter','Fern','Lantern','Pebble','Kite','Teacup','Meadow','Puffin',
    'Lighthouse','Maple','Acorn','Willow','Robin','Panda','Heron','Badger',
    'Hedgehog','Clover','Birch','River','Brook','Harbour','Biscuit','Origami',
    'Quilt','Finch','Wren','Sparrow','Dolphin','Fox','Owl','Koala'
  ];
  candidate text;
  i int;
begin
  for i in 1..25 loop
    candidate := adjs[1 + floor(random() * array_length(adjs, 1))::int]
      || '-' || nouns[1 + floor(random() * array_length(nouns, 1))::int];
    if not exists (
      select 1 from public.profiles where lower(community_handle) = lower(candidate)
    ) then
      return candidate;
    end if;
  end loop;
  return adjs[1 + floor(random() * array_length(adjs, 1))::int]
    || '-' || nouns[1 + floor(random() * array_length(nouns, 1))::int]
    || '-' || floor(1000 + random() * 9000)::int::text;
end;
$$;

revoke execute on function public.random_avatar_key() from public, anon, authenticated;
revoke execute on function public.random_community_handle() from public, anon, authenticated;

-- 3. Guard trigger on profiles ---------------------------------------------------

create or replace function public.guard_profile()
returns trigger as $$
declare
  via_rpc boolean := current_setting('app.identity_rpc', true) = '1';
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    if tg_op = 'INSERT' then
      if new.avatar_key is null or new.avatar_key !~ '^brain-[0-7]-[0-3]-[0-5]-[0-3]$' then
        new.avatar_key := public.random_avatar_key();
      end if;
      if new.community_handle is null or btrim(new.community_handle) = '' then
        new.community_handle := public.random_community_handle();
      end if;
    end if;
    return new;
  end if;

  select u.email into new.email from auth.users u where u.id = new.id;

  if tg_op = 'INSERT' then
    if new.role = 'admin' then new.role := 'student'; end if;
    new.is_suspended := false;
    new.is_verified_professional := false;
    new.professional_title := null;
    new.identity_mode := 'avatar';
    new.public_name := null;
    new.public_photo_url := null;
    new.identity_confirmed_at := null;
    new.handle_changed_at := null;
    if new.avatar_key is null or new.avatar_key !~ '^brain-[0-7]-[0-3]-[0-5]-[0-3]$' then
      new.avatar_key := public.random_avatar_key();
    end if;
    if new.community_handle is null or btrim(new.community_handle) = '' then
      new.community_handle := public.random_community_handle();
    end if;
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

  if not via_rpc then
    if new.identity_confirmed_at is distinct from old.identity_confirmed_at
       or new.handle_changed_at is distinct from old.handle_changed_at then
      raise exception 'Use the community identity functions to update confirmation or handle timestamps';
    end if;
    if new.community_handle is distinct from old.community_handle
       and old.identity_confirmed_at is not null then
      raise exception 'Use set_community_handle to change your community name';
    end if;
    if (new.identity_mode is distinct from old.identity_mode
        or new.public_name is distinct from old.public_name
        or new.public_photo_url is distinct from old.public_photo_url)
       and new.identity_mode = 'public'
       and not public.can_use_public_identity(auth.uid()) then
      raise exception 'Public identity is only available to verified professionals and published instructors';
    end if;
  end if;

  return new;
end;
$$ language plpgsql security definer set search_path = '';

-- 4. RPCs ------------------------------------------------------------------------

create or replace function public.is_community_handle_available(p_handle text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select
    p_handle is not null
    and p_handle ~ '^[A-Za-z0-9][A-Za-z0-9-]{1,58}[A-Za-z0-9]$'
    and not exists (
      select 1 from public.profiles
      where lower(community_handle) = lower(p_handle)
        and id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
    );
$$;

revoke execute on function public.is_community_handle_available(text) from public, anon;
grant execute on function public.is_community_handle_available(text) to authenticated;

create or replace function public.set_community_handle(p_handle text)
returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  prof public.profiles;
  cleaned text := btrim(coalesce(p_handle, ''));
  next_allowed timestamptz;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if cleaned !~ '^[A-Za-z0-9][A-Za-z0-9-]{1,58}[A-Za-z0-9]$' then
    raise exception 'Invalid community name format';
  end if;

  select * into prof from public.profiles where id = uid for update;
  if not found then raise exception 'Profile not found'; end if;

  if exists (
    select 1 from public.profiles
    where lower(community_handle) = lower(cleaned) and id <> uid
  ) then
    raise exception 'That community name is already taken';
  end if;

  if prof.identity_confirmed_at is not null then
    if prof.handle_changed_at is not null then
      next_allowed := prof.handle_changed_at + interval '90 days';
      if next_allowed > now() then
        raise exception 'You can change your community name again on %',
          to_char(next_allowed, 'DD Mon YYYY');
      end if;
    end if;
  end if;

  perform set_config('app.identity_rpc', '1', true);

  update public.profiles
  set
    community_handle = cleaned,
    handle_changed_at = case
      when prof.identity_confirmed_at is not null then now()
      else prof.handle_changed_at
    end
  where id = uid
  returning * into prof;

  return prof;
end;
$$;

revoke execute on function public.set_community_handle(text) from public, anon;
grant execute on function public.set_community_handle(text) to authenticated;

create or replace function public.confirm_community_identity(
  p_handle text default null,
  p_avatar_key text default null
)
returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  prof public.profiles;
  cleaned text := nullif(btrim(coalesce(p_handle, '')), '');
begin
  if uid is null then raise exception 'Not authenticated'; end if;

  select * into prof from public.profiles where id = uid for update;
  if not found then raise exception 'Profile not found'; end if;

  if cleaned is not null and prof.identity_confirmed_at is null then
    if cleaned !~ '^[A-Za-z0-9][A-Za-z0-9-]{1,58}[A-Za-z0-9]$' then
      raise exception 'Invalid community name format';
    end if;
    if exists (
      select 1 from public.profiles
      where lower(community_handle) = lower(cleaned) and id <> uid
    ) then
      raise exception 'That community name is already taken';
    end if;
  else
    cleaned := prof.community_handle;
  end if;

  if p_avatar_key is not null and p_avatar_key !~ '^brain-[0-7]-[0-3]-[0-5]-[0-3]$' then
    raise exception 'Invalid avatar key';
  end if;

  perform set_config('app.identity_rpc', '1', true);

  update public.profiles
  set
    community_handle = coalesce(cleaned, public.random_community_handle()),
    avatar_key = coalesce(p_avatar_key, prof.avatar_key, public.random_avatar_key()),
    identity_confirmed_at = coalesce(prof.identity_confirmed_at, now())
  where id = uid
  returning * into prof;

  return prof;
end;
$$;

revoke execute on function public.confirm_community_identity(text, text) from public, anon;
grant execute on function public.confirm_community_identity(text, text) to authenticated;

create or replace function public.set_community_identity_mode(
  p_mode text,
  p_public_name text default null,
  p_public_photo_url text default null
)
returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  prof public.profiles;
  cleaned_name text := nullif(btrim(coalesce(p_public_name, '')), '');
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if p_mode not in ('avatar', 'public') then
    raise exception 'Invalid identity mode';
  end if;

  if p_mode = 'public' then
    if not public.can_use_public_identity(uid) then
      raise exception 'Public identity is only available to verified professionals and published instructors';
    end if;
    if cleaned_name is null or char_length(cleaned_name) < 2 or char_length(cleaned_name) > 80 then
      raise exception 'Public name must be between 2 and 80 characters';
    end if;
  end if;

  perform set_config('app.identity_rpc', '1', true);

  update public.profiles
  set
    identity_mode = p_mode,
    public_name = case when p_mode = 'public' then cleaned_name else null end,
    public_photo_url = case when p_mode = 'public' then p_public_photo_url else null end
  where id = uid
  returning * into prof;

  return prof;
end;
$$;

revoke execute on function public.set_community_identity_mode(text, text, text) from public, anon;
grant execute on function public.set_community_identity_mode(text, text, text) to authenticated;

-- 5. Storage bucket for public identity photos -----------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'public-identity-photos',
  'public-identity-photos',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists public_identity_photos_add on storage.objects;
create policy public_identity_photos_add on storage.objects for insert to authenticated
  with check (
    bucket_id = 'public-identity-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.can_use_public_identity((select auth.uid()))
  );

drop policy if exists public_identity_photos_update on storage.objects;
create policy public_identity_photos_update on storage.objects for update to authenticated
  using (
    bucket_id = 'public-identity-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.can_use_public_identity((select auth.uid()))
  );

drop policy if exists public_identity_photos_remove on storage.objects;
create policy public_identity_photos_remove on storage.objects for delete to authenticated
  using (
    bucket_id = 'public-identity-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_admin((select auth.uid()))
    )
  );

-- 6. Backfill existing profiles --------------------------------------------------

update public.profiles
set
  avatar_key = coalesce(avatar_key, public.random_avatar_key()),
  community_handle = coalesce(community_handle, public.random_community_handle())
where avatar_key is null or community_handle is null;

notify pgrst, 'reload schema';

commit;
