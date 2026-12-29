-- Run in the Supabase SQL Editor after solutions.sql. Safe to run twice.
-- Notifications for new followers, "I face this", "I want to solve this", comments and replies.
begin;
alter table public.notifications add column if not exists actor_id uuid references public.profiles(id) on delete set null;
alter table public.notifications alter column problem_id drop not null;
grant select (actor_id) on public.notifications to authenticated;
create index if not exists notifications_recent on public.notifications(user_id, created_at desc);

-- Allow the new types, keeping every type already allowed.
do $$declare c record; begin
 for c in select conname, pg_get_constraintdef(oid) def from pg_constraint
  where conrelid='public.notifications'::regclass and contype='c'
   and pg_get_constraintdef(oid) like '%notification_type%' and pg_get_constraintdef(oid) not like '%want_to_solve%'
 loop
  execute format('alter table public.notifications drop constraint %I', c.conname);
  execute format('alter table public.notifications add constraint %I check ((%s) or notification_type in (''new_follower'',''problem_faced'',''want_to_solve'',''problem_solved''))',
   c.conname, substring(c.def from '^CHECK \((.*)\)$'));
 end loop;
end$$;

-- One notification per person, action and problem, so switching a button on and off does not repeat it.
create or replace function public.add_notification(recipient uuid, actor uuid, kind text, pid uuid, words text) returns void
language sql security definer set search_path='' as $$
 insert into public.notifications(user_id, actor_id, problem_id, notification_type, message)
 select recipient, actor, pid, kind, coalesce((select display_name from public.profiles where id=actor),'Someone') || ' ' || words
 where recipient is not null and recipient<>actor and not exists(
  select 1 from public.notifications n where n.user_id=recipient and n.actor_id=actor
   and n.notification_type=kind and n.problem_id is not distinct from pid)
$$;
revoke all on function public.add_notification(uuid,uuid,text,uuid,text) from public, anon, authenticated;

-- In every function below a failure is skipped, so it never blocks the click itself.
create or replace function public.notify_follow() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 begin
  if new.kind::text='follow' then
   perform public.add_notification(new.recipient, new.sender, 'new_follower', null, 'started following you');
  end if;
 exception when others then raise warning 'follow notification skipped: %', sqlerrm;
 end;
 return new;
end$$;

create or replace function public.notify_reaction() returns trigger
language plpgsql security definer set search_path='' as $$
declare owner uuid;
begin
 begin
  select author_id into owner from public.problems where id=new.problem_id;
  if new.reaction_type::text='face_this_too' then
   perform public.add_notification(owner, new.user_id, 'problem_faced', new.problem_id, 'faces this too');
  elsif new.reaction_type::text='want_to_solve' then
   perform public.add_notification(owner, new.user_id, 'want_to_solve', new.problem_id, 'wants to solve your problem');
  end if;
 exception when others then raise warning 'reaction notification skipped: %', sqlerrm;
 end;
 return new;
end$$;

create or replace function public.notify_solved() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 begin
  perform public.add_notification((select author_id from public.problems where id=new.problem_id), new.user_id, 'problem_solved', new.problem_id, 'solved your problem');
 exception when others then raise warning 'solved notification skipped: %', sqlerrm;
 end;
 return new;
end$$;

create or replace function public.notify_comment() returns trigger
language plpgsql security definer set search_path='' as $$
declare owner uuid; replied uuid; secret boolean; who text; person uuid;
begin
 begin
  select p.author_id, (p.is_anonymous and p.author_id is not distinct from new.author_id) or coalesce((to_jsonb(new)->>'is_anonymous')::boolean,false)
   into owner, secret from public.problems p where p.id=new.problem_id;
  select author_id into replied from public.comments where id=new.parent_comment_id;
  -- Someone who posted anonymously is never named here.
  who := case when secret and owner=new.author_id then 'The person who posted this' when secret then 'Someone'
   else coalesce((select display_name from public.profiles where id=new.author_id),'Someone') end;
  for person in select distinct x from unnest(array[owner,replied]) x where x is not null and x<>new.author_id loop
   -- Replaces a notification an older rule may have just written for this same comment.
   delete from public.notifications where user_id=person and problem_id=new.problem_id
    and notification_type in ('new_comment','comment_reply') and created_at>=now();
   insert into public.notifications(user_id, actor_id, problem_id, notification_type, message)
   values(person, case when secret then null else new.author_id end, new.problem_id,
    case when person=replied then 'comment_reply' else 'new_comment' end,
    who || case when person=replied then ' replied to your comment' else ' commented on your problem' end);
  end loop;
 exception when others then raise warning 'comment notification skipped: %', sqlerrm;
 end;
 return new;
end$$;

drop trigger if exists zz_notify_follow on public.member_links;
create trigger zz_notify_follow after insert on public.member_links for each row execute function public.notify_follow();
drop trigger if exists zz_notify_reaction on public.problem_reactions;
create trigger zz_notify_reaction after insert on public.problem_reactions for each row execute function public.notify_reaction();
drop trigger if exists zz_notify_comment on public.comments;
create trigger zz_notify_comment after insert on public.comments for each row execute function public.notify_comment();
notify pgrst,'reload schema';
commit;
select case when (select count(*) from pg_trigger where tgname in ('zz_notify_follow','zz_notify_reaction','zz_notify_comment'))=3
 and not exists(select 1 from pg_constraint where conrelid='public.notifications'::regclass and contype='c'
  and pg_get_constraintdef(oid) like '%notification_type%' and pg_get_constraintdef(oid) not like '%want_to_solve%')
 then 'ready' else 'check the setup' end as notifications;
