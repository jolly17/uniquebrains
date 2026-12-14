-- deleting your own profile and adding it back cleared a suspension. the app never deletes profiles
drop policy if exists allow_own_delete on public.profiles;
revoke delete on public.profiles from anon, authenticated;

notify pgrst, 'reload schema';
