-- Privacy fixes, part 2. Apply only AFTER the frontend that reads shown_* is live:
-- the old one selects these columns and every page that shows a name would fail.

revoke select (first_name, last_name, full_name, avatar_url)
  on public.profiles from anon, authenticated;

notify pgrst, 'reload schema';

-- to undo:
-- grant select (first_name, last_name, full_name, avatar_url) on public.profiles to anon, authenticated;
