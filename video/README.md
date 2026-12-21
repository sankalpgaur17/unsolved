# Unsolved launch film

An 83 second, 1080x1080, 30 fps square film for X and LinkedIn, with an original synthesized, driving electronic score. One continuous browser frame, real site captures, light palette, captions only (it plays muted).

Story: "Problem is the problem." → everything is scattered → `unsolved ?` becomes the logo → one stop place for students, innovators and people with real problems → a quick tour with colour-wipe transitions: post a problem, "I face this too", the discussion, search and categories, a badge → a repository of problems → a member profile with badges → a seeker posts a real problem and solvers connect → a community of hunters, solvers and seekers → a "solved" payoff with a how-it-works strip → the community → "Post it. Solve one. Join the community." → "What's your unsolved?" → `unsolved ?` becomes the logo and a "Join Unsolved" call holds to the end.

## Files

- `index.html`, `scenes-1.js` to `scenes-5.js`: the film. One deterministic function, `seek(t)`, draws any frame, so it can be scrubbed and rendered frame by frame. Open `index.html` in a browser and run `seek(14.2)` in the console to look at a moment.
- `render.js`: steps `seek` through every frame in Chromium and pipes them into ffmpeg.
- `music.py`: numpy synthesizer for the score (no samples, no licensed material).
- `fonts/`: Geist, so the render needs no network.
- `out/unsolved-launch.mp4` and `out/poster.jpg`: the delivered film and its poster (the frame at 14.2 s).

## Rebuild

```bash
python3 video/music.py video/out/music.wav
node video/render.js video/out/unsolved-launch.mp4 --audio video/out/music.wav
```

`node video-test.js` checks every scene at its hold times, the seek rules and the music. Needs Playwright's Chromium, ffmpeg and Python 3 with numpy.
