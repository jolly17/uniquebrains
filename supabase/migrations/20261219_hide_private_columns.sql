-- step 2 of 2: run only after the site using step 1 is deployed, old code breaks here

begin;

revoke select on public.profiles from anon, authenticated;
grant select (id, first_name, last_name, full_name, avatar_url, role, bio, expertise, created_at, updated_at)
  on public.profiles to anon, authenticated;

revoke select on public.questions from anon, authenticated;
grant select (id, topic_id, public_author_id, title, image_url, answer_count, vote_count,
    view_count, is_answered, best_answer_id, created_at, updated_at, is_anonymous)
  on public.questions to anon, authenticated;

revoke select on public.answers from anon, authenticated;
grant select (id, question_id, public_author_id, content, image_url, vote_count,
    is_best_answer, created_at, updated_at, parent_id, is_anonymous)
  on public.answers to anon, authenticated;

revoke select on public.content_comments from anon, authenticated;
grant select (id, content_page, public_user_id, comment_text, is_anonymous, is_approved,
    created_at, updated_at)
  on public.content_comments to anon, authenticated;

notify pgrst, 'reload schema';

commit;
