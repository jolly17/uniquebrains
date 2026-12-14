create table if not exists public.course_waitlist (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  unique (course_id, user_id)
);
alter table public.course_waitlist enable row level security;
revoke all on public.course_waitlist from anon, authenticated;
grant select, insert, delete on public.course_waitlist to authenticated;

drop policy if exists waitlist_own on public.course_waitlist;
create policy waitlist_own on public.course_waitlist for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and notified_at is null);

drop policy if exists waitlist_teacher_read on public.course_waitlist;
create policy waitlist_teacher_read on public.course_waitlist for select to authenticated
  using (public.is_admin((select auth.uid())) or exists (
    select 1 from public.courses c where c.id = course_id and c.instructor_id = (select auth.uid())));

-- who to email right now. marks them first so two runs can't both send
create or replace function public.claim_waitlist()
returns table (id uuid, course_id uuid, title text, email text, name text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  delete from public.course_waitlist w using public.enrollments e
    where e.course_id = w.course_id and e.student_id = w.user_id and e.status = 'active';
  -- full again, so they hear about the next opening too
  update public.course_waitlist w set notified_at = null
    where w.notified_at is not null and not public.course_open_for(w.course_id, w.user_id);
  return query
    with claimed as (
      update public.course_waitlist w set notified_at = now()
      where w.notified_at is null and public.course_open_for(w.course_id, w.user_id)
      returning w.id, w.course_id, w.user_id
    )
    select claimed.id, c.id, c.title, p.email, coalesce(p.full_name, p.first_name, 'there')
    from claimed
    join public.courses c on c.id = claimed.course_id
    join public.profiles p on p.id = claimed.user_id;
end $$;
revoke execute on function public.claim_waitlist() from public, anon, authenticated;
grant execute on function public.claim_waitlist() to service_role;

-- cron jobs prove themselves with a secret that only lives in the vault
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cron_secret')
where not exists (select 1 from vault.secrets where name = 'cron_secret');

-- not "secret", the vault view has a column by that name
drop function if exists public.is_cron_secret(text);
create or replace function public.is_cron_secret(token text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets
    where name = 'cron_secret' and decrypted_secret = token);
$$;
revoke execute on function public.is_cron_secret(text) from public, anon, authenticated;
grant execute on function public.is_cron_secret(text) to service_role;

-- one log row per kind of reminder
alter table public.session_reminder_log add column if not exists kind text not null default 'day';
alter table public.session_reminder_log
  drop constraint if exists session_reminder_log_session_id_reminder_date_key;
alter table public.session_reminder_log
  drop constraint if exists session_reminder_log_once;
alter table public.session_reminder_log
  add constraint session_reminder_log_once unique (session_id, reminder_date, kind);

-- the day reminder was being turned away (401), these all send the secret
-- needs the three functions deployed with --no-verify-jwt
select cron.schedule(job, times, format($cmd$
  select net.http_post(
    url := 'https://wxfxvuvlpjxnyxhpquyw.supabase.co/functions/v1/%s',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')));
$cmd$, job))
from (values
  ('send-session-reminders', '30 3 * * *'),
  ('send-hour-reminders', '*/15 * * * *'),
  ('send-waitlist-emails', '7,22,37,52 * * * *')
) as jobs(job, times);

notify pgrst, 'reload schema';
