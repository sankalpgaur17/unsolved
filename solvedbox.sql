-- Run in the Supabase SQL Editor. Safe to run twice.
-- Solvedbox: products people list, their yearly payment, and up and down votes.
begin;
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references public.profiles(id) on delete cascade,
 maker text not null check(length(trim(maker)) between 1 and 80),
 name text not null check(length(trim(name)) between 1 and 60),
 url text not null check(length(url)<=300 and url ~ '^https://[^\s"''<>]+\.[^\s"''<>]+$'),
 logo text not null check(length(logo)<=20000 and logo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$'),
 about text not null check(length(trim(about)) between 1 and 160),
 tags text[] not null default '{}' check(cardinality(tags)<=5 and length(array_to_string(tags,','))<=160),
 home boolean not null default false,
 free boolean not null default false,
 -- unpaid, then review once paid, then live or declined. refunded takes it down.
 status text not null default 'unpaid' check(status in ('unpaid','review','live','declined','refunded')),
 live_until timestamptz,
 sessions text[] not null default '{}',
 payments text[] not null default '{}',
 created_at timestamptz not null default now()
);
create table if not exists public.product_votes (
 product_id uuid not null references public.products(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 value smallint not null check(value in (-1,1)),
 primary key(product_id,user_id)
);
alter table public.products enable row level security;
alter table public.product_votes enable row level security;
revoke all on public.products, public.product_votes from public, anon, authenticated;
-- Payment details stay out of reach: only these columns can be read.
grant select(id,owner,maker,name,url,logo,about,tags,home,free,status,live_until,created_at) on public.products to anon, authenticated;
grant select on public.product_votes to authenticated;
drop policy if exists see_live_products on public.products;
create policy see_live_products on public.products for select to anon, authenticated using (status='live' and live_until>now());
drop policy if exists see_own_products on public.products;
create policy see_own_products on public.products for select to authenticated using (owner=auth.uid() or public.is_admin());
drop policy if exists see_own_votes on public.product_votes;
create policy see_own_votes on public.product_votes for select to authenticated using (user_id=auth.uid());
-- There are no write policies: every change goes through the functions below.

create or replace function public.product_scores() returns table(product_id uuid, score bigint)
language sql stable security definer set search_path='' as $$
 select p.id, coalesce(sum(v.value),0) from public.products p left join public.product_votes v on v.product_id=p.id
 where p.status='live' and p.live_until>now() group by p.id
$$;

-- The first 5 listings are free. A declined one gives its place back.
create or replace function public.free_listings_left() returns integer
language sql stable security definer set search_path='' as $$
 select greatest(0, 5-count(*))::integer from public.products where free and status in ('review','live')
$$;

create or replace function public.submit_product(maker text, name text, url text, logo text, about text, tags text[], home boolean, allow_free boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid := auth.uid(); gift boolean; pid uuid;
begin
 if me is null then raise exception 'sign in' using errcode='42501'; end if;
 -- One at a time, so two people cannot take the same free place.
 perform pg_advisory_xact_lock(7205759);
 if (select count(*) from public.products p where p.owner=me and p.created_at>now()-interval '1 day')>=5 then
  raise exception 'too many' using errcode='P0001'; end if;
 gift := coalesce(allow_free,false) and public.free_listings_left()>0
  and not exists(select 1 from public.products p where p.owner=me and p.free and p.status in ('review','live'));
 insert into public.products(owner,maker,name,url,logo,about,tags,home,free,status)
 values(me,trim(submit_product.maker),trim(submit_product.name),trim(submit_product.url),submit_product.logo,trim(submit_product.about),
  coalesce(submit_product.tags,'{}'), gift or coalesce(submit_product.home,false), gift, case when gift then 'review' else 'unpaid' end)
 returning id into pid;
 return jsonb_build_object('id',pid,'free',gift);
end$$;

create or replace function public.vote_product(pid uuid, vote integer) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid := auth.uid();
begin
 if me is null then raise exception 'sign in' using errcode='42501'; end if;
 if not exists(select 1 from public.products p where p.id=pid and p.owner<>me and p.status='live' and p.live_until>now()) then
  raise exception 'not available' using errcode='P0001'; end if;
 if vote=0 then delete from public.product_votes v where v.product_id=pid and v.user_id=me;
 else insert into public.product_votes(product_id,user_id,value) values(pid,me,vote)
  on conflict(product_id,user_id) do update set value=excluded.value;
 end if;
end$$;

-- For the owner of onsolved: approve or decline a listing. The year starts when it is approved.
create or replace function public.review_product(pid uuid, approve boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(public.is_admin(),false) then raise exception 'forbidden' using errcode='42501'; end if;
 if approve then update public.products set status='live', live_until=now()+interval '1 year' where id=pid and status='review';
 else update public.products set status='declined' where id=pid and status in ('review','live'); end if;
 if not found then raise exception 'already handled' using errcode='P0001'; end if;
end$$;

-- Only the site's own server may call these three.
create or replace function public.product_checkout(pid uuid, session text) returns void
language sql security definer set search_path='' as $$
 update public.products set sessions=sessions||session where id=pid and status='unpaid'
$$;
create or replace function public.product_paid(pid uuid, session text, payment text) returns text
language plpgsql security definer set search_path='' as $$
declare now_is text;
begin
 -- Dodo Payments may send the same message again, so a payment counts once.
 update public.products set payments=case when payment=any(payments) then payments else payments||payment end,
  status=case when status='unpaid' then 'review' else status end
 where id=pid and session=any(sessions) returning status into now_is;
 return now_is;
end$$;
create or replace function public.product_refunded(payment text) returns void
language sql security definer set search_path='' as $$
 -- When someone paid twice by mistake, refunding the extra payment leaves the listing up.
 update public.products set payments=array_remove(payments,payment),
  status=case when cardinality(array_remove(payments,payment))=0 then 'refunded' else status end
 where payment=any(payments)
$$;
revoke all on function public.product_scores(), public.free_listings_left(), public.submit_product(text,text,text,text,text,text[],boolean,boolean),
 public.vote_product(uuid,integer), public.review_product(uuid,boolean), public.product_checkout(uuid,text), public.product_paid(uuid,text,text), public.product_refunded(text)
 from public, anon, authenticated;
grant execute on function public.product_scores(), public.free_listings_left() to anon, authenticated;
grant execute on function public.submit_product(text,text,text,text,text,text[],boolean,boolean), public.vote_product(uuid,integer), public.review_product(uuid,boolean) to authenticated;
grant execute on function public.product_checkout(uuid,text), public.product_paid(uuid,text,text), public.product_refunded(text) to service_role;
notify pgrst,'reload schema';
commit;
select 'ready' as solvedbox;
