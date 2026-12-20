begin;
create table if not exists public.app_feedback (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 author uuid default auth.uid() references auth.users on delete set null,
 kind text not null check(kind in ('Suggestion','Bug','Other')),
 message text not null check(length(trim(message)) between 1 and 1500)
);
alter table public.app_feedback enable row level security;
revoke all on public.app_feedback from public, anon, authenticated;
grant insert(kind,message) on public.app_feedback to authenticated;
drop policy if exists submit_feedback on public.app_feedback;
create policy submit_feedback on public.app_feedback for insert to authenticated with check (author=auth.uid());
commit;
