-- Allow owners (and admins) to select objects in public-identity-photos so
-- Storage upserts (INSERT ... ON CONFLICT DO UPDATE) and deletes pass RLS.

begin;

drop policy if exists public_identity_photos_read on storage.objects;
create policy public_identity_photos_read on storage.objects for select to authenticated
  using (
    bucket_id = 'public-identity-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_admin((select auth.uid()))
    )
  );

drop policy if exists public_identity_photos_update on storage.objects;
create policy public_identity_photos_update on storage.objects for update to authenticated
  using (
    bucket_id = 'public-identity-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.can_use_public_identity((select auth.uid()))
  )
  with check (
    bucket_id = 'public-identity-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.can_use_public_identity((select auth.uid()))
  );

commit;
