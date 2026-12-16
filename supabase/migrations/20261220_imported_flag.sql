-- true for threads brought in by the forum import, so the site can label them
alter table public.questions
  add column if not exists is_imported boolean generated always as (import_ref is not null) stored;

grant select (is_imported) on public.questions to anon, authenticated;

notify pgrst, 'reload schema';
