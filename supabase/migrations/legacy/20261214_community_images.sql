-- photos on questions and answers. question uploads pointed at a bucket that never existed

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-images', 'community-images', true, 5242880,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ownership is checked on the file's owner, not a folder name, so links don't give away who posted.
-- read is only needed so remove() works, the links are public
drop policy if exists community_images_add on storage.objects;
create policy community_images_add on storage.objects for insert to authenticated
  with check (bucket_id = 'community-images');

drop policy if exists community_images_read on storage.objects;
create policy community_images_read on storage.objects for select to authenticated
  using (bucket_id = 'community-images'
    and (owner_id = (select auth.uid())::text or public.is_admin((select auth.uid()))));

drop policy if exists community_images_remove on storage.objects;
create policy community_images_remove on storage.objects for delete to authenticated
  using (bucket_id = 'community-images'
    and (owner_id = (select auth.uid())::text or public.is_admin((select auth.uid()))));

-- only our own uploads, not any address someone types into the api
alter table public.questions drop constraint if exists questions_image_is_ours;
alter table public.questions add constraint questions_image_is_ours check (image_url is null
  or image_url like 'https://wxfxvuvlpjxnyxhpquyw.supabase.co/storage/v1/object/public/community-images/%');
alter table public.answers drop constraint if exists answers_image_is_ours;
alter table public.answers add constraint answers_image_is_ours check (image_url is null
  or image_url like 'https://wxfxvuvlpjxnyxhpquyw.supabase.co/storage/v1/object/public/community-images/%');

-- admins take a photo off an answer without touching the text
create or replace function public.remove_answer_image(answer uuid)
returns void language sql security definer set search_path = '' as $$
  update public.answers set image_url = null
  where id = answer and public.is_admin((select auth.uid()));
$$;
revoke execute on function public.remove_answer_image(uuid) from public, anon;
grant execute on function public.remove_answer_image(uuid) to authenticated;

notify pgrst, 'reload schema';

commit;
