-- the lockdown guard_profile trigger and admin suspend both use this column
alter table public.profiles
  add column if not exists is_suspended boolean not null default false;

notify pgrst, 'reload schema';
