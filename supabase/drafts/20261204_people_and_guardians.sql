-- DRAFT, not applied anywhere. Try it on a branch or local copy of the database first.
--
-- One table for people, with relationships on top:
--   profiles        every person. adults have a login (user_id), children may not
--   guardians       who manages whom. a "parent" is just someone with a row here
--   learner_details the sensitive stuff about a learner, readable only by them,
--                   their guardians, their teachers and admins
-- Teaching stays open to everyone: whoever is courses.instructor_id teaches it,
-- and a guardian can act for a child who teaches.
--
-- Everything below only adds things. Existing policies keep working, new ones are
-- permissive so they widen access for guardians and nothing else. Dropping old
-- columns and policies is a separate step once the app has moved over.
--
-- Before running, check what's actually live (the migrations folder isn't a clean history):
--   select tablename, policyname, cmd, roles, qual, with_check
--   from pg_policies where schemaname = 'public' order by 1, 2;
--   select to_regclass('public.students');  -- should be null since 060

begin;

-- 1. people without a login --------------------------------------------------

alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.profiles alter column id set default gen_random_uuid();
alter table public.profiles alter column email drop not null;

-- adults keep id = their auth id, so every existing `id = auth.uid()` check still works.
-- user_id is what links a person to a login, and lets a child claim theirs later
alter table public.profiles
  add column if not exists user_id uuid unique references auth.users (id) on delete cascade;
update public.profiles p
set user_id = p.id
where p.user_id is null
  and exists (select 1 from auth.users u where u.id = p.id);

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, user_id, email, first_name, last_name, role)
  values (
    new.id,
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'student')
  );
  return new;
end;
$$ language plpgsql security definer set search_path = '';

-- 2. guardians ---------------------------------------------------------------

create table if not exists public.guardians (
  guardian_id uuid not null references public.profiles (id) on delete cascade,
  child_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (guardian_id, child_id),
  check (guardian_id <> child_id)
);
create index if not exists guardians_child_id_idx on public.guardians (child_id);
alter table public.guardians enable row level security;

create policy "guardians_select_own" on public.guardians for select
  using (guardian_id = auth.uid() or child_id = auth.uid());
create policy "guardians_delete_own" on public.guardians for delete
  using (guardian_id = auth.uid());
-- rows are only created through add_child() below

-- 3. helpers -----------------------------------------------------------------
-- security definer so policies can call them without recursing through each other's rls

create or replace function public.can_act_as(person uuid)
returns boolean as $$
  select person = auth.uid()
    or exists (
      select 1 from public.guardians g
      where g.guardian_id = auth.uid() and g.child_id = person
    );
$$ language sql stable security definer set search_path = '';

create or replace function public.teaches(person uuid, course uuid)
returns boolean as $$
  select exists (select 1 from public.courses c where c.id = course and c.instructor_id = person);
$$ language sql stable security definer set search_path = '';

create or replace function public.learns(person uuid, course uuid)
returns boolean as $$
  select exists (
    select 1 from public.enrollments e
    where e.course_id = course and e.student_id = person and e.status = 'active'
  );
$$ language sql stable security definer set search_path = '';

grant execute on function public.can_act_as(uuid) to authenticated;
grant execute on function public.teaches(uuid, uuid) to authenticated;
grant execute on function public.learns(uuid, uuid) to authenticated;

-- 4. learner details ---------------------------------------------------------

create table if not exists public.learner_details (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  date_of_birth date,
  age integer,
  grade_level text,
  neurodiversity_profile text[] not null default '{}',
  other_needs text,
  interests text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.learner_details enable row level security;

create policy "learner_details_self_or_guardian" on public.learner_details for all
  using (public.can_act_as(profile_id))
  with check (public.can_act_as(profile_id));

create policy "learner_details_their_teachers" on public.learner_details for select
  using (
    exists (
      select 1 from public.enrollments e
      join public.courses c on c.id = e.course_id
      where e.student_id = learner_details.profile_id
        and e.status <> 'dropped'
        and c.instructor_id = auth.uid()
    )
  );

create policy "learner_details_admin" on public.learner_details for all
  using (public.is_admin(auth.uid()));

-- copy what's there today. the profiles columns stay until the app reads from here
insert into public.learner_details
  (profile_id, date_of_birth, age, grade_level, neurodiversity_profile, other_needs, interests)
select id, date_of_birth, age, grade_level,
       coalesce(neurodiversity_profile, '{}'), other_needs, coalesce(interests, '{}')
from public.profiles
where date_of_birth is not null or age is not null or grade_level is not null
   or cardinality(neurodiversity_profile) > 0 or other_needs is not null
   or cardinality(interests) > 0
on conflict (profile_id) do nothing;

-- 5. adding and removing children ---------------------------------------------

create or replace function public.add_child(
  first_name text,
  last_name text,
  date_of_birth date default null,
  grade_level text default null,
  neurodiversity_profile text[] default '{}',
  other_needs text default null,
  interests text[] default '{}'
)
returns public.profiles as $$
declare
  child public.profiles;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;

  insert into public.profiles (first_name, last_name, role)
  values (add_child.first_name, add_child.last_name, 'student')
  returning * into child;

  insert into public.guardians (guardian_id, child_id) values (auth.uid(), child.id);

  insert into public.learner_details
    (profile_id, date_of_birth, grade_level, neurodiversity_profile, other_needs, interests)
  values (child.id, add_child.date_of_birth, add_child.grade_level,
          coalesce(add_child.neurodiversity_profile, '{}'), add_child.other_needs,
          coalesce(add_child.interests, '{}'));

  return child;
end;
$$ language plpgsql security definer set search_path = '';

grant execute on function public.add_child(text, text, date, text, text[], text, text[]) to authenticated;

-- only for children without their own login. a child with a login has to be unlinked instead
create policy "profiles_guardian_delete_child" on public.profiles for delete
  using (user_id is null and id <> auth.uid() and public.can_act_as(id));

-- 6. guardians act for their children ------------------------------------------

create policy "profiles_guardian_update" on public.profiles for update
  using (public.can_act_as(id))
  with check (public.can_act_as(id));

create policy "enrollments_acting_select" on public.enrollments for select
  using (public.can_act_as(student_id));
create policy "enrollments_acting_insert" on public.enrollments for insert
  with check (public.can_act_as(student_id));
create policy "enrollments_acting_update" on public.enrollments for update
  using (public.can_act_as(student_id));

create policy "sessions_acting_select" on public.sessions for select
  using (
    exists (
      select 1 from public.enrollments e
      where e.course_id = sessions.course_id
        and e.status = 'active'
        and public.can_act_as(e.student_id)
        and (sessions.student_id is null or sessions.student_id = e.student_id)
    )
  );

create policy "courses_acting_insert" on public.courses for insert
  with check (public.can_act_as(instructor_id));
create policy "courses_acting_update" on public.courses for update
  using (public.can_act_as(instructor_id))
  with check (public.can_act_as(instructor_id));
create policy "courses_acting_delete" on public.courses for delete
  using (public.can_act_as(instructor_id));

create policy "messages_acting_select" on public.messages for select
  using (
    exists (
      select 1 from public.guardians g
      where g.guardian_id = auth.uid()
        and (
          (messages.recipient_id is null
            and (public.learns(g.child_id, messages.course_id)
                 or public.teaches(g.child_id, messages.course_id)))
          or g.child_id in (messages.sender_id, messages.recipient_id)
        )
    )
  );
create policy "messages_acting_insert" on public.messages for insert
  with check (
    public.can_act_as(sender_id)
    and (public.learns(sender_id, course_id) or public.teaches(sender_id, course_id))
  );

commit;

-- Not in this draft, decide separately:
--  * "Public profiles are viewable by everyone" (using true) from 001 is never dropped in the
--    repo. if it's live, anyone with the anon key can read every profile's email, phone, date
--    of birth and neurodiversity fields. once the app reads learner data from learner_details,
--    drop those columns from profiles and hide email/phone (a public view of safe columns).
--  * homework submissions, reviews and care reviews still check auth.uid() directly.
--  * notification emails go to profiles.email, which children won't have. send to guardians.
--  * profiles.role and is_admin(): keep for now, admin is the only role that should matter.
--  * linking an existing adult account as someone's child needs an invite/consent flow.
