-- admins can remove a question's photo
create or replace function public.remove_question_image(question uuid) returns void
language sql security definer set search_path = '' as $$
  update public.questions set image_url = null where id = question and public.is_admin(auth.uid());
$$;
revoke execute on function public.remove_question_image(uuid) from public, anon;
grant execute on function public.remove_question_image(uuid) to authenticated;

-- files no post links to. the hour of grace covers posts still being saved
create or replace function public.orphaned_photos() returns setof text
language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o
  where o.bucket_id = 'community-images'
    and o.created_at < now() - interval '1 hour'
    and not exists (select 1 from public.questions q where right(q.image_url, length(o.name) + 1) = '/' || o.name)
    and not exists (select 1 from public.answers a where right(a.image_url, length(o.name) + 1) = '/' || o.name)
  limit 100;
$$;
revoke execute on function public.orphaned_photos() from public, anon, authenticated;
grant execute on function public.orphaned_photos() to service_role;

-- needs the cleanup-community-images function deployed with --no-verify-jwt
select cron.schedule('cleanup-community-images', '17 * * * *', $$
  select net.http_post(url := 'https://wxfxvuvlpjxnyxhpquyw.supabase.co/functions/v1/cleanup-community-images');
$$);

notify pgrst, 'reload schema';
