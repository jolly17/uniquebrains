-- run after the new frontend is live, the old one selects "*" and filters on user_id

-- a public user_id ties reviewer_name to that person's community identity
revoke select on public.care_reviews from anon, authenticated;
grant select (id, resource_id, reviewer_name, rating, review_text, is_approved,
              created_at, updated_at, reply, reply_at)
  on public.care_reviews to anon, authenticated;
