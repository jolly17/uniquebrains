-- offers are for signed in users only
drop policy if exists "benefits public read" on public.benefits;
drop policy if exists "benefits signed in read" on public.benefits;
create policy "benefits signed in read" on public.benefits
  for select to authenticated
  using (status in ('published', 'needs_review'));
