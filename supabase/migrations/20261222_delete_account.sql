-- Account deletion (#71):
-- 1. Keep community threads and reviews attributed to "Deleted member" (null author/student/user)
-- 2. Provide a single-transaction security-definer helper for the delete-account edge function

begin;

-- Helper to replace ON DELETE CASCADE foreign keys with ON DELETE SET NULL
do $$
declare
  rec record;
begin
  for rec in
    select
      c.conrelid::regclass as tbl,
      c.conname as cname,
      a.attname as col
    from pg_constraint c
    join pg_attribute a
      on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
    where c.contype = 'f'
      and c.confdeltype = 'c'
      and (
        (c.conrelid = 'public.topics'::regclass and a.attname = 'created_by')
        or (c.conrelid = 'public.questions'::regclass and a.attname = 'author_id')
        or (c.conrelid = 'public.answers'::regclass and a.attname = 'author_id')
        or (c.conrelid = 'public.content_comments'::regclass and a.attname = 'user_id')
        or (c.conrelid = 'public.reviews'::regclass and a.attname = 'student_id')
        or (to_regclass('public.care_reviews') is not null and c.conrelid = 'public.care_reviews'::regclass and a.attname = 'user_id')
      )
  loop
    execute format('alter table %s drop constraint %I', rec.tbl, rec.cname);
    if rec.tbl = 'public.content_comments'::regclass or (to_regclass('public.care_reviews') is not null and rec.tbl = 'public.care_reviews'::regclass and rec.col = 'user_id') then
      execute format(
        'alter table %s add constraint %I foreign key (%I) references auth.users(id) on delete set null',
        rec.tbl, rec.cname, rec.col
      );
    else
      execute format(
        'alter table %s add constraint %I foreign key (%I) references public.profiles(id) on delete set null',
        rec.tbl, rec.cname, rec.col
      );
    end if;
  end loop;
end $$;

alter table public.topics alter column created_by drop not null;
alter table public.questions alter column author_id drop not null;
alter table public.answers alter column author_id drop not null;
alter table public.reviews alter column student_id drop not null;

do $$
begin
  if to_regclass('public.care_reviews') is not null then
    execute 'alter table public.care_reviews alter column user_id drop not null';
  end if;
end $$;

-- Removes/anonymises all user data in a single transaction.
-- Only callable by service_role (from the delete-account edge function).
create or replace function public.delete_user_data(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  active_students integer;
begin
  if target_user_id is null then
    raise exception 'User ID is required';
  end if;

  -- Block deletion if the user teaches any course with active or pending enrollments
  select count(*) into active_students
  from public.courses c
  join public.enrollments e on e.course_id = c.id
  where c.instructor_id = target_user_id
    and e.status in ('active', 'pending');

  if active_students > 0 then
    raise exception 'Cannot delete account while you have courses with active or pending enrollments.';
  end if;

  -- Unclaim any directory cards owned by this user
  update public.care_resources
  set claimed_by = null
  where claimed_by = target_user_id;

  -- Keep community threads, comments, and reviews attributed to "Deleted member"
  update public.topics set created_by = null where created_by = target_user_id;
  update public.questions set author_id = null where author_id = target_user_id;
  update public.answers set author_id = null where author_id = target_user_id;
  update public.content_comments set user_id = null where user_id = target_user_id;
  update public.reviews set student_id = null where student_id = target_user_id;

  if to_regclass('public.care_reviews') is not null then
    execute '
      update public.care_reviews
      set user_id = null,
          reviewer_name = case when reviewer_name = ''Anonymous'' then ''Anonymous'' else ''Deleted member'' end
      where user_id = $1
    ' using target_user_id;
  end if;

  -- Detach audit/admin references
  update public.care_resource_edits set user_id = null where user_id = target_user_id;
  update public.bulk_email_log set sender_id = null where sender_id = target_user_id;
  update public.care_claims set reviewed_by = null where reviewed_by = target_user_id;
  update public.reports set resolved_by = null where resolved_by = target_user_id;

  -- Delete personal user data
  delete from public.enrollments where student_id = target_user_id;
  delete from public.courses where instructor_id = target_user_id;
  delete from public.notifications where user_id = target_user_id;
  delete from public.notification_preferences where user_id = target_user_id;
  delete from public.saved_items where user_id = target_user_id;
  delete from public.follows where user_id = target_user_id;
  delete from public.course_waitlist where user_id = target_user_id;
  delete from public.messages where sender_id = target_user_id or recipient_id = target_user_id;
  delete from public.submissions where student_id = target_user_id;
  delete from public.care_claims where user_id = target_user_id;
  delete from public.care_claim_disputes where user_id = target_user_id;
  delete from public.reports where reporter_id = target_user_id;
  delete from public.votes where user_id = target_user_id;
  delete from public.payments where student_id = target_user_id;
  delete from public.profiles where id = target_user_id;
end;
$$;

revoke execute on function public.delete_user_data(uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
