# Unsolved

A browser community for sharing problems, discussing them and making private introductions.

## Run

Use Node.js 24. Run `npm ci`, then `npm start`. Open http://localhost:3000. Set PORT to change the port. The default server reads and writes the configured Supabase project. It does not open the former SQLite database or import sample posts. Do not publish test content in the live project.

For isolated sample data use `DEMO_MODE=1 npm start` locally. Demo accounts are shared and temporary. Never expose demo mode publicly.

## Authentication and data

Supabase Auth sends and verifies email codes. Configure both signup and magic link templates with the OTP token. Override SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY together to use a different project with a compatible schema. Never supply a service role key. The server uses the caller's access token and Supabase row policies. Existing SQLite logins require fresh verification. Sessions expire with the Supabase token or one-hour cookie and currently have no refresh. When cookies are blocked the app stores the access token in tab session storage. Sign out to clear it.

The Supabase project must have the previously configured profiles, categories, problems, comments, problem_reactions, problem_bookmarks, problem_followers, connection_requests, profile_contacts, notification_preferences, notifications, badges, user_badges and reports tables. Public feeds read published_problems, published_comments and problem_reaction_counts. The app requires the is_admin and get_visible_contacts functions. Database triggers handle achievements and notifications. Anonymous authors initiate external contact after accepting a request. Their IDs remain hidden in public views. Only request participants see requests, so the live feed omits the demo's global request filter.

## Test

Run `npm test` with Chromium at /usr/bin/chromium. Local demo and simulated Supabase tests run on ports 3001 and 3019. These tests do not send email or verify production row policies.

## Preview limitations

The app fetches paged snapshots after actions. Reload to see other members' latest changes. Optimize queries and audit policies before scaling. Connection email preferences are stored but delivery is not active. Moderators can mark reports reviewed or dismissed. Removing another member's content requires additional permissions. Profile settings update several tables separately. Some changes can persist if another write fails. Uploads and long-lived sign-in remain open.

Icons by Lucide, DM Sans and Lora via Fontsource, sample avatars via Pravatar. Fonts and icons are copied from installed packages during setup.

### Private feedback

Run feedback.sql once in the project's Supabase SQL Editor before deploying this version. Signed-in members can submit feedback. Review submissions in Table Editor under public.app_feedback. The browser roles have no read access. The demo uses its local database instead.

Run npm test for browser checks including slow requests, feedback retry and mobile layout.
