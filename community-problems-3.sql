-- Run in the Supabase SQL Editor after community-problems-2.sql. Safe to run twice.
-- 10 small everyday problems, matching the launch video. Existing posts are untouched.
begin;
create temporary table everyday_prompts(id uuid primary key, category text,title text unique,description text,tags text[]) on commit drop;
insert into everyday_prompts values
('ba5e1200-1eed-4a11-8820-dd3cd3a09dfb','Technology','Finding one photo in a gallery of thousands','Someone remembers the day, the place and who was in the picture, yet still scrolls for ten minutes to find it. How can people find a photo by describing what they remember?',array['photos','search']),
('ba5e1200-1eed-4a11-8820-11e2bb672ce9','Technology','Voice notes are impossible to search later','A friend sends an address inside a four minute voice note, and the listener plays it twice to find it. How can the useful details be pulled out and kept private?',array['voicenotes','chats']),
('ba5e1200-1eed-4a11-8820-35b44b599876','Technology','Screenshots pile up and the right one is never found','Tickets, recipes and payment proofs all end up as screenshots with no names. How can they sort themselves and clear out once they are no longer needed?',array['screenshots','phones']),
('ba5e1200-1eed-4a11-8820-71668422dac9','Finance','Free trials quietly turn into paid plans','Someone signs up for a free week, forgets, and pays for months before noticing. How can people see every trial and cancel before the first charge?',array['subscriptions','money']),
('ba5e1200-1eed-4a11-8820-8f0c9466d809','Everyday Life','Groceries go bad before anyone remembers them','Spinach turns up at the back of the fridge a week too late. How can a household get a nudge before food expires without typing in every item?',array['food','waste']),
('ba5e1200-1eed-4a11-8820-6ef828dcd8bc','Healthcare','Medicine labels are too small for older people to read','The dose and expiry date are printed in tiny letters, so a parent calls their child every time to check. How can labels be read out clearly and correctly?',array['medicine','parents']),
('ba5e1200-1eed-4a11-8820-a847c7f47741','Transportation','Drivers forget where they parked in big parking lots','Every level looks the same and there is no signal in the basement. How can people get back to their vehicle without having to remember to save the spot?',array['parking','cities']),
('ba5e1200-1eed-4a11-8820-900cc6a4d9b0','Finance','Receipts fade before the warranty ends','A shop asks for the bill, but the printed paper has gone blank. How can proof of purchase last as long as the warranty and be easy to find?',array['receipts','warranty']),
('ba5e1200-1eed-4a11-8820-c9f601ea0685','Environment','Old chargers pile up with nowhere to recycle them','Most homes have a drawer of cables and dead phones, and nobody is sure who takes them. How can people find a safe drop-off nearby and know it is really recycled?',array['ewaste','recycling']),
('ba5e1200-1eed-4a11-8820-0a2b875e1b5b','Everyday Life','Old family photos are fading in albums','Printed photos lose colour every year, and only grandparents know who is in them. How can families save the pictures and the stories behind them together?',array['photos','family']);
insert into public.problems(id,category_id,title,description,tags,is_anonymous,is_draft,author_id)
select s.id,c.id,s.title,s.description,s.tags,true,false,null
from everyday_prompts s join public.categories c on c.name=s.category
where not exists(select from public.problems p where p.id=s.id or lower(p.title)=lower(s.title))
order by s.id on conflict(id) do nothing;
do $$begin
if (select count(distinct lower(p.title)) from public.published_problems p join everyday_prompts s on lower(s.title)=lower(p.title))<>10 then
 raise exception 'Expected 10 published problems. Check the categories.';
end if;
end$$;
commit;
select count(*) as starter_problems from public.problems where id::text like 'ba5e1200-1eed-4a11-8820-%' and author_id is null;
