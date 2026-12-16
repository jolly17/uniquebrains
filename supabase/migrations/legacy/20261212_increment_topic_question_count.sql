-- Recompute the cached topic count for the current user's question.
-- Whitelisting the operation keeps this SECURITY DEFINER RPC scoped to one field.
create or replace function public.increment(
  table_name text,
  row_id uuid,
  column_name text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null
    or table_name is distinct from 'topics'
    or column_name is distinct from 'question_count'
    or not exists (
      select 1 from public.questions q
      where q.topic_id = row_id and q.author_id = auth.uid()
    ) then
    raise exception 'Not allowed to update this counter';
  end if;

  update public.topics t
  set question_count = (
    select count(*)::integer from public.questions q where q.topic_id = row_id
  )
  where t.id = row_id;

  if not found then
    raise exception 'Topic not found';
  end if;
end;
$$;

revoke all on function public.increment(text, uuid, text) from public, anon;
grant execute on function public.increment(text, uuid, text) to authenticated;
