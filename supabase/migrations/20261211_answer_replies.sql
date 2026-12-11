-- nested replies: an answer can point at the answer it replies to
-- existing rls on answers (select all, insert/update/delete own) never reads another table,
-- so replies need no new policy and nothing here can recurse
alter table answers
  add column if not exists parent_id uuid references answers(id) on delete cascade;

create index if not exists idx_answers_parent_id on answers(parent_id);
