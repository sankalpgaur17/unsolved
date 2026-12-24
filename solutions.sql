-- Run in the Supabase SQL Editor. Safe to run twice.
-- "I solved this", and public lists of who solved or faces a problem.
begin;
create table if not exists public.problem_solutions (
 problem_id uuid not null references public.problems(id) on delete cascade,
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key (problem_id, user_id)
);
alter table public.problem_solutions enable row level security;
revoke all on public.problem_solutions from public, anon, authenticated;
grant select on public.problem_solutions to anon, authenticated;
grant insert(user_id, problem_id), delete on public.problem_solutions to authenticated;

-- Stops a member's name from appearing on their own anonymous problem.
create or replace function public.own_anonymous(pid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.problems where id=pid and is_anonymous and author_id=auth.uid())
$$;

drop policy if exists see_solutions on public.problem_solutions;
create policy see_solutions on public.problem_solutions for select to anon, authenticated using (true);
drop policy if exists add_solution on public.problem_solutions;
create policy add_solution on public.problem_solutions for insert to authenticated
 with check (user_id=auth.uid() and not public.own_anonymous(problem_id)
  and exists(select 1 from public.published_problems p where p.id=problem_id));
drop policy if exists remove_solution on public.problem_solutions;
create policy remove_solution on public.problem_solutions for delete to authenticated using (user_id=auth.uid());

-- "I face this too" clicks made before today stay private; new ones show the name.
do $$begin
 if not exists(select from information_schema.columns where table_schema='public' and table_name='problem_reactions' and column_name='named') then
  alter table public.problem_reactions add column named boolean not null default false;
  alter table public.problem_reactions alter column named set default true;
 end if;
end$$;
create or replace function public.public_faces() returns table(problem_id uuid, user_id uuid)
language sql stable security definer set search_path='' as $$
 select r.problem_id, r.user_id from public.problem_reactions r
 join public.published_problems v on v.id=r.problem_id
 join public.problems p on p.id=r.problem_id
 where r.named and r.reaction_type='face_this_too'
  and not (p.is_anonymous and p.author_id is not distinct from r.user_id)
$$;
grant execute on function public.public_faces() to anon, authenticated;

-- Allow a new notification type, keeping every type already allowed.
do $$declare c record; begin
 for c in select conname, pg_get_constraintdef(oid) def from pg_constraint
  where conrelid='public.notifications'::regclass and contype='c'
   and pg_get_constraintdef(oid) like '%notification_type%' and pg_get_constraintdef(oid) not like '%problem_solved%'
 loop
  execute format('alter table public.notifications drop constraint %I', c.conname);
  execute format('alter table public.notifications add constraint %I check ((%s) or notification_type=''problem_solved'')',
   c.conname, substring(c.def from '^CHECK \((.*)\)$'));
 end loop;
end$$;

-- Tell the person who posted the problem. A failure here never blocks the click.
create or replace function public.notify_solved() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 begin
  insert into public.notifications(user_id, problem_id, notification_type, message)
  select p.author_id, p.id, 'problem_solved', coalesce((select display_name from public.profiles where id=new.user_id),'Someone') || ' solved your problem'
  from public.problems p where p.id=new.problem_id and p.author_id is not null and p.author_id<>new.user_id;
 exception when others then raise warning 'solved notification skipped: %', sqlerrm;
 end;
 return new;
end$$;
drop trigger if exists notify_solved on public.problem_solutions;
create trigger notify_solved after insert on public.problem_solutions for each row execute function public.notify_solved();
notify pgrst,'reload schema';
commit;
select case when exists(select 1 from pg_constraint where conrelid='public.notifications'::regclass
 and contype='c' and pg_get_constraintdef(oid) like '%problem_solved%') then 'ready' else 'check the rule' end as solved_notifications;
