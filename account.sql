begin;
alter table public.profiles
  add column if not exists profession text check (char_length(profession)<=100),
  add column if not exists avatar_jpeg text check (length(avatar_jpeg)<=16000 and avatar_jpeg ~ '^data:image/jpeg;base64,/9j/[a-zA-Z0-9+/=]+$');
grant select (profession,avatar_jpeg) on public.profiles to anon,authenticated;
grant update (profession,avatar_jpeg,username) on public.profiles to authenticated;

-- Only the current account can look up its own follower list.
create or replace function public.my_followers()
returns table(member_id uuid)
language sql stable security definer set search_path='' as $$
  select sender from public.member_links
  where recipient=auth.uid() and kind='follow'
$$;
revoke all on function public.my_followers() from public,anon;
grant execute on function public.my_followers() to authenticated;
create index if not exists member_follow_recipient on public.member_links(recipient) where kind='follow';
notify pgrst,'reload schema';
commit;
