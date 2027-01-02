-- join links of free courses were readable by anyone, so every link moves to course_links

create or replace function public.keep_paid_link_private() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.meeting_link <> '' then
    insert into public.course_links (course_id, meeting_link) values (new.id, new.meeting_link)
      on conflict (course_id) do update set meeting_link = excluded.meeting_link;
  elsif new.meeting_link = '' then
    delete from public.course_links where course_id = new.id;
  end if;
  -- null means untouched, so this second pass stops here
  if new.meeting_link is not null then
    update public.courses set meeting_link = null where id = new.id;
  end if;
  -- free again: nobody is left waiting to pay
  if new.price = 0 then
    update public.enrollments set status = 'active' where course_id = new.id and status = 'pending';
  end if;
  return null;
end $$;

-- fires the trigger for existing links
update public.courses set meeting_link = meeting_link where meeting_link is not null;
