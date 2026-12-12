-- seeded forum accounts are flagged so they can be listed, hidden or wiped in one go
alter table public.profiles
  add column if not exists is_dummy boolean not null default false;

create index if not exists idx_profiles_is_dummy on public.profiles(id) where is_dummy;

-- where an imported thread came from, makes the import safe to rerun
alter table public.questions
  add column if not exists import_ref text;

create unique index if not exists idx_questions_import_ref
  on public.questions(import_ref) where import_ref is not null;

-- only admins or the service role may flip the flag
create or replace function public.guard_is_dummy()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.is_dummy := false;
  elsif new.is_dummy is distinct from old.is_dummy then
    raise exception 'Not allowed to change this flag';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_is_dummy on public.profiles;
create trigger guard_is_dummy before insert or update on public.profiles
  for each row execute function public.guard_is_dummy();

notify pgrst, 'reload schema';

-- to remove everything the import made (cascades to questions and answers):
--   delete from auth.users where id in (select id from public.profiles where is_dummy);
