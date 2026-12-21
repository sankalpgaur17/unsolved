# Badges redesign: design

## Intent
Make badges feel premium and rewarding while keeping the Badges page minimal and consistent with the existing light/dark UI. Notify members with an animation when they earn a badge.

## Goals
- `/badges` page: heading, one "Next up" line with a thin progress bar, then one quiet row per track (Post, Talk, Echo, Special). Earned badges first. Tapping a badge opens a small detail sheet (what it is, how to earn it, date if known).
- Badge artwork: metallic hexagon with laurel, big threshold numeral, unit ribbon and small icon (see `docs/design/badges-mock-v2.html`). Locked badges are the same shape in dark grey with a progress count.
- Same artwork on other members' profile pages (small).
- Award celebration: centred card, badge scales in with a light sweep and a few sparks, "New badge: {name}", buttons "View badges" and "Close". Honors `prefers-reduced-motion` (no motion, card still shows).

## Non-goals
- No database or SQL change; no new badge rules (Connect track and Founding Member, Solution Found are a later step).
- No stats strip, filter chips or rulebook table on the page.

## Anti-goals
- Replaying old badges as celebrations for existing members. Crowded page.

## Constraints
- Badges are derived from `d.milestones` (`name`, `category`, `threshold`) and `d.self.badges` (names). Tier = order of threshold within its category: bronze, silver, gold, platinum; category `special` is violet. Unit and icon come from category (contributor: PROBLEMS, footprints/search/compass/map by tier; community: COMMENTS, message icons; other: FACED IT; special: SPECIAL, star). Unknown categories fall back to a neutral track.
- Demo mode has no milestones: use the existing fallback list (First Step threshold 1).
- Celebration detection: `localStorage["unsolved-badges:" + d.me]` holds seen badge names. If absent, store current badges silently. If present, any badge not in it triggers a celebration (queued one at a time), then is stored.
- Plain scripts, no bundler. New code in `public/badges.js` (loaded after `pages.js`), styles in `public/style.css`, cache-bust to `?v=16`. Page uses the existing `/badges` route and `views.badges`.
- `npm test` keeps passing; width checks at 320 to 1440 stay free of horizontal scroll.

## Approaches
1. Derive badges from existing milestone data, per-browser memory for celebrations (chosen): no backend change, new DB badges appear automatically.
2. Hard-coded catalog of names: simpler art mapping but breaks when badge names change in Supabase.
3. Server-side "seen" flag: exact across devices but needs a SQL change; rejected for scope.

## Left to the builder
Exact SVG geometry (reuse the mockup), sheet and card markup, and queueing code.
