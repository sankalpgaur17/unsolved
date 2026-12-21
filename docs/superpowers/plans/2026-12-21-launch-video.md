# Launch Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A 42 second, 1080x1080, 30 fps launch film (MP4 with original music) that tells the Unsolved story with premium transitions.

**Architecture:** `video/index.html` is a self-contained animation driven by one deterministic function `window.seek(t)` (seconds). Each scene is a function of local time that sets styles on its elements; scenes overlap during transitions. `video/render.js` steps `seek` frame by frame in Chromium (Playwright), pipes JPEG frames into ffmpeg; `video/music.py` synthesizes the score with numpy into a WAV that ffmpeg muxes.

**Tech Stack:** HTML/CSS/SVG/vanilla JS, Playwright Chromium, ffmpeg, Python 3 + numpy, Geist font files copied from `node_modules/@fontsource/geist`.

**Spec:** `docs/superpowers/specs/2026-12-21-launch-video-design.md`

## Global Constraints

- Stage is exactly 1080x1080 px, `window.DURATION = 42`, 30 fps.
- Palette: ink `#14181f`, dark bg `#0b0f14`, accent `#1f4e79` (light variant `#8db6e3` on dark), amber `#c8741a`, soft `#f5f6f8`, edge `#dfe3e8`. Font Geist 400/500/600/700 loaded from `video/fonts/` (no network). Squarish cards, radius 14px.
- Exact on-screen copy (from the spec): "Problem is the problem."; "Finding a problem worth solving is getting difficult."; "Everything is scattered."; "unsolved"; "One stop place."; audience lines "For students: projects and hackathons", "For innovators: what to build", "For people with real problems: curious minds to solve them"; "A community that solves problems."; "unsolved.live".
- Sample content only: the pharmacy demo problem, fictional first names (Maya, Arjun, Lena, Sam). No real emails or member data.
- `seek(t)` must be pure and idempotent: any order of calls gives the same frame. No timers, no CSS transitions or animations, no randomness (use a seeded function).
- Text readable: every text block visible at rest for at least 1.2 s; text at least 34 px on the 1080 stage.
- Each text block is visible at full opacity at its "hold" time so frame-based tests can read it.

## Review Focus

1. `seek` at times beyond 42 or below 0 clamps instead of throwing; the last frame is a clean end card.
2. Seeking backwards (t=30 then t=3) shows scene 1 correctly (no leftovers from later scenes).
3. No frame has text clipped by the stage edge or overlapping other text at hold times.
4. The audio length equals the video length (42 s) and the MP4 has both streams.
5. Rendering offline works (no network fetches for fonts or assets).

---

### Task 1: Engine, fonts and render pipeline

**Files:**
- Create: `video/index.html`, `video/fonts/` (Geist 400, 500, 600, 700 `.woff2` copied from `node_modules/@fontsource/geist/files/`), `video/render.js`, `video-test.js`
- Test: `video-test.js`

**Interfaces:**
- Produces in `index.html`: `window.DURATION = 42`; `window.seek(t: number): void` (clamps `t` to `[0, DURATION]`, calls every registered scene's `draw(local)` where `local = t - scene.start`, or hides it when `t` is outside `[scene.start, scene.end]`); `scenes: {id, start, end, el, draw(t)}[]` registry via `scene(id, start, end, drawFn)`; helpers `clamp(x,a=0,b=1)`, `lerp(a,b,x)`, `ease.out(x)` (cubic out), `ease.inOut(x)`, `ease.spring(x)` (slight overshoot), `step(t, a, b)` returning eased 0..1 progress between times, `rand(seed)` seeded PRNG, `$ = (sel) => document.querySelector(sel)`.
- Produces `render.js`: `node video/render.js [out.mp4] [--fps 30] [--audio file.wav] [--range a,b]` renders frames (page 1080x1080, `deviceScaleFactor 1`) into ffmpeg (`image2pipe`, libx264 crf 18, yuv420p, faststart) and muxes the audio if given.

- [ ] **Step 1: Write the failing test** `video-test.js`: launches Chromium (`executablePath: "/usr/bin/chromium"`, `--no-sandbox`, `file://` URL of `video/index.html`), asserts `DURATION === 42`; stage `#stage` is 1080x1080; `seek(-5)` and `seek(500)` do not throw; document fonts include "Geist" (`document.fonts.check('600 40px Geist')`); no network requests (collect `request` events, all URLs start with `file:`); `seek(10)` then `seek(3)` then `seek(3)` produce identical `#stage` innerHTML hashes.
- [ ] **Step 2: Run it.** Expected: FAIL (file missing).
- [ ] **Step 3: Implement** `index.html` (stage, `@font-face` from `fonts/`, helpers, `seek`, empty scenes), copy fonts, write `render.js`.
- [ ] **Step 4: Run `node video-test.js`.** Expected: PASS.
- [ ] **Step 5: Commit** ("Add launch video engine and render pipeline").

### Task 2: Scenes 1-2, the problem

**Files:**
- Modify: `video/index.html`, `video-test.js`

**Interfaces:**
- Consumes: Task 1 helpers and `scene()`.
- Produces: scene `problem` (0-4 s): dark bg; "Problem is the problem." types out letter by letter 0.3-1.8 s, holds, then the second "problem" is replaced by a large "?" that scales in with a spring (3.0-3.6 s); the text stays readable (hold 1.8-3.0).
- Produces: scene `scatter` (4-10 s): the headline "Finding a problem worth solving is getting difficult." fades up in two lines (hold from 5.0 s); 9 fragment cards (forum post, doc, chat bubble, tweet, email-like card (generic, no address), spreadsheet row, PDF, thread, note), each a small labeled card with two grey bars, drift apart on seeded vectors with slow rotation; "Everything is scattered." appears at 7.5 s (hold until 10). Fragments blur and fade out 9.3-10 s.

- [ ] **Step 1: Write the failing tests.** `seek(1.0)`: stage text contains a partial prefix of the headline but not the full word "problem." twice; `seek(2.5)`: contains exactly "Problem is the problem."; `seek(3.8)`: contains a "?" element with `opacity > 0.95` and text "Problem is the"; `seek(6.5)`: contains "Finding a problem worth solving is getting difficult."; `seek(8.8)`: contains "Everything is scattered." and at least 8 visible fragment cards; `seek(9.9)`: fragments opacity < 0.3.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** both scenes with typewriter, spring "?" and seeded drift.
- [ ] **Step 4: Run `node video-test.js`.** Expected: PASS. Render a contact sheet (frames at 0.5, 2.5, 3.8, 5.5, 8.5, 9.8 s) with `render.js --range` or Playwright screenshots into the scratchpad and look at it once; fix clipping.
- [ ] **Step 5: Commit** ("Add the problem and scatter scenes").

### Task 3: Scene 3, the logo morph

**Files:**
- Modify: `video/index.html`, `video-test.js`

**Interfaces:**
- Produces: scene `logo` (10-15 s). A "?" (SVG: hook arc plus stem and dot, stroke `#8db6e3`, round caps) with the word "unsolved" (Geist 600) beside it at 10.0 s. The "?" is the same one that ended scene 1 (same position, size and colour at the cut so the cut is invisible). Morph 11.0-12.6 s: hook arc grows into the logo's ring (path `M20 5a15 15 0 1 0 14.2 10` in a 40-unit viewBox scaled to about 320 px) by animating stroke dash and radius; the stem retracts into the ring; the dot travels to the logo dot position `(31.5, 8.5)` and turns amber with a small spring; ring stroke colour animates to the logo colour. 12.6-13.6 s: "unsolved" wordmark settles beside the mark (like the site header) and the background crossfades from dark to `#f5f6f8`. Hold until 15 s with a subtle scale-in. A circular iris (clip-path circle centred on the dot) starts expanding at 14.4 s to reveal the next scene's light surface.

- [ ] **Step 1: Write the failing tests.** `seek(10.3)`: element `#q-mark` visible, `#ring` dash progress small, text "unsolved" present; `seek(11.8)`: `#ring` stroke-dashoffset between its start and end values (mid-morph) and dot `fill` is between the starting and amber colours (numeric check of its computed rgb); `seek(13.9)`: ring complete (offset ~0), dot centre within 2 px of the expected logo dot position (convert viewBox coords), dot fill equals `rgb(200, 116, 26)`, wordmark visible and not overlapping the mark (bounding boxes disjoint).
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** the morph using stroke-dasharray/dashoffset on the ring path, transform on the stem and dot, and interpolated colours (`lerpColor`).
- [ ] **Step 4: Run `node video-test.js`.** Expected: PASS. Contact sheet at 10.2, 11.2, 11.9, 12.5, 13.3, 14.6 s; adjust until the morph reads as one continuous gesture.
- [ ] **Step 5: Commit** ("Add the logo morph scene").

### Task 4: Scenes 4-5, the site and five features

**Files:**
- Modify: `video/index.html`, `video-test.js`

**Interfaces:**
- Produces: scene `site` (15-20 s): the iris reveal finishes (15.0-15.8 s) on a light surface with a browser-like window frame (rounded, shadow, tiny top bar) showing the Unsolved header (logo + "Problems / How it works / About" + blue "Post a problem") and the hero card stack, sliding up with a spring. "One stop place." headline at 15.6 s (hold from 16.2). Three audience chips fly in one after another at 17.0, 17.8, 18.6 s with the exact lines from Global Constraints (hold until 20).
- Produces: scene `features` (20-36 s) with one persistent problem card (the pharmacy problem: "Finding a nearby pharmacy that has your medicine in stock") that moves and morphs between five beats using shared-element transitions, each with a caption pill at the bottom: (a) 20.0-23.2 "Post a problem": the form types the title, toggles "Post anonymously", the card appears; (b) 23.2-26.4 "Say you face it too": the hand button presses, the counter ticks 3 to 248 with eased counting and a ripple; (c) 26.4-29.6 "Start the discussion": the card shrinks to the top, three reply bubbles (Maya, Arjun, Lena) pop in with stagger; (d) 29.6-32.8 "Search and find ideas": the card shrinks into a grid of 6 category cards (Healthcare, Education, Environment, Technology, Transport, Community) with a search field typing "healthcare" and a filter chip activating; (e) 32.8-36.0 "Earn badges": the grid wipes away with a circular mask and a metallic hexagon badge (First Step, bronze, numeral 1, ribbon PROBLEMS, art ported from `public/badges.js`'s `badgeSvg`) springs in with light sweep and ten sparks.
- Between beats use masked wipes or card morphs (never a plain crossfade): each beat's caption pill slides under a rounded mask.

- [ ] **Step 1: Write the failing tests.** Seek to the hold time of each text and assert it is visible (opacity > 0.95) and inside the stage: `seek(16.5)` "One stop place."; `seek(19.5)` all three audience lines present and not overlapping (disjoint bounding boxes); `seek(22.5)` caption "Post a problem" and the title text fully typed; `seek(25.8)` counter text is "248"; `seek(28.8)` replies from "Maya", "Arjun", "Lena" visible; `seek(31.8)` six category names visible and search field text "healthcare"; `seek(35.5)` badge element present with text "1" and "PROBLEMS". Also `seek(24.5)` counter value strictly between 3 and 248 (mid-count).
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** the scenes, reusing the site's CSS tokens in a small embedded stylesheet; port `badgeSvg`/`badgeLaurel` geometry from `public/badges.js` (no import: copy the needed functions).
- [ ] **Step 4: Run `node video-test.js`.** Expected: PASS. Contact sheet at 15.5, 17.5, 19.5, 21.5, 24.8, 27.5, 31, 34.5 s; fix clipping and spacing.
- [ ] **Step 5: Commit** ("Add the site and feature scenes").

### Task 5: Scene 6, the community close

**Files:**
- Modify: `video/index.html`, `video-test.js`

**Interfaces:**
- Produces: scene `close` (36-42 s): the badge collapses into the logo mark; 7 avatar circles (initials Maya, Arjun, Lena, Sam, Noor, Ravi, Ana, flat colour discs) fly in from the edges along curved paths and orbit one central problem card; thin lines connect them (draw-on). "A community that solves problems." at 38.6 s (hold from 39.2). From 40.2 s everything scales down into the centre, the logo mark and wordmark appear with "unsolved.live" below (final end card holds 41-42 s, fully static at t=42).

- [ ] **Step 1: Write the failing tests.** `seek(38)`: at least 6 avatar circles visible inside the stage; `seek(39.6)`: "A community that solves problems." visible; `seek(41.8)`: "unsolved.live" and the logo visible, and no avatar circle visible; `seek(42)` equals `seek(41.99)` visually (same innerHTML hash of visible text).
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** the scene.
- [ ] **Step 4: Run `node video-test.js`.** Expected: PASS. Contact sheet 36.5, 37.8, 39.2, 40.6, 41.9 s.
- [ ] **Step 5: Commit** ("Add the community close scene").

### Task 6: Music, render and delivery

**Files:**
- Create: `video/music.py`, `video/README.md`
- Modify: `video-test.js`, `README.md` (one line pointing to `video/`)

**Interfaces:**
- Produces: `python3 video/music.py out.wav` writing a 44.1 kHz stereo 16-bit WAV of exactly 42.000 s: sparse sustained pad (soft sine layers, slow filter-like amplitude LFO) with a quiet heartbeat-like pulse 0-10 s; a riser (filtered noise and rising sine) 9.5-12.6 s ending in a soft impact at 12.6 s; a warm major chord progression with a gentle arpeggio 12.6-36 s; small plucked accents at each feature cut (20.0, 23.2, 26.4, 29.6, 32.8); a resolved final chord 36-41 s, fade out 40.5-42. Peak level below -3 dBFS, no clipping, equal L/R energy within 1.5 dB.
- Produces: final `video/out/unsolved-launch.mp4` (AAC 192k) via `node video/render.js video/out/unsolved-launch.mp4 --audio video/out/music.wav`; `video/out/` is git-ignored except the final MP4 and a 1080x1080 poster `video/out/poster.jpg` (frame at 14.2 s).

- [ ] **Step 1: Write the failing test** (add to `video-test.js`): run `python3 video/music.py` into a temp WAV; assert duration 42.0 s ±0.01 (parse the header), peak below 0.71 of full scale, and left/right RMS within 1.5 dB.
- [ ] **Step 2: Run it.** Expected: FAIL (script missing).
- [ ] **Step 3: Implement** `music.py` with numpy (`wave` module for output), then render the video with the audio.
- [ ] **Step 4: Verify the MP4** with `ffprobe`: 1080x1080, 30 fps, duration 42 s ±0.1, one h264 and one aac stream, file under 25 MB. Extract 8 evenly spaced frames and look at them once.
- [ ] **Step 5: Commit** ("Add launch music and the rendered video").


> **Amendment (user, 2026-12-21):** the video ends with "unsolved ?" turning into the logo again (same morph as scene 3), holding on logo, wordmark and "unsolved.live" as the final frame. The "?" curve is the logo's blue ring and its dot is the logo's amber dot. The whole video uses the light palette.
