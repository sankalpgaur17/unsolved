-- Run in the Supabase SQL Editor after community-launch.sql. Safe to run twice.
-- 20 more starter problems, mostly tech and AI. Existing posts are untouched.
begin;
create temporary table more_prompts(id uuid primary key, category text,title text unique,description text,tags text[]) on commit drop;
insert into more_prompts values
('ba5e1200-1eed-4a11-8820-682044eac3fd','Technology','AI answers cite sources that do not exist','A student asks a chatbot for references and some of the papers cannot be found anywhere. Checking each one takes longer than searching from scratch. How can students confirm that a citation is real and supports the claim before they submit?',array['ai','research']),
('ba5e1200-1eed-4a11-8820-79c0a4749533','Education','Coding with AI hides what a student does not understand','A learner submits a working program written with an assistant but cannot fix it when one requirement changes. How can courses check understanding without banning the tools?',array['ai','learning']),
('ba5e1200-1eed-4a11-8820-fb330a6c2499','Technology','Maintainers drown in low-quality AI bug reports','A volunteer spends an evening on a detailed security report that describes a function that is not in the code. How can projects filter out generated noise without turning away real first-time contributors?',array['ai','opensource']),
('ba5e1200-1eed-4a11-8820-07575a71c0cf','Privacy & Security','A familiar voice on the phone may be cloned','A parent gets an urgent call in their childs voice asking for money. There is no quick way to tell whether it is real. How can families and banks verify a caller under pressure?',array['ai','fraud']),
('ba5e1200-1eed-4a11-8820-f5e7340ac087','Privacy & Security','Small firms cannot tell what staff paste into AI tools','An employee pastes a customer list into a chatbot to tidy it up. Nobody knows it happened. How can a small business prevent leaks without blocking useful tools?',array['ai','data']),
('ba5e1200-1eed-4a11-8820-ffb290d186eb','Technology','AI assistants lose context between sessions','A developer explains the same project rules every morning, and the assistant repeats a mistake corrected last week. How can tools remember decisions in a form people can inspect and edit?',array['ai','developers']),
('ba5e1200-1eed-4a11-8820-1de393b9d219','Technology','AI usage bills are hard to predict','A student project runs a model in a loop overnight and the free credit is gone by morning. How can small teams set limits and see which feature is spending the money?',array['ai','cost']),
('ba5e1200-1eed-4a11-8820-d8f8fe0109e2','Accessibility','Chatbots struggle with mixed-language questions','A person types a question in Hindi written in English letters mixed with local words. The answer misses the point. How can services understand the way people actually write?',array['ai','language']),
('ba5e1200-1eed-4a11-8820-598a4372cf5f','Government & Public Services','Citizens cannot find the schemes they qualify for','A small entrepreneur may be eligible for several programmes spread across different portals, each with its own forms. How can people find the right ones without paying an agent?',array['schemes','access']),
('ba5e1200-1eed-4a11-8820-02e67e835609','Government & Public Services','Land records disagree with what is on the ground','A familys plot boundary on an old map does not match the fence their neighbours recognise. A sale stalls for months. How can records be checked and corrected with evidence both sides can see?',array['land','maps']),
('ba5e1200-1eed-4a11-8820-69904c9c23f7','Food & Agriculture','Crop disease is noticed after it has spread','A farmer sees spots on a few leaves and waits for someone to advise. By then the next field is affected. How can growers get a trustworthy early diagnosis on a basic phone with poor signal?',array['farming','ai']),
('ba5e1200-1eed-4a11-8820-856dfd9b4eb5','Food & Agriculture','Produce grading changes from one buyer to the next','The same sack of onions is graded differently at two procurement centres and the farmer cannot contest it. How can quality be assessed consistently and explained?',array['farming','markets']),
('ba5e1200-1eed-4a11-8820-fd413c14cb51','Environment','Waste collectors are left out of formal recycling','An informal collector knows every lane but has no way to hear about a large pickup or prove what was delivered. How can apartments and recyclers work with them fairly?',array['recycling','livelihoods']),
('ba5e1200-1eed-4a11-8820-c9c528814288','Environment','Flood warnings are too broad to act on','A district-wide alert arrives while some streets stay dry and one underpass fills in minutes. How can warnings reach the few blocks that need to move?',array['flooding','alerts']),
('ba5e1200-1eed-4a11-8820-8b42f48e94be','Healthcare','Eye damage from diabetes is found too late','A patient far from a specialist has no symptoms and skips the yearly eye check. How can screening reach village clinics and explain why someone is referred?',array['ai','screening']),
('ba5e1200-1eed-4a11-8820-35da2695b84b','Healthcare','Patients repeat their history at every counter','An elderly patient describes the same illness at registration, to a nurse and to a doctor, and details change each time. How can it be recorded once and corrected by the patient?',array['records','clinics']),
('ba5e1200-1eed-4a11-8820-b885f001a8a1','Transportation','Train arrival times change without useful warning','A passenger reaches the station on time and then watches the estimate slip repeatedly. How can riders get a forecast that says how certain it is?',array['trains','forecasting']),
('ba5e1200-1eed-4a11-8820-df5ed7e666dc','Education','Internship applications vanish without feedback','A final-year student applies to dozens of openings and hears nothing, so the next application is no better. How can students learn which skills are missing?',array['careers','students']),
('ba5e1200-1eed-4a11-8820-0c91db52a993','Social Impact','People with the same local problem never find each other','Several residents complain separately about one broken streetlight stretch, and none knows the others exist. How can they combine evidence and follow up together?',array['community','civic']),
('ba5e1200-1eed-4a11-8820-33b4a9964c35','Business & Productivity','Small shops keep accounts in scattered chats and notebooks','An owner records credit sales on paper and payments arrive by phone. Month-end totals never match. How can a shop reconcile them without changing how customers pay?',array['smallbusiness','payments']);
insert into public.problems(id,category_id,title,description,tags,is_anonymous,is_draft,author_id)
select s.id,c.id,s.title,s.description,s.tags,true,false,null
from more_prompts s join public.categories c on c.name=s.category
where not exists(select from public.problems p where p.id=s.id or p.title=s.title)
order by s.id on conflict(id) do nothing;
do $$begin
if (select count(distinct p.title) from public.published_problems p join more_prompts s on s.title=p.title)<>20 then
 raise exception 'Expected 20 published prompts. Check the categories.';
end if;
end$$;
commit;
select count(*) as starter_problems from public.problems where id::text like 'ba5e1200-1eed-4a11-8820-%' and author_id is null;
