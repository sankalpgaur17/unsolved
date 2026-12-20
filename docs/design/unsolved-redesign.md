# Unsolved redesign: design and plan

Status: design agreed in prototype, not yet applied to the live site.
Prototype: `docs/design/prototype-v3.html` (published as "Unsolved simple prototype").
Earlier explorations kept for reference: `prototype.html` (flat light), `prototype-v2.html` (dark cinematic).

## 1. Purpose
Unsolved is a public repository of problems for students, innovators and builders. People with real problems post them. A secondary goal is to let people who might have a solution connect privately with the author.

The redesign should make the site look professional and be easy to use on first visit. A visitor should understand the site in a few seconds, find problems quickly, and know how to post one.

## 2. Decisions so far
| Topic | Decision |
|---|---|
| Direction | Simple and user friendly. The dark cinematic version (v2) was "too much" and was dropped. |
| Colour | Clean white and slate with one deep blue accent (`#1f4e79`). Amber only in the logo dot. No gradients, glows or heavy shadows. |
| Themes | Light and dark, following the system setting, with a manual toggle. |
| Type | Geist (400, 500, 600). Body 17px, 44px minimum tap targets, strong contrast, visible focus. |
| Logo | An open ring with a gap and an amber dot: "unsolved" and "the missing piece". SVG, used in header and footer. |
| Cards | Squarish cards in a responsive grid (3 columns on desktop, 2 on tablet, 1 on phone). |
| Motion | Calm and optional: floating hero card stack, staggered card entrance, hover lift, scroll reveal. All off for reduced-motion users. |
| Pages | Home and About. |
| Approach | Option B: redesign the front end in place. Option C (framework rebuild) is documented but not chosen. |

## 3. Pages and content

### Home
1. **Header**: logo, links (Problems, How it works, About), theme toggle, Sign in, **Post a problem**.
2. **Hero**: "Share a problem. Find people who can help." Search bar and Search button. Popular topic links (Healthcare, Education, Environment, Technology). Three facts (problems, solved, members). A stack of the three most trending problems that rotates every 4.5 seconds, pauses on hover or focus, and can be picked with dots.
3. **How it works**: Post your problem, Get ideas, Connect privately.
4. **Browse problems**: the search and filter area below, then the card grid with "Show more problems".
5. **Footer**.

### About (`#about`)
Headline "Good problems should not stay stuck." Three belief cards (problems belong in the open, contact stays private, everyone can help). Who it is for (students, innovators, builders, anyone with a problem). Questions people ask (who can see a post, anonymous posting, how introductions work, safety and reports, feedback). Closing call to action.

All claims on the About page come from behaviour already in the app (anonymous authors, contact shared only after both accept, reports reviewed by moderators, private feedback). Placeholder note on the page: add real contact email and a line about who runs Unsolved.

## 4. Search and filters (taken from `public/app.js`)

**Search**
- Matches title, category, description and tags, case insensitive.
- A leading `#` is ignored, so `#iot` searches the tag.
- Autocomplete suggestions: all categories plus all tags.
- The hero search and the browse search stay in sync.

**Sort tabs**: Trending, Latest, Most faced, Most discussed, Saved.
- Trending in the app = score + comments x 2 + urgent + interest. The prototype uses "faced" plus comments x 2 because it has no urgent or interest data. Use the app's real formula when applying.

**Topics row**: All topics plus the 24 categories (Technology, Healthcare, Education, Environment, Transportation, Finance, Everyday Life, Accessibility, Food & Agriculture, Housing, Business, Mental Health, Energy, Manufacturing, Public Services, Social Impact, Arts, Fitness, Animals, Logistics, Research, Security, Retail, Other). Six shown, with More / Fewer.

**Filters dialog**: Category, Status (Looking for solutions, Closed), Tag, Posted in the last (24 hours, 7 days, 30 days), Location (text contains).

**Active filters**: shown as removable chips with a Clear all link and a result count. **Surprise me** matches the app's random problem.

Not carried over: the "Without solution requests" filter. The app shows it only in demo mode.

## 5. Card
Top: category (click to filter) and status badge. Then title, three-line summary, tags (click to filter), counts ("face this", comments), author, age, location. Bottom row: **I can help** (disabled when Closed) and a save button. The bottom row lines up across cards in a row.

## 6. What changes in the code base (Option B)
Keep the API (`api/community.js`, `community.js`), auth (`auth.js`) and Supabase policies unchanged.

| File | Change |
|---|---|
| `public/index.html` | New header, hero, How it works, Browse section and an About view (`#about`) |
| `public/style.css` | Replace with the new token-based styles (colours, spacing, button and card system, motion, light and dark) |
| `public/app.js` | Keep data loading, auth, filters and card actions. Update the markup it renders for the new card, toolbar, tabs, filter chips and hero stack. Feed the hero stack, counts and trending from real data. |
| `public/` | Add `logo.svg`, a favicon set and a share image |
| `ux-test.js`, `test.js` | Update selectors for the new markup. Keep the same behaviours covered: search, filters, feedback retry, mobile layout. |

Dependencies: none new. Fonts move from DM Sans and Lora to Geist (via Fontsource, as now).

### Plan
1. Add logo files and design tokens.
2. Rebuild header, hero, How it works and footer.
3. Restyle the toolbar, tabs, chips and filter dialog; keep the existing filter logic.
4. Restyle problem cards as the squarish grid; keep save, "I can help" and tag actions.
5. Add the About view and hash routing.
6. Add motion and reduced-motion handling.
7. Update tests, run `npm test`, check mobile.
8. Preview deploy on Vercel, review, then release.

### Acceptance checks
- Every existing action still works (sign in, post, comment, react, save, request, feedback).
- All filters in section 4 behave as in the live app.
- Contrast passes WCAG AA; all controls are reachable by keyboard.
- No horizontal scroll at 390px width.
- Reduced motion turns off all animation.

## 7. Open items
- **Real images or video**: none yet. The hero uses the card stack, not footage. Options: supply files, allow a stock site in the session network settings, or keep it generated.
- **About copy**: needs real contact email and a line about who runs Unsolved.
- **Live numbers**: the prototype's counts are samples. Wire them to the database.
- **Trending formula**: use the app's own.
- **Dark mode**: kept for the whole site (the dark-only landing was dropped with v2).

## 8. Option C (not chosen)
See `option-c-framework-migration.md`. It remains the route if the site later needs per-problem public pages with search-engine visibility, many more pages, or a larger team of contributors.
