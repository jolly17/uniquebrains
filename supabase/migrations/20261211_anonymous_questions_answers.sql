-- anonymous posting for community questions and answers
alter table public.questions
  add column if not exists is_anonymous boolean not null default false;

alter table public.answers
  add column if not exists is_anonymous boolean not null default false;

notify pgrst, 'reload schema';
