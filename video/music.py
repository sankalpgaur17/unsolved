#!/usr/bin/env python3
"""The launch film's sound. Usage: python3 video/music.py out.wav [--song instrumental.wav]

Two layers on one clock (timeline.js):
  - the touch, typing, toggle and scene-change sounds, synthesized here and always rendered at the same level;
  - with --song, an instrumental bed. The song itself is commercial music and is NOT part of this repository.
    Its grid is 170 bpm with bar 0 at SONG0. The film uses two unbroken stretches of it, joined on a bar line:
      bars  6-24  the verse, then the first drop exactly as the site appears (film 15)
      bars 40-60  the breakdown on the press that turns the page dark (film 44.4), the last drop as the solvers
                  connect (film 63.8), ending exactly as the closing logo lands (film 90.9)
Without --song only the first layer is written. 44.1 kHz stereo 16-bit.
"""
import json
import pathlib
import sys
import wave

import numpy as np

SR = 44100
TL = json.loads((pathlib.Path(__file__).parent / "timeline.js").read_text().split("window.TIMELINE =", 1)[1].strip().rstrip(";"))
BEAT = 60 / TL["bpm"]
PINS = [(f, b * BEAT) for f, b in TL["beats"]]
PINS.append((TL["duration"], PINS[-1][1] + TL["tail"]))
DUR = PINS[-1][1]
N = int(round(SR * DUR))
rng = np.random.default_rng(7)  # fixed seed: the render is reproducible

def film(story):
    """Film time of a story time (the clock the older scenes are written in)."""
    return story + sum(length for at, length in TL["inserts"] if story >= at)

def real(film_time):
    return float(np.interp(film_time, *zip(*PINS)))

class Bus:
    def __init__(self):
        self.L = np.zeros(N)
        self.R = np.zeros(N)

    def add(self, sig, start, pan=0.0, gain=1.0):
        """`start` is story time, or film time once `clock` is switched to it."""
        i = int(round(real(clock(start)) * SR))
        if i >= N or i < 0:
            return
        sig = sig[: N - i]
        th = (pan + 1) * np.pi / 4
        self.L[i : i + len(sig)] += sig * np.cos(th) * gain
        self.R[i : i + len(sig)] += sig * np.sin(th) * gain

fx, extra = Bus(), Bus()
clock = film

def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)

def tt(n):
    return np.arange(n) / SR

def hp(x):  # crude highpass: first difference
    return np.diff(x, prepend=0.0)

def swell(t0, dur, gain=1.0):
    """A rising breath of noise and tone that ends `dur` real seconds after `t0`."""
    n = int(dur * SR)
    t = tt(n)
    u = t / dur
    nz = np.convolve(rng.standard_normal(n), np.ones(6) / 6, mode="same")
    extra.add(nz * u**2.2, t0, gain=0.3 * gain)
    ph = 2 * np.pi * np.cumsum(160 * 2 ** (u * 3.0)) / SR
    extra.add(np.sin(ph) * u**2, t0, gain=0.16 * gain)

def boom(t0, gain=1.0):
    n = int(2.4 * SR)
    t = tt(n)
    s = np.sin(2 * np.pi * (58 - 18 * np.minimum(t, 0.6)) * t) * np.exp(-t * 2.2)
    s += np.convolve(rng.standard_normal(n), np.ones(30) / 30, mode="same") * np.exp(-t * 6) * 0.6
    extra.add(np.tanh(1.6 * s), t0, gain=0.5 * gain)

def chime(t0, gain=1.0):
    for m, dt in ((81, 0.0), (86, 0.1), (90, 0.2), (93, 0.3)):
        n = int(2.4 * SR)
        t = tt(n)
        s = (np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(2 * np.pi * hz(m) * 2.01 * t)) * np.exp(-t * 2.4)
        extra.add(s * np.minimum(1, t * 800), t0 + dt, pan=-0.3 if dt in (0.1, 0.3) else 0.3, gain=0.1 * gain)

# --- UI sound design: small, dry, short. Cue times are film time like everything else.
def tick(t0, gain=1.0, f=2400):
    n = int(0.03 * SR)
    t = tt(n)
    s = (rng.standard_normal(n) * 0.6 + np.sin(2 * np.pi * f * t)) * np.exp(-t * 180)
    fx.add(hp(s), t0, gain=0.11 * gain)

def pop(t0, f=520, gain=1.0, pan=0.0):
    n = int(0.16 * SR)
    t = tt(n)
    s = np.sin(2 * np.pi * (f * (1 + 1.2 * np.exp(-t * 40))) * t) * np.exp(-t * 26)
    fx.add(s, t0, pan=pan, gain=0.3 * gain)

def click(t0, gain=1.0):
    pop(t0, 900, 0.8 * gain)
    tick(t0, 1.4 * gain, 3400)

def whoosh(t0, dur=0.7, gain=1.0):
    n = int(dur * SR)
    t = tt(n)
    nz = rng.standard_normal(n)
    # a moving average whose window shrinks over time sweeps the band upward
    c = np.cumsum(nz)
    out = np.zeros(n)
    for k, w in enumerate((400, 120, 40, 12)):
        seg = slice(int(k * n / 4), int((k + 1) * n / 4))
        out[seg] = ((c - np.roll(c, w)) / w)[seg]
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    fx.add(out * env * 2.2, t0, gain=0.2 * gain)

def sparkle(t0, gain=1.0):
    for k, m in enumerate((93, 98, 102, 105, 110)):
        n = int(0.7 * SR)
        t = tt(n)
        s = np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * 7)
        fx.add(s * np.minimum(1, t * 900), t0 + 0.05 * k, pan=-0.4 + 0.2 * k, gain=0.05 * gain)

# typing the first problem, toggle, press, card pop
for i in range(18):
    tick(20.5 + 0.08 * i + (0.02 if i % 3 == 0 else 0), 0.8 + 0.3 * (i % 2))
click(22.1)
click(22.7, 1.2)
pop(22.95, 440, 1.0)
click(23.9)
sparkle(24.15, 0.7)
# "I face this too": the counter ticks up
for i in range(18):
    tick(24.0 + 0.1 * i, 0.5 + 0.02 * i, 3000 + 40 * i)
for tc, f, pn in ((27.0, 560, -0.3), (27.5, 620, 0.0), (28.0, 700, 0.3)):
    pop(tc, f, 0.8, pn)
for i in range(12):
    tick(29.8 + 0.1 * i, 0.9, 2100)
click(31.3)
sparkle(33.2)
# every scene change is a soft push
for tw in (36.4, 42.0, 48.2, 55.0, 58.8):
    whoosh(tw - 0.15, 0.75, 1.0)
whoosh(14.3, 0.8, 0.8)
whoosh(62.1 - 0.1, 0.6, 0.7)
# profile, connect, payoff
for k in range(4):
    pop(43.5 + 0.28 * k, 640 + 80 * k, 0.7, -0.3 + 0.2 * k)
click(45.7)
pop(49.4, 360, 1.0)
for tc, f, pn in ((50.4, 560, -0.3), (51.1, 620, 0.0), (51.8, 700, 0.3)):
    pop(tc, f, 0.8, pn)
pop(53.1, 780, 1.1)
for k in range(4):
    pop(55.5 + 0.6 * k, 520 + 90 * k, 0.8)

# --- the newer scenes, with the same sounds. From here on cue times are film time.
clock = lambda t: t
def whoosh_at(t, gain=1.0):
    whoosh(t - 0.15, 0.75, gain)
whoosh_at(50.4)  # theme -> search
whoosh_at(57.6)  # search -> profile
whoosh_at(77.7)  # community -> just shipped
# the theme button: the same click as the anonymous toggle, with a low note for dark and a high one for light
click(44.4)
pop(44.46, 300, 0.9)
click(48.0)
pop(48.06, 760, 0.8)
# search: six letters, the results, three letters, the results, the press on the member
for i in range(6):
    tick(51.3 + 0.8 * (i + 1) / 6, 0.9 + 0.2 * (i % 2))
for k in range(3):
    pop(52.35 + 0.18 * k, 560 + 70 * k, 0.6, -0.2 + 0.2 * k)
for i in range(3):
    tick(54.7 + 0.35 * (i + 1) / 3, 0.9 + 0.2 * (i % 2))
for k in range(3):
    pop(55.25 + 0.18 * k, 560 + 70 * k, 0.6, -0.2 + 0.2 * k)
click(56.8, 1.1)
# just shipped: the listing locks into place
click(80.45)
pop(80.55, 440, 1.0)
sparkle(81.1, 0.9)

# --- a few accents of our own around the song: into the logo, the solved tick, and the last hit.
clock = film
swell(11.0, real(12.6) - real(11.0), 0.45)
boom(12.6, 0.55)
chime(57.3, 0.7)
swell(66.1, real(film(68.1)) - real(film(66.1)), 0.6)
boom(68.1, 0.8)
chime(68.1, 0.9)
# the instrumental stops dead on that beat, so a soft chord in the song's key (D) carries the logo out
for j, m in enumerate((38, 50, 57, 62, 66, 69, 74)):
    n = int(4.4 * SR)
    t = tt(n)
    s = sum(np.sin(2 * np.pi * hz(m) * k * t * (1 + 0.0012 * (j % 3 - 1))) / k**1.6 for k in range(1, 6))
    extra.add(s * np.minimum(1, t / 0.03) * np.exp(-t * 0.75), 68.1, pan=(-0.4, 0.4)[j % 2] if j > 1 else 0.0, gain=0.12)

# --- the discussion buttons. Added last: the sounds share one random stream, so a cue placed earlier would alter all that follow.
clock = lambda t: t
click(26.2)
click(46.0)
pop(46.1, 520, 0.8)

# --- the song: two unbroken stretches joined on a bar line, dipped and filtered for the closing question.
SONG0, BAR = 0.085, 8 * BEAT
UI_LEVEL = 0.66  # where the touch sounds sat in the first cut's master

def one_pole(x, cut):
    """Low-pass with a cutoff that may move: a crossfade between fixed FFT filters is click-free and simple."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (f / cut) ** 4), len(x))

def song_bed(path):
    with wave.open(path, "rb") as w:
        assert (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (SR, 2, 2), "44.1 kHz stereo 16-bit, please"
        src = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2) / 32768
    out = np.zeros((N, 2))
    x = int(0.012 * SR)  # short equal-power join, just ahead of the downbeat
    for start_bar, at in ((6.5, 0.0), (40, real(44.4))):
        a, i = int((SONG0 + start_bar * BAR) * SR), int(at * SR)
        if i:
            r = np.linspace(0, np.pi / 2, x)[:, None]
            out[i - x : i] = out[i - x : i] * np.cos(r) + src[a - x : a] * np.sin(r)
        seg = src[a : a + N - i]
        out[i:] = 0
        out[i : i + len(seg)] = seg
    # the question: the drop sinks behind a filter, then opens for the last hit
    q0, q1, hit = real(film(64.7)), real(film(65.4)), real(film(68.1))
    t = np.arange(N) / SR
    wet = np.interp(t, [q0, q1, hit - 0.35, hit], [0, 1, 0.75, 0])[:, None]
    a, b = int((q0 - 1) * SR), min(N, int((hit + 1) * SR))
    low = out.copy()
    for c in range(2):
        low[a:b, c] = one_pole(out[a:b, c], 420)
    out = out * (1 - wet) + low * wet * 0.8
    gate = np.ones(N)
    gate[: int(0.6 * SR)] = np.linspace(0, 1, int(0.6 * SR)) ** 1.2
    return out * gate[:, None]

song = sys.argv[sys.argv.index("--song") + 1] if "--song" in sys.argv else None
mix = np.stack([np.tanh(2.6 * fx.L), np.tanh(2.6 * fx.R)], 1) * UI_LEVEL
mix += np.stack([np.tanh(1.6 * extra.L), np.tanh(1.6 * extra.R)], 1) * 0.45
if song:
    mix += song_bed(song) * float(sys.argv[sys.argv.index("--level") + 1] if "--level" in sys.argv else 0.72)
fade = np.ones(N)
fn = int(1.6 * SR)
fade[-fn:] = np.linspace(1, 0, fn) ** 1.4
mix *= fade[:, None]
# soft ceiling: nothing below 0.7 is touched
over = np.abs(mix) > 0.7
mix[over] = np.sign(mix[over]) * (0.7 + 0.2 * np.tanh((np.abs(mix[over]) - 0.7) / 0.2))
out = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "music.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(np.round(mix * 32767).astype("<i2").tobytes())
