# unsolved

A browser community for sharing problems, discussing them and following named profiles.

## Run

Use Node.js 24. Run `npm ci`, then `npm run dev`. For a production build, run `npm run build` followed by `npm start`. Open http://localhost:3000. Set PORT to change the port. The default server reads and writes the configured Supabase project. It does not open the former SQLite database or import sample posts. Do not publish test content in the live project.

For isolated sample data build first, then use `PORT=3001 DEMO_MODE=1 DB=:memory: node server.js` at http://127.0.0.1:3001. Demo accounts are shared and temporary. Never expose demo mode publicly.

## Authentication and data

Supabase Auth sends and verifies email codes. Configure both signup and magic link templates with the OTP token. Override SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY together to use a different project with a compatible schema. Never supply a service role key. The server uses the caller's access token and Supabase row policies. Existing SQLite logins require fresh verification. Sessions expire with the Supabase token or one-hour cookie and currently have no refresh. When cookies are blocked the app stores the access token in tab session storage. Sign out to clear it.

The Supabase project must have the previously configured profiles, categories, problems, comments, problem_reactions, problem_bookmarks, problem_followers, member_links, profile_contacts, notifications, badges, user_badges and reports tables. Public feeds read published_problems, published_comments and problem_reaction_counts. The app requires the is_admin and get_visible_contacts functions. Database triggers handle achievements and notifications. Run community-launch.sql in Supabase to enable one-way following and load the 120 starter problems. It also disables the earlier request workflow. Following does not change contact visibility. Anonymous authors and their replies have no profile link.

## Test

Run `npm test` with Chromium at /usr/bin/chromium. Local demo and simulated Supabase tests run on ports 3001 and 3019. These tests do not send email or verify production row policies.

## Preview limitations

The app fetches paged snapshots after actions. Reload to see other members' latest changes. Optimize queries and audit policies before scaling. Moderators can mark reports reviewed or dismissed. Removing another member's content requires additional permissions. Profile settings update several tables separately. Some changes can persist if another write fails. Uploads and long-lived sign-in remain open.

Icons by Lucide, Geist via Fontsource, sample avatars via Pravatar. Fonts and icons are copied from installed packages during setup.

### Private feedback

Run feedback.sql once in the project's Supabase SQL Editor before deploying this version. Signed-in members can submit feedback. Review submissions in Table Editor under public.app_feedback. The browser roles have no read access. The demo uses its local database instead.

Run npm test for browser checks including slow requests, feedback retry and mobile layout.

## Public discovery

Next.js App Router renders the homepage, About and individual discussions using React and TypeScript. Browser scripts enhance these pages with the existing filters, account and discussion workflows after hydration. The Node API at /api handles authenticated actions. The public render reads anonymously and projects only display fields. It does not use session cookies. Keep server rendering request-scoped so removal takes effect on the next request.

Each /problems/{id} page has a canonical URL, share metadata and DiscussionForumPosting JSON-LD. The About FAQ uses the same source for visible answers and structured data. Old fragment links open the corresponding page through the browser. The sitemap lists the homepage, About and all published problems. Example cards and drafts have no public URLs. Preview builds opt out of indexing.

The default canonical origin is https://unsolved-silk.vercel.app. Set SITE_URL to the production origin before building if the domain changes. After production release, verify /robots.txt and /sitemap.xml. Submit the sitemap to Google Search Console and Bing Webmaster Tools in the verified property. Inspect a published problem after indexing. A crawlable page does not guarantee ranking or AI citations.

The public reader currently loads the anonymous community snapshot. As the corpus grows, replace this with indexed per-problem queries and paginated listings. Do not cache personalized API responses.

## Account sidebar

After the community setup, run account.sql once in Supabase SQL Editor. It adds the public profession and compressed avatar fields and a caller-scoped follower lookup. Without it, existing profiles, search, discussions and following remain available. The signed-in email comes from Supabase Auth and is never copied into profiles. The editor supports X and LinkedIn. Previously entered email contact records are left unchanged in the database.

Appearance is per browser. Carousel and in-app notification preferences are stored per user in that browser. Profile photos are cropped to a square and compressed to a 160-pixel JPEG before upload.

## Notifications

After solutions.sql, run notifications.sql once in Supabase SQL Editor. Database triggers then add a notification when someone follows a member, faces, wants to solve or solved their problem, comments on it or replies to them. Open pages check for new ones every 30 seconds while visible and show a pop-up; the bell keeps the list. An anonymous author is never named.

## Account pages

Signed-in areas are real pages instead of pop-ups: `/profile`, `/my-problems`, `/discussions`, `/badges`, `/settings`, `/following`, `/followers` and `/members/{handle}`. They are `noindex`, are not in the sitemap, and are drawn in the browser by `public/pages.js` after the account data loads; signed-out visitors see a sign-in prompt and return to the same page. Followers and following lists are visible only to their owner; other members' pages show photo, bio and problems without counts.

## Badges

Badges come from the Supabase `badges` table (name, category, threshold); no badge names are hard-coded. `public/badges.js` draws each one as a metallic hexagon whose tier (bronze, silver, gold, platinum) follows threshold order within its category, with the threshold as the big numeral and the category as the ribbon. `/badges` shows them by track, and member pages show the same artwork. When a badge appears that the browser has not seen before, a celebration card shows once; the seen list lives in `localStorage` per browser, and the first load only records existing badges.

## Launch film

The square launch video for X and LinkedIn lives in `video/` (see `video/README.md`); the finished file is `video/out/unsolved-launch.mp4`.
