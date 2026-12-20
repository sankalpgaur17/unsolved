# Option C: Rebuild the front end on a framework

Status: documented, not chosen. Option B (redesign in place) was agreed; see `unsolved-redesign.md`. This is the reference if you later want C.

## What it is
Replace the hand-written `public/` front end with a component framework (Next.js with React, or Vite with React or Svelte). The Supabase data, auth rules and the API logic stay; the UI is rebuilt as components.

## Why consider it
- Reusable components (Button, Card, Modal, Feed) keep the design consistent as the product grows.
- Easier rich motion (Framer Motion), video backgrounds, image optimisation and page transitions.
- Server rendering gives public problem pages real URLs, fast first paint and good SEO. That matters for a public repository of problems that people should find through search.
- Typed code, a bigger hiring pool, a stronger ecosystem.

## Why it is not the first choice
- The current app is about 2,100 lines of plain JS and CSS. A rebuild is a rewrite, not a restyle, for a purely visual goal.
- Auth today uses a cookie or tab session token handled by `auth.js` and the Vercel function in `api/community.js`. Moving to a framework means re-doing session handling and protecting routes.
- The existing browser tests (`ux-test.js`, `test.js`, `otp-test.js`) target the current DOM and would need rewriting.
- Deploy config changes (`vercel.json`, build command, output directory).
- Risk of regressions in sign-in, posting and private introductions while the visual result is the same as Option B.

## Proposed stack
| Concern | Choice |
|---|---|
| Framework | Next.js (App Router) on Vercel |
| Styling | CSS variables for design tokens, plus Tailwind or CSS modules |
| Data and auth | Supabase JS client with `@supabase/ssr`; keep row policies, never a service role key |
| Motion | Framer Motion; a compressed hero video or canvas |
| Icons and fonts | Lucide, `next/font` |
| Tests | Playwright, rewritten against the new routes |

## Proposed structure
```
app/
  layout.tsx            header, footer, theme
  page.tsx              hero, live stats, trending, how it works, feed
  problems/[id]/page.tsx  public problem page (SEO)
  post/page.tsx         post a problem
  me/page.tsx           profile, bookmarks, requests
  api/                  thin route handlers or reuse the existing function
components/             Button, Card, Chip, Modal, Stats, Feed, Logo
lib/supabase.ts         browser and server clients
```

## Migration plan
1. Scaffold Next.js beside the current app on a branch; keep the existing app deployed.
2. Port design tokens, the logo, the About page and the search and filter behaviour from the agreed prototype (`prototype-v3.html`, spec in `unsolved-redesign.md`).
3. Rebuild read-only pages first: home feed with the same search, sort tabs and filters (category, status, tag, posted in, location), problem detail.
4. Port auth (email code sign-in) and protected actions: post, comment, react, bookmark.
5. Port connection requests, notifications and feedback.
6. Rewrite the Playwright tests; reach parity with the current suite.
7. Preview deploy on Vercel, compare, then switch production.

## Rough effort
Large: expect several focused days of work and a full test pass, compared with about one to two days for Option B.

## Risks and mitigations
- Auth regression: port auth before any write features; keep the existing app live until parity.
- Scope creep: freeze features during the migration.
- Data policies: do not change Supabase policies as part of the move.

## When to choose C
Choose it if you plan to add many more pages, need strong SEO on individual problems, want a team to contribute components, or expect heavy interactive features. Otherwise Option B gives most of the visual gain at a fraction of the risk.
