-- saved courses and care resources. safe to run again, run in one go

begin;

create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete cascade,
  resource_id uuid references public.care_resources(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(course_id, resource_id) = 1),
  unique (user_id, course_id),
  unique (user_id, resource_id)
);

create index if not exists saved_items_course_id_idx on public.saved_items (course_id);
create index if not exists saved_items_resource_id_idx on public.saved_items (resource_id);

alter table public.saved_items enable row level security;

drop policy if exists saved_items_read on public.saved_items;
drop policy if exists saved_items_add on public.saved_items;
drop policy if exists saved_items_remove on public.saved_items;

create policy saved_items_read on public.saved_items for select to authenticated
  using (user_id = (select auth.uid()));
create policy saved_items_add on public.saved_items for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy saved_items_remove on public.saved_items for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.saved_items from anon, authenticated;
grant select, insert, delete on public.saved_items to authenticated;

commit;
