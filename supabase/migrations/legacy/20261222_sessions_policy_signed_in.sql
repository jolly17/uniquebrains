-- visitors can't run takes_course, so this rule broke every public query that touched sessions
alter policy "Students can view sessions for enrolled courses" on public.sessions to authenticated;
