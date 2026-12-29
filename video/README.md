# onsolved launch film

A 110 second, 1080x1080, 30 fps square film for X and LinkedIn. One continuous browser frame, real site captures in both themes, captions only (it plays muted too).

Story: "Problem is the problem." → everything is scattered → `onsolved ?` becomes the logo → one stop place for students, innovators and people with real problems → a quick tour: the post box, "I face this", the discussion inside the post, search and categories, a badge → a repository of problems: the feed, a passing tap on dark mode and a discussion opening in its post → one search for people and problems → the member it finds, with badges → a seeker posts a real problem and solvers connect → how it works, ending in "solved" → the community → Just Shipped, with onsolved as the product → "Post it. Find one. Join the community." → "What's your unsolved?" → the logo, the "u" rolling into an "o", "Post your unsolved onsolved. Find a solved onsolved." and a "Join onsolved" call.

## Files

- `index.html`, `scenes-1.js` to `scenes-6.js`: the film. One deterministic function, `seek(t)`, draws any frame, so it can be scrubbed and rendered frame by frame. Open `index.html` in a browser and run `seek(14.2)` in the console to look at a moment.
- `timeline.js`: the clock shared by picture and sound. It pins every cut to a beat of the 170 bpm song and holds the room made for scenes added later.
- `capture.js`: takes the site captures in `shots/`; name captures to refresh only those (`node video/capture.js home-full`); the `feed-*` captures are always taken and print the positions used by `FEED` in `scenes-3.js`.
- `render.js`: steps `seek` through every frame in Chromium and pipes them into ffmpeg.
- `music.py`: synthesizes the touch, toggle and scene-change sounds, and lays them over an instrumental passed with `--song`.
- `carousel.html`, `carousel.js`: the launch carousel, rendered to `out/carousel/` as eight PNGs and one PDF.
- `fonts/`: Geist, so the render needs no network.
- `out/unsolved-launch.mp4`: the first cut, from when the site was called unsolved (83 seconds, original synthesized score). The 110 second cut uses a commercial song, so neither the song nor that film is kept in this public repository.

## Rebuild

```bash
python3 video/music.py video/out/sound.wav --song path/to/instrumental.wav
node video/render.js video/out/onsolved-launch-song.mp4 --audio video/out/sound.wav
```

The instrumental must be a 44.1 kHz stereo 16-bit WAV. Without `--song` you get the touch sounds alone.

`node video-test.js` checks every scene at its hold times, the seek rules, the beats and the sound. Needs Playwright's Chromium, ffmpeg and Python 3 with numpy.
