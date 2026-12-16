-- 24 hour and 1 hour session reminders become a notification type people can switch off
create or replace function public.notification_types() returns text[]
language sql immutable set search_path = ''
as $$ select array['community_reply','enrollment_new','enrollment_dropped','chat_message',
                   'session_scheduled','session_changed','session_cancelled','session_reminder',
                   'professional_answer','claim_submitted','claim_decision','claim_dispute',
                   'course_capacity','course_review','new_course','followed_activity',
                   'report_submitted'] $$;

-- same as before, plus session_reminder (email, which is what people get today)
create or replace function public.notification_default(p_type text) returns text
language sql immutable set search_path = ''
as $$
  select case p_type
    when 'community_reply' then 'email'
    when 'professional_answer' then 'email'
    when 'enrollment_new' then 'email'
    when 'session_changed' then 'email'
    when 'session_cancelled' then 'email'
    when 'session_reminder' then 'email'
    when 'report_submitted' then 'email'
    when 'chat_message' then 'digest'
    when 'course_capacity' then 'digest'
    when 'course_review' then 'digest'
    when 'new_course' then 'digest'
    when 'followed_activity' then 'digest'
    when 'enrollment_dropped' then 'in_app'
    when 'session_scheduled' then 'in_app'
    when 'claim_submitted' then 'in_app'
    when 'claim_decision' then 'in_app'
    when 'claim_dispute' then 'in_app'
  end
$$;
