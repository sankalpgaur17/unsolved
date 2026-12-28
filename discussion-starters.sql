-- Opening questions for 20 starter problems, posted under the site admin's own account.
-- Run in the Supabase SQL Editor. Safe to run twice: a comment that already exists is not added again.
begin;
create temporary table openers(title text, content text) on commit drop;
insert into openers values
('Small businesses miss customer messages across apps','If you sell through more than one app, which one do you miss messages on most? And what do you use today to keep track?'),
('Teachers spend evenings making three versions of one worksheet','Teachers: what takes longer, rewriting the reading level or changing the questions? A sample worksheet would help anyone trying to build this.'),
('Meeting decisions disappear after the call','Would a short list of owners and dates after each call be enough, or does it need to chase people too?'),
('Order details get copied by hand from chat','Which detail goes wrong most often: the item, the time or the address? That is probably the first thing to solve.'),
('Home sellers struggle to make products look trustworthy','Buyers, what makes you trust a home-made product online? Photos, a label, reviews or something else?'),
('Freelancers lose unpaid hours to endless revisions','How do you agree the scope today: a message, a document or a call? Share what has actually worked.'),
('Long videos take hours to cut into short clips','Creators, how do you decide which moment is worth a clip? Knowing that would help whoever builds a tool for this.'),
('Captions for regional languages need fixing line by line','Which language do you caption in, and what kind of word gets it wrong most often?'),
('Good audio is ruined by background noise','Is the noise mostly traffic, fans or other voices? Each needs a different fix.'),
('Creators cannot tell where their work has been reposted','Has anyone found a dependable way to search for copies of their own artwork? Add it here.'),
('Internship applications vanish without feedback','What one line of feedback would have changed your next application?'),
('Handwritten notes cannot be searched before exams','Do your notes mix two languages or lots of diagrams? That changes what a solution needs to handle.'),
('Job seekers rewrite the same resume for every application','Which part do you rewrite every time: the summary, the skills or the project list?'),
('Videos without captions shut out deaf viewers','Does your college or workplace caption announcements? If yes, how is it done?'),
('Important documents are unreadable for low-literacy users','Which documents cause the most trouble: bank letters, medical papers or government forms?'),
('Medicine strips are hard to match to prescriptions','Safety matters here. What should a tool do when it is not sure about a medicine?'),
('Planning a group trip buries everyone in messages','What gets lost first in your group chats: dates, money or bookings?'),
('Phone storage fills with duplicate photos and forwards','What would you want to check yourself before anything is deleted?'),
('Citizens cannot find the schemes they qualify for','Which scheme took you longest to find, and where did you finally find it?'),
('Crop disease is noticed after it has spread','Anyone working with farmers: would a photo check on a basic phone be usable in the field?');

insert into public.comments(problem_id, author_id, content)
select p.id, a.user_id, o.content
from openers o
join public.published_problems p on p.title = o.title
cross join (select user_id from private.administrators order by user_id limit 1) a
where p.id::text like 'ba5e1200-1eed-4a11-8820-%'
  and not exists (select 1 from public.comments c where c.problem_id = p.id and c.content = o.content);
commit;
select count(*) as comments_on_starter_problems from public.comments
where problem_id::text like 'ba5e1200-1eed-4a11-8820-%';
