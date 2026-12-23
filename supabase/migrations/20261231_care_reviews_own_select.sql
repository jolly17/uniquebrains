-- Allow review authors to see their own unapproved care reviews on /dashboard/care.

begin;

drop policy if exists care_reviews_read_own on public.care_reviews;
create policy care_reviews_read_own on public.care_reviews for select to authenticated
  using (user_id = (select auth.uid()));

commit;
