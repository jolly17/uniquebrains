create or replace function public.validate_answer_parent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent_question_id uuid;
begin
  if tg_op = 'UPDATE' then
    if new.parent_id is distinct from old.parent_id then
      raise exception 'An answer parent cannot be changed after creation';
    end if;
    if new.question_id is distinct from old.question_id then
      raise exception 'An answer cannot be moved to another question';
    end if;
  end if;

  if new.parent_id is not null then
    select question_id into parent_question_id
    from public.answers where id = new.parent_id;
    if parent_question_id is distinct from new.question_id then
      raise exception 'A reply parent must belong to the same question';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists validate_answer_parent_before_write on public.answers;
create trigger validate_answer_parent_before_write
  before insert or update of parent_id, question_id on public.answers
  for each row execute function public.validate_answer_parent();

create or replace function public.decrement_question_answer_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.questions
  set answer_count = greatest(answer_count - 1, 0),
      is_answered = answer_count > 1
  where id = old.question_id;
  return old;
end;
$$;

revoke all on function public.decrement_question_answer_count() from public;

drop trigger if exists decrement_question_answer_count_after_delete on public.answers;
create trigger decrement_question_answer_count_after_delete
  after delete on public.answers
  for each row execute function public.decrement_question_answer_count();
