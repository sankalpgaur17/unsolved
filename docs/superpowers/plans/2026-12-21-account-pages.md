# Account Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the account pop-ups (Profile, My problems, Discussions, Badges, Settings, Following, Followers, other members' profiles) into dedicated pages, with X-style timelines of problems and discussions.

**Architecture:** Each page is a thin Next.js route that renders an empty shell (`#account-page`). A new client script `public/pages.js` fills the shell after `api()` has loaded `d`, reusing the existing `card()`, `person()` and `modal()` code. Form-style pop-ups (settings, badges, edit profile, following, followers) are reused by letting `modal()` render into a page host instead of the dialog. No SQL or API change.

**Tech Stack:** Next.js 16 app router (server shells), plain browser scripts in `public/`, Playwright tests run in `DEMO_MODE=1` on port 3001.

**Spec:** `docs/superpowers/specs/2026-12-21-account-pages-design.md`

## Global Constraints

- No database or SQL change; no new API operations.
- Followers and following lists are the signed-in member's own only. Other members' pages show no counts or lists.
- Existing addresses keep working: `/problems/{id}`, `#panel/{id}`, `#problem/{id}`.
- Account pages are `noindex` and are not added to `app/sitemap.ts`.
- Keep `npm test` passing (`ux-test.js`, `test.js`, `otp-test.js`). No horizontal scroll at widths 320, 375, 390, 768, 980, 1024, 1440.
- Cache-bust: bump the `?v=14` query on `/style.css`, `/app.js`, `/account.js`, `/discovery.js` to `?v=15` (in `app/layout.tsx` and `app/Enhance.tsx`).
- Plain scripts, no bundler: new code goes in `public/pages.js`; follow the existing 2-space prettier style.

## Review Focus

1. Signed-out visitor opens a private page: sees a sign-in prompt, and after signing in stays on that same page.
2. A member with no problems, no discussions, no followers or no badges sees a friendly empty state, never "undefined" or an empty box.
3. `d.self.followers` is `undefined` (list unavailable): the Followers page says "Follower list unavailable." and the sidebar count shows "—".
4. `/members/{handle}` for an unknown handle shows "Member not found" without throwing; for your own handle it goes to `/profile`.
5. Anonymous content: an anonymous problem never appears on its author's public member page; on the author's own pages it appears labelled "Anonymous"; anonymous comments the member wrote still show as theirs on `/discussions`.

---

### Task 1: Route shells, page loader and hook

**Files:**
- Create: `app/AccountPage.tsx`, `app/profile/page.tsx`, `app/my-problems/page.tsx`, `app/discussions/page.tsx`, `app/badges/page.tsx`, `app/settings/page.tsx`, `app/following/page.tsx`, `app/followers/page.tsx`, `app/members/[handle]/page.tsx`, `public/pages.js`, `pages-test.js`
- Modify: `app/Enhance.tsx`, `app/layout.tsx`, `public/app.js` (`draw()`), `package.json` (test script)
- Test: `pages-test.js`

**Interfaces:**
- Produces: `AccountPage({ view, handle? }: { view: string; handle?: string }): JSX` renders `<section class="wrap account-page" id="account-page" data-view="{view}" data-handle="{handle}"><h1 class="sr">{title}</h1><div id="account-body"></div></section>`. Views: `profile`, `my-problems`, `discussions`, `badges`, `settings`, `following`, `followers`, `member`.
- Produces: `renderAccountPage(): void` in `public/pages.js`, called at the end of `draw()` when `#account-page` exists. It fills `#account-body` from `d`. Also `signInPrompt(): string` returning the signed-out prompt HTML.
- Produces: helper `signIn(page)` in `pages-test.js` (demo sign-in: click "Post a problem", then the first `dialog button.cat`).

- [ ] **Step 1: Write the failing test** in `pages-test.js` (same Playwright launch options as `ux-test.js`). Visit `/my-problems` signed out: assert HTTP status 200, `#account-page[data-view="my-problems"]` exists, `#account-body` contains text "Sign in", and `meta[name=robots]` content contains `noindex`. Then visit `/members/someone`, assert status 200.
- [ ] **Step 2: Run it** with `npm run build && PORT=3001 DEMO_MODE=1 DB=:memory: node server.js & node pages-test.js`. Expected: FAIL (404 on `/my-problems`).
- [ ] **Step 3: Implement** the shared `AccountPage` component and the nine route files, each exporting `metadata = { title: "<Title> | Unsolved", robots: { index: false } }` and rendering `<AccountPage view="…"/>`. `members/[handle]` reads `params` (a Promise in Next 16) and passes `handle`. Add `/pages.js?v=15` to `Enhance.tsx` immediately before `/discovery.js` (discovery's `api()` call is what triggers `draw()`), bump versions to 15 everywhere. In `draw()` after `drawRail()` add `if (typeof renderAccountPage === "function") renderAccountPage();`. In `pages.js` implement `renderAccountPage()` to return early without `#account-page`, show `signInPrompt()` (a heading, one sentence, and a `btn("log-in","Sign in","login()","primary")`) when `!d.self`, and otherwise dispatch to a `views` object (empty handlers for now).
- [ ] **Step 4: Run the test again.** Expected: PASS. Also run `npm test` to confirm nothing else broke.
- [ ] **Step 5: Add `node pages-test.js` to the end of the `test` script in `package.json`, then commit** (`git add app public pages-test.js package.json && git commit -m "Add account page routes and loader"`).

---

### Task 2: Sidebar becomes navigation links

**Files:**
- Modify: `public/account.js` (`railContent()`), `public/style.css`
- Test: `pages-test.js`

**Interfaces:**
- Consumes: `railContent()`, `drawRail()`, `openRail()` as they exist.
- Produces: `navLink(symbol: string, title: string, href: string): string` in `account.js` returning `<a class="rail-link" href="{href}" aria-current="page"?>` with the icon, where `aria-current="page"` is set when `location.pathname === href`.

- [ ] **Step 1: Write the failing test.** After `signIn`, open `/` and assert `#sidebar a[href="/profile"]`, `/my-problems`, `/discussions`, `/badges`, `/settings` exist, plus `#sidebar a[aria-label=Following]` (href `/following`) and `#sidebar a[aria-label=Followers]` (href `/followers`). Open `/my-problems` and assert that link has `aria-current="page"`.
- [ ] **Step 2: Run it.** Expected: FAIL (they are buttons).
- [ ] **Step 3: Implement** `navLink` and use it for the five items and the two counts (keep the `aria-label` of each count equal to "Following" and "Followers", and keep `<b>` for the number, because `otp-test.js` reads `#sidebar [aria-label=Followers] b`). Sign out stays a button. Style `a.rail-link[aria-current=page]` with the active look already used for `.active`. The mobile drawer (`openRail()`) keeps using `railContent()`, so links work there too.
- [ ] **Step 4: Run** `pages-test.js` and `otp-test.js`. Expected: PASS.
- [ ] **Step 5: Commit** ("Make sidebar entries real links").

---

### Task 3: Page host for form-style views (Settings, Badges, Following, Followers, Edit profile)

**Files:**
- Modify: `public/app.js` (`modal()`), `public/account.js` (`editAccount()` selectors, `findMember`), `public/pages.js`
- Test: `pages-test.js`

**Interfaces:**
- Produces in `app.js`: `let host = null;` and `panelEl(): HTMLElement` returning `host || $("#panel")`. `modal()` renders into `panelEl()`, queries its form with `panelEl().querySelector("form")`, and when `host` is set it does not call `dlg.showModal()` and omits the close button.
- Produces in `pages.js`: `inPage(fn: () => void): void` sets `host = $("#account-body")`, runs `fn()`, then sets `host = null` (the form handlers stay bound to the rendered nodes).
- Views wired: `settings` → `inPage(settings)`, `badges` → `inPage(dashboard)`, `following` → `inPage(followingPanel)`, `followers` → `inPage(followersPanel)`.

- [ ] **Step 1: Write the failing test.** Signed in, open `/settings`: assert `#account-body` contains "Appearance", `dialog` is not open, change the appearance select to Dark, click the primary button, assert `document.documentElement.dataset.theme === "dark"`. Open `/badges`: assert "First Step" or an existing badge name is shown and no open dialog. Open `/following` and `/followers`: assert headings "People you follow" and the followers empty text or list, and that `dialog` is not open.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** the host mechanism. In `editAccount()` replace `$("#panel button.primary")` and `$("#panel .error")` with `panelEl()` scoped queries. Add `.account-page .row > [aria-label=Close]{display:none}` in `style.css`. Add the `profile/edit` handling: the Profile page's "Edit profile" button calls `inPage(editAccount)` into `#account-body` (route `/profile/edit` is NOT created; edit happens on `/profile` and returns to the timeline on save by calling `renderAccountPage()`). Change `findMember({ handle })` to `location.assign("/members/" + encodeURIComponent(handle))`.
- [ ] **Step 4: Run** `pages-test.js` and `otp-test.js`. Expected: PASS.
- [ ] **Step 5: Commit** ("Render settings, badges and lists as pages").

---

### Task 4: Timeline and My problems

**Files:**
- Modify: `public/pages.js`, `public/style.css`
- Test: `pages-test.js`

**Interfaces:**
- Consumes: `card(p: Post, full?: boolean): string`, `d.posts`, `p.owner`, `p.draft`, `p.active`.
- Produces: `timeline(posts: Post[], empty: string, limit = 10): string` returning a single column of `card(p)` items, newest first (`b.time - a.time`), a "Show more" button when `posts.length > limit` that re-renders with `limit + 10`, or `<p class="empty">{empty}</p>`.
- Produces: `views["my-problems"]`: tabs **Published** (`p.owner && !p.draft`), **Drafts** (`p.owner && p.draft`, each card gets an "Edit" button calling `edit(id)`), **Followed** (`p.active.includes("follow")`), the selected tab kept in `?tab=` and defaulting to Published. A "Post a problem" primary button calls `gate(()=>edit())`.

- [ ] **Step 1: Write the failing test.** Signed in, post a problem via the dialog, open `/my-problems`: assert it appears as an `article` in `#account-body`, tab Drafts shows the empty text "No drafts yet." for a member without drafts, and `?tab=drafts` opens the Drafts tab. Assert "Show more" is absent with fewer than 11 problems.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** `timeline` and the `my-problems` view. Clicking a card title goes to `/problems/{id}` (existing `detail()` already navigates on non-home pages).
- [ ] **Step 4: Run** `pages-test.js`. Expected: PASS.
- [ ] **Step 5: Commit** ("Add My problems timeline page").

---

### Task 5: Discussions page

**Files:**
- Modify: `public/pages.js`, `public/style.css`
- Test: `pages-test.js`

**Interfaces:**
- Consumes: `d.posts[].comments[]` with fields `id`, `text`, `parent`, `person`, `mine`; `post(id)`.
- Produces: `threads(): Post[]` returning posts where `!p.draft` and (`p.comments.some(c => c.mine)` or (`p.owner` and `p.comments.length`)), ordered by the newest of the member's comments (or newest comment on own problems) descending.
- Produces: `thread(p: Post): string` = `card(p)` followed by `<div class="thread-replies">` listing, for joined threads, the member's comments (`c.mine`) and, for own problems, the comments by others, each as `{person(c.person, "Anonymous")} {age}` plus text, and for replies a quote line `Replying to “{first 65 chars of parent text}”` or "Removed"; ends with a button "Open full discussion" that navigates to `/problems/{id}`.
- Produces: `views.discussions` using `thread()` with the same Show more behaviour as `timeline`.

- [ ] **Step 1: Write the failing test.** Signed in, post a problem, open it, comment "Pages test comment", open `/discussions`: assert an `article` for the problem and the text "Pages test comment" inside `.thread-replies`, and the button "Open full discussion". With a fresh member and no discussions assert the empty text "Discussions you join and replies on your problems will appear here."
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** `threads`, `thread` and the view. Escape all comment text with `esc()`.
- [ ] **Step 4: Run** `pages-test.js`. Expected: PASS.
- [ ] **Step 5: Commit** ("Add Discussions page with problem and replies").

---

### Task 6: Profile and member pages

**Files:**
- Modify: `public/pages.js`, `public/app.js` (`profile()`), `public/style.css`
- Test: `pages-test.js`

**Interfaces:**
- Consumes: `d.self` (`name`, `handle`, `profession`, `bio`, `followers`), `d.network`, `avatar(x)`, `timeline()`, `networkButtons(x)`, `api({ op: "lookup", handle })`, `api({ op: "contacts", id })`.
- Produces: `views.profile`: header with `avatar`, name, `@handle`, profession, bio, buttons "Edit profile" (opens `inPage(editAccount)`) and the two links `<a href="/following"><b>{d.network?.length ?? "—"}</b> Following</a>` and `<a href="/followers"><b>{d.self.followers?.length ?? "—"}</b> Followers</a>`, then `timeline()` of the member's own published problems (`p.owner && !p.draft && !p.anon`). Own anonymous problems appear only on `/my-problems`.
- Produces: `views.member`: resolves `data-handle` to a member by scanning `d.posts` persons then `api({ op: "lookup", handle })`; if `member.i === d.me` call `location.replace("/profile")`; if unresolved show "Member not found."; else show header (photo, name, @handle, profession, bio, social links as in the existing `profile()` pop-up, badges, `networkButtons(x)` Follow/Unfollow) and `timeline()` of `p.person?.i === member.i && !p.draft`. No counts and no lists.
- Changes `profile(i: string)` in `app.js`: after resolving `x` it calls `location.assign(i === d.me ? "/profile" : "/members/" + encodeURIComponent(x.handle))` instead of opening a modal (this makes every `person()` button navigate).

- [ ] **Step 1: Write the failing test.** Signed in as member A, open `/profile`: assert the name, `@handle`, "Following" and "Followers" links with numbers, and that clicking Followers goes to `/followers`. Click another member's name on a problem card: assert the URL becomes `/members/{handle}` and the page has no text matching `/Followers|Following/` except the Follow/Unfollow button. Open `/members/does_not_exist_1`: assert "Member not found." Open your own handle under `/members/`: assert redirect to `/profile`. Anonymous check: post an anonymous problem as A, assert it is absent on B's view of `/members/{A handle}` and present on A's `/my-problems`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** both views and the `profile()` change. Remove the now-unused modal body from `profile()`; keep `networkButtons` and `membership` (its `back` argument now calls `renderAccountPage()` instead of re-opening the modal).
- [ ] **Step 4: Run** `pages-test.js`, `otp-test.js` (it exercises follow flows). Expected: PASS; if `otp-test.js` expects a profile dialog, update those assertions to the member page.
- [ ] **Step 5: Commit** ("Add profile and member pages").

---

### Task 7: Regression pass, layout and docs

**Files:**
- Modify: `ux-test.js`, `test.js`, `otp-test.js` (only selectors that changed), `public/style.css`, `README.md`
- Test: `npm test`

- [ ] **Step 1: Add to `pages-test.js`** a loop over every private route (`/profile`, `/my-problems`, `/discussions`, `/badges`, `/settings`, `/following`, `/followers`) at the seven widths listed under Global Constraints, signed in, asserting `document.documentElement.scrollWidth <= innerWidth`. Add the Review Focus cases not already covered: signed-out visit then sign in stays on the same URL; `d.self.followers = undefined` (set via `page.evaluate` then `renderAccountPage()`) shows "Follower list unavailable." and the sidebar count "—".
- [ ] **Step 2: Run** `npm test`. Fix failures in the page markup or styles (content column max width about 720px next to the sidebar, cards full width on mobile). Update only the selectors in the older tests that depended on pop-ups for these areas.
- [ ] **Step 3: Update `README.md`** with a short "Account pages" paragraph listing the routes and stating they are noindex and client-rendered.
- [ ] **Step 4: Run `npm test` once more.** Expected: all three older suites and `pages-test.js` pass.
- [ ] **Step 5: Commit** ("Finish account pages: tests, layout and docs").
