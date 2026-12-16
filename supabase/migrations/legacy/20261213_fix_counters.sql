-- likes, views, replies and best answer were blocked by rls: they write rows the visitor doesn't own

alter function public.update_question_vote_count() security definer;
alter function public.update_answer_vote_count() security definer;
alter function public.update_resource_rating() security definer;

create or replace function public.count_question_view(question uuid)
returns void language sql security definer set search_path = '' as $$
  update public.questions set view_count = view_count + 1 where id = question;
$$;
grant execute on function public.count_question_view(uuid) to anon, authenticated;

create or replace function public.increment_question_answer_count()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.questions
  set answer_count = answer_count + 1, is_answered = true
  where id = new.question_id;
  return new;
end;
$$;

drop trigger if exists increment_question_answer_count_after_insert on public.answers;
create trigger increment_question_answer_count_after_insert
  after insert on public.answers
  for each row execute function public.increment_question_answer_count();

create or replace function public.sync_best_answer()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.answers
  set is_best_answer = (id is not distinct from new.best_answer_id)
  where question_id = new.id;
  return new;
end;
$$;

drop trigger if exists sync_best_answer_after_update on public.questions;
create trigger sync_best_answer_after_update
  after update of best_answer_id on public.questions
  for each row execute function public.sync_best_answer();

-- authors can edit their own rows, but not their own scores. definer functions above skip this
create or replace function public.guard_question_counts()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.vote_count := 0;
      new.view_count := 0;
      new.answer_count := 0;
      new.is_answered := false;
    else
      new.vote_count := old.vote_count;
      new.view_count := old.view_count;
      new.answer_count := old.answer_count;
      new.is_answered := old.is_answered;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_question_counts on public.questions;
create trigger guard_question_counts before insert or update on public.questions
  for each row execute function public.guard_question_counts();

create or replace function public.guard_answer_counts()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.vote_count := 0;
      new.is_best_answer := false;
    else
      new.vote_count := old.vote_count;
      new.is_best_answer := old.is_best_answer;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_answer_counts on public.answers;
create trigger guard_answer_counts before insert or update on public.answers
  for each row execute function public.guard_answer_counts();

-- repair what drifted
update public.questions q set
  answer_count = (select count(*) from public.answers a where a.question_id = q.id),
  is_answered = exists (select 1 from public.answers a where a.question_id = q.id),
  vote_count = coalesce((select sum(case when v.vote_type = 'up' then 1 else -1 end)
    from public.votes v where v.question_id = q.id), 0)
where q.answer_count is distinct from (select count(*) from public.answers a where a.question_id = q.id)
  or q.is_answered is distinct from exists (select 1 from public.answers a where a.question_id = q.id)
  or q.vote_count is distinct from coalesce((select sum(case when v.vote_type = 'up' then 1 else -1 end)
    from public.votes v where v.question_id = q.id), 0);

update public.answers a set
  vote_count = coalesce((select sum(case when v.vote_type = 'up' then 1 else -1 end)
    from public.votes v where v.answer_id = a.id), 0)
where a.vote_count is distinct from coalesce((select sum(case when v.vote_type = 'up' then 1 else -1 end)
    from public.votes v where v.answer_id = a.id), 0);

-- only reviewed resources, imported ones keep their ratings
update public.care_resources c set rating = r.rating, review_count = r.total
from (
  select resource_id, round(avg(rating)::numeric, 1) as rating, count(*)::integer as total
  from public.care_reviews group by resource_id
) r
where c.id = r.resource_id;

notify pgrst, 'reload schema';
