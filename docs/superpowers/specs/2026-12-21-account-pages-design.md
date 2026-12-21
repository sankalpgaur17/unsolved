# Account pages: design

Status: approved by the owner on 2026-12-21 (option 1 for other members' profiles).

## Intent and why
The sidebar options (Profile, My problems, Discussions, Badges, Settings) and the Following and Followers lists open as pop-ups. They feel cramped and hide a member's activity. The owner wants each one to be a dedicated page, with problems and discussions laid out down the page like posts on X, so the site feels like a real social product.

## Goals
- Every sidebar option is a real page with its own address.
- Problems appear as a vertical timeline of full cards.
- Discussions show each problem as a card with the member's comments and replies stacked beneath it.
- The profile page shows Following and Followers counts. Clicking a count opens a page listing those people.
- Keep the current data code, problem card and API.

## Non-goals
- No database or SQL change.
- No follower or following counts or lists on other members' profiles.
- No change to posting, commenting, reactions or sign-in behaviour.

## Anti-goals (a failure even if it works)
- Exposing who follows whom to other members.
- Breaking existing links (`/problems/{id}`, `#panel/...`) or the SEO pages.
- Pop-ups still being the main way to reach these areas.

## Constraints
- Next.js app on `main`. Only Home, About, How it works and `/problems/[id]` are real pages today. The signed-in area is drawn client-side by `public/app.js` and `public/account.js` using `api()` and the global data object `d`.
- Followers are visible only to their owner (`my_followers()` in `account.sql`). The following list is the member's own `member_links` rows.
- Existing tests (`ux-test.js`, `test.js`, `otp-test.js`) must keep passing, with selectors updated where markup changes.

## Approaches considered
1. **Client-rendered pages that reuse today's data code (chosen).** New routes render the account views in the main area using the existing `d` data and card markup. Lowest risk, no SQL change, matches how the signed-in area already works.
2. **Server-rendered private pages.** Better for first paint but private data would need server session handling and Supabase calls from the server. More work and more risk for pages that search engines must not index anyway.
3. **Keep pop-ups and restyle them.** Does not meet the request for dedicated pages.

The owner chose the direction in conversation; option 1 is my call for how it is built.

## Design

### Routes
| Address | Page |
|---|---|
| `/profile` | Own profile header, then own public problems timeline. "Edit profile" opens the existing form in place of the timeline (no separate address). |
| `/my-problems` | Timeline with tabs Published, Drafts, Followed |
| `/discussions` | Threads the member joined or that happened on their problems |
| `/badges` | Badges and progress (and the moderation reports list for moderators) |
| `/settings` | Existing settings |
| `/following` | People the member follows, with Unfollow |
| `/followers` | People who follow the member |
| `/members/{handle}` | Another member's profile: photo, name, @handle, profession, bio, social links, badges, public problems timeline. No counts or lists. Follow or Unfollow button. |

Signed-out visitors who open a private page are asked to sign in, then returned to it. Old pop-up entry points open the matching page.

### Layout
- Desktop: sidebar on the left with the current item highlighted, content column in the middle.
- Mobile: the existing account drawer lists the same items and navigates to pages.
- Counts in the sidebar and on the profile header link to `/following` and `/followers`.

### Timelines
Reuse the existing problem card (`card()` in `public/app.js`) in one column, newest first, with a "Show more" control as on the home feed.

### Discussions page
Each entry: the problem card on top, then the member's comments and replies in order beneath it, indented, with who they replied to when relevant. A button opens the full thread. Threads on the member's own problems that have comments are included.

### Other members' profiles
Public data only (what the profile pop-up shows today). Follow and Unfollow stay. Followers and following are not shown.

## Left to the builder
Exact file layout for the new routes, shared sidebar component, empty states, loading states, and test selector updates.

## Open items
- Later option: counts or lists on other members' profiles needs a SQL change and a privacy decision.
