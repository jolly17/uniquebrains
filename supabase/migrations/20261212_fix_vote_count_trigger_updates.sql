-- Keep vote totals correct when a vote changes type or target.
create or replace function public.update_question_vote_count()
returns trigger as $$
begin
  if tg_op = 'INSERT' then
    if new.question_id is not null then
      update public.questions
      set vote_count = vote_count + case when new.vote_type = 'up' then 1 else -1 end
      where id = new.question_id;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if old.question_id is not null then
      update public.questions
      set vote_count = vote_count - case when old.vote_type = 'up' then 1 else -1 end
      where id = old.question_id;
    end if;
    return old;
  end if;

  if old.question_id is distinct from new.question_id then
    if old.question_id is not null then
      update public.questions
      set vote_count = vote_count - case when old.vote_type = 'up' then 1 else -1 end
      where id = old.question_id;
    end if;
    if new.question_id is not null then
      update public.questions
      set vote_count = vote_count + case when new.vote_type = 'up' then 1 else -1 end
      where id = new.question_id;
    end if;
  elsif old.vote_type is distinct from new.vote_type and new.question_id is not null then
    update public.questions
    set vote_count = vote_count
      + case when new.vote_type = 'up' then 1 else -1 end
      - case when old.vote_type = 'up' then 1 else -1 end
    where id = new.question_id;
  end if;
  return new;
end;
$$ language plpgsql set search_path = '';

create or replace function public.update_answer_vote_count()
returns trigger as $$
begin
  if tg_op = 'INSERT' then
    if new.answer_id is not null then
      update public.answers
      set vote_count = vote_count + case when new.vote_type = 'up' then 1 else -1 end
      where id = new.answer_id;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if old.answer_id is not null then
      update public.answers
      set vote_count = vote_count - case when old.vote_type = 'up' then 1 else -1 end
      where id = old.answer_id;
    end if;
    return old;
  end if;

  if old.answer_id is distinct from new.answer_id then
    if old.answer_id is not null then
      update public.answers
      set vote_count = vote_count - case when old.vote_type = 'up' then 1 else -1 end
      where id = old.answer_id;
    end if;
    if new.answer_id is not null then
      update public.answers
      set vote_count = vote_count + case when new.vote_type = 'up' then 1 else -1 end
      where id = new.answer_id;
    end if;
  elsif old.vote_type is distinct from new.vote_type and new.answer_id is not null then
    update public.answers
    set vote_count = vote_count
      + case when new.vote_type = 'up' then 1 else -1 end
      - case when old.vote_type = 'up' then 1 else -1 end
    where id = new.answer_id;
  end if;
  return new;
end;
$$ language plpgsql set search_path = '';

-- Repair totals left wrong by the previous UPDATE trigger behavior.
update public.questions q
set vote_count = coalesce((
  select sum(case when v.vote_type = 'up' then 1 else -1 end)
  from public.votes v where v.question_id = q.id
), 0);

update public.answers a
set vote_count = coalesce((
  select sum(case when v.vote_type = 'up' then 1 else -1 end)
  from public.votes v where v.answer_id = a.id
), 0);
