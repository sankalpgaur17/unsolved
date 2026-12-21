-- Admin dashboard numbers. Run once in the Supabase SQL editor.
-- Only callers for whom public.is_admin() is true can read it; everyone else gets a "forbidden" error.
begin;
create or replace function public.admin_stats()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'totals', jsonb_build_object(
      'members', (select count(*) from auth.users),
      'problems', (select count(*) from problems where not is_draft),
      'solved', (select count(*) from problems where not is_draft and status = 'closed'),
      'comments', (select count(*) from comments),
      'reactions', (select count(*) from problem_reactions)
    ),
    'last7', jsonb_build_object(
      'signups', (select count(*) from auth.users where created_at > now() - interval '7 days'),
      'problems', (select count(*) from problems where not is_draft and created_at > now() - interval '7 days'),
      'comments', (select count(*) from comments where created_at > now() - interval '7 days')
    ),
    'active7', (
      select count(distinct u) from (
        select author_id u from problems where not is_draft and created_at > now() - interval '7 days'
        union select author_id from comments where created_at > now() - interval '7 days'
        union select user_id from problem_reactions where created_at > now() - interval '7 days'
      ) x
    ),
    'contributors', (
      select count(distinct u) from (
        select author_id u from problems where not is_draft
        union select author_id from comments
      ) x
    ),
    'series', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', to_char(g.d, 'YYYY-MM-DD'),
        'signups', (select count(*) from auth.users where created_at::date = g.d),
        'problems', (select count(*) from problems where not is_draft and created_at::date = g.d),
        'comments', (select count(*) from comments where created_at::date = g.d)
      ) order by g.d), '[]'::jsonb)
      from (select generate_series(current_date - 13, current_date, interval '1 day')::date d) g
    ),
    'top', (
      select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select p.title, count(*) faced
        from problem_reactions r join problems p on p.id = r.problem_id
        where r.reaction_type = 'face_this_too' and not p.is_draft
        group by p.id, p.title order by faced desc, p.title limit 5
      ) t
    ),
    'feedback', (
      select coalesce(jsonb_agg(f), '[]'::jsonb) from (
        select kind, message, created_at from app_feedback order by created_at desc limit 12
      ) f
    )
  );
end;
$$;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
commit;
