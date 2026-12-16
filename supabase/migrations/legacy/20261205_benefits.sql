-- Benefits catalogue: company pages we scrape, and the offers pulled out of them.
-- The scraper writes with the service role; admins approve before anything goes public.

begin;

create table if not exists public.benefit_sources (
  id uuid primary key default gen_random_uuid(),
  company text not null,
  url text not null unique,
  country text not null default 'GB' check (country in ('GB', 'IN')),
  category text,
  content_hash text,
  last_checked_at timestamptz,
  last_changed_at timestamptz,
  last_error text,
  fail_count int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.benefits (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.benefit_sources(id) on delete cascade,
  slug text not null,
  company text not null,
  title text not null,
  summary text,
  discount_text text,
  eligibility text,
  proof_required text[] not null default '{}',
  how_to_claim text,
  category text,
  country text not null default 'GB' check (country in ('GB', 'IN')),
  region text,
  source_url text not null,
  status text not null default 'pending'
    check (status in ('pending', 'needs_review', 'published', 'rejected')),
  requires_membership boolean not null default false,
  -- latest scrape; copied into the columns above when an admin approves
  extracted_json jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, slug)
);

create index if not exists benefits_status_country_idx on public.benefits (status, country);

alter table public.benefit_sources enable row level security;
alter table public.benefits enable row level security;

-- needs_review rows are already-published offers whose page changed, keep showing them
drop policy if exists "benefits public read" on public.benefits;
create policy "benefits public read" on public.benefits
  for select using (status in ('published', 'needs_review'));

drop policy if exists "benefits admin all" on public.benefits;
create policy "benefits admin all" on public.benefits
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

drop policy if exists "benefit sources admin all" on public.benefit_sources;
create policy "benefit sources admin all" on public.benefit_sources
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

commit;
