# Launch video: design

## Intent
A ~42 second square (1080x1080, 30 fps) animated launch film for X and LinkedIn that explains Unsolved: the problem (problems are hard to find and scattered), who it helps, and the website as the one-stop solution. Looks like a clean, professional SaaS launch with premium transitions. Music only, no voiceover (captions carry the story; viewers watch muted).

## Story (on-screen text, in order)
1. 0-4s "Problem is the problem." The last word becomes a "?".
2. 4-10s "Finding a problem worth solving is getting difficult." Scraps of posts, docs, chats and tweets drift apart. "Everything is scattered."
3. 10-15s "unsolved ?": the "?" morphs into the Unsolved logo (open ring, amber dot).
4. 15-20s "One stop place." The site appears. Three lines: students (projects, hackathons), innovators (what to build), people with real problems (curious minds to solve them).
5. 20-36s Five features, ~3 s each: post a problem (with anonymous option), "I face this too" counter, discussion replies, search and category filters, badge unlock.
6. 36-42s Faces connect around one problem: "A community that solves problems." Then the logo and the word "unsolved" only (no URL).

## Goals
- Premium, deliberate transitions: type-to-glyph morph, scatter-to-logo convergence, a circular iris from the logo revealing the site, shared-element "magic move" of the problem card between feature scenes, masked wipes, counters and springs with easing, a closing collapse back to the logo.
- Matches the site: deep blue accent #1f4e79, amber #c8741a, Geist, squarish cards, light surface for product shots and a dark opening.
- Deterministic: one `seek(t)` function renders any frame, so the MP4 is rendered frame by frame (no recording jitter).
- Original music (synthesized): sparse tension, swell at the logo reveal, warm steady close, cues aligned to scene cuts. Delivered MP4 with AAC audio.

## Non-goals
- Voiceover (deferred), wide 16:9 export (can be added later), changes to the website itself.

## Anti-goals
- Generic promo look (neon glows, purple gradients), cluttered frames, text that cannot be read in 2-3 seconds, any real member data or real emails on screen.

## Constraints
- Plain HTML/CSS/SVG/JS in `video/`, no external network at render time (fonts copied locally). Renders with the preinstalled Chromium (Playwright) and ffmpeg. Music is generated with numpy into a WAV.
- Sample content only (the demo problems, fictional first names).

## Approaches
1. Own tiny deterministic timeline in the browser + frame-by-frame render (chosen): exact control, reproducible, no extra dependencies.
2. Screen-record a real-time animation: frames can stutter.
3. A video library (Remotion/After Effects): heavier install, blocked network for assets.

## Left to the builder
Exact easing curves, glyph morph geometry, layout, and the musical notes (keep it clean and unobtrusive).
