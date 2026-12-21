#!/usr/bin/env python3
"""Synthesize the launch film's original score. Usage: python3 video/music.py out.wav

Pure numpy, no samples, no licensed material. 44.1 kHz stereo 16-bit, exactly 90.000 s (72 s of film time x 1.25).
A modern, driving electronic track at 60 bpm (half-time feel): kick, sub bass, claps, hats, a
bright saw arpeggio and a sidechained pad that ducks on every kick.

Cues follow the picture:
  0-10     tension: sub pulse, pad, ticking hats
  9.5-12.6 riser and snare roll, soft boom when the first logo forms
  12.8-54  the groove (kick on every beat, bass, claps, hats, arp); a lead accent at each feature cut
  52-55    build: rising noise and a snare roll, a gap, then the second drop at 55.0 for the community
  59.0-59.7 groove cuts out, a reverse swell lands the closing logo at ~59.7 with a chime and chord
"""
import sys
import wave

import numpy as np

SR = 44100
K = 1.15  # pacing: the film runs 1.15x slower than film time, so every cue and the tempo stretch with it
DUR = 72.0 * K
N = int(SR * DUR)
rng = np.random.default_rng(7)  # fixed seed: the render is reproducible

class Bus:
    def __init__(self):
        self.L = np.zeros(N)
        self.R = np.zeros(N)

    def add(self, sig, start, pan=0.0, gain=1.0):
        i = int(round(start * K * SR))
        if i >= N or i < 0:
            return
        sig = sig[: N - i]
        th = (pan + 1) * np.pi / 4
        self.L[i : i + len(sig)] += sig * np.cos(th) * gain
        self.R[i : i + len(sig)] += sig * np.sin(th) * gain

drums, mus, fx = Bus(), Bus(), Bus()
duck = np.ones(N)  # sidechain envelope, multiplied into the musical bus

def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)

def tt(n):
    return np.arange(n) / SR

def adsr(n, a, r):
    e = np.ones(n)
    an, rn = max(1, int(a * SR)), max(1, int(r * SR))
    e[:an] *= np.linspace(0, 1, an) ** 1.5
    e[-rn:] *= np.linspace(1, 0, rn) ** 1.5
    return e

def hp(x):  # crude highpass: first difference
    return np.diff(x, prepend=0.0)

def kick(t0, gain=1.0):
    n = int(0.5 * SR)
    t = tt(n)
    f = 46 + 110 * np.exp(-t * 38)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5)
    s += 0.2 * hp(rng.standard_normal(n)) * np.exp(-t * 180)
    drums.add(np.tanh(1.8 * s), t0, gain=0.62 * gain)
    d = np.minimum(1.0, 0.38 + 0.62 * (1 - np.exp(-tt(int(0.4 * SR)) / 0.13)))
    i = int(t0 * K * SR)
    seg = duck[i : i + len(d)]
    seg[:] = np.minimum(seg, d[: len(seg)])

def clap(t0, gain=1.0):
    n = int(0.3 * SR)
    t = tt(n)
    nz = hp(np.convolve(rng.standard_normal(n), np.ones(6) / 6, mode="same")) * 2
    env = np.exp(-t * 22) + 0.7 * np.exp(-np.maximum(t - 0.012, 0) * 22) * (t > 0.012)
    drums.add(nz * env, t0, pan=0.1, gain=0.22 * gain)
    drums.add(np.sin(2 * np.pi * 190 * t) * np.exp(-t * 26), t0, gain=0.14 * gain)

def hat(t0, gain=1.0, open_=False):
    n = int((0.22 if open_ else 0.06) * SR)
    t = tt(n)
    drums.add(np.convolve(hp(rng.standard_normal(n)), np.ones(2) / 2, mode="same") * np.exp(-t * (14 if open_ else 70)), t0, pan=0.25 if int(t0 * 5) % 2 else -0.25, gain=0.045 * gain)

def snare(t0, gain=1.0):
    n = int(0.22 * SR)
    t = tt(n)
    drums.add(np.convolve(hp(rng.standard_normal(n)), np.ones(3) / 3, mode="same") * np.exp(-t * 18), t0, gain=0.3 * gain)
    drums.add(np.sin(2 * np.pi * 210 * t) * np.exp(-t * 30), t0, gain=0.12 * gain)

def bass(t0, m, dur, gain=1.0):
    n = int(dur * K * SR)
    t = tt(n)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    mus.add(np.tanh(1.5 * s) * adsr(n, 0.01, 0.08), t0, gain=0.42 * gain)

def saw(f, n, harmonics=10):
    t = tt(n)
    return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, harmonics + 1)) * 0.55

def pluck(t0, m, dur=0.5, gain=1.0, pan=0.0, harmonics=8):
    n = int(dur * SR)
    t = tt(n)
    s = saw(hz(m), n, harmonics) * np.exp(-t * 7) + 0.4 * np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * 4)
    mus.add(s * np.minimum(1, t * 600), t0, pan=pan, gain=0.1 * gain)

def lead(t0, m, dur=1.2, gain=1.0, pan=0.0):
    n = int(dur * SR)
    t = tt(n)
    vib = 1 + 0.003 * np.sin(2 * np.pi * 5.2 * t)
    s = saw(hz(m), n, 6) * 0.6
    s2 = np.sin(2 * np.pi * hz(m) * vib * t)
    mus.add((s + s2) * adsr(n, 0.01, 0.5) * np.exp(-t * 1.8), t0, pan=pan, gain=0.16 * gain)

def pad(t0, notes, dur, gain=1.0):
    n = int(dur * K * SR)
    for j, m in enumerate(notes):
        s = saw(hz(m), n, 5) * adsr(n, 0.5, 0.6)
        mus.add(s, t0, pan=-0.35, gain=0.035 * gain)
        mus.add(np.roll(s, 90), t0, pan=0.35, gain=0.035 * gain)

def swell(t0, dur, gain=1.0, up=True):
    n = int(dur * K * SR)
    t = tt(n)
    u = t / (dur * K) if up else 1 - t / (dur * K)
    nz = np.convolve(rng.standard_normal(n), np.ones(6) / 6, mode="same")
    fx.add(nz * u**2.2, t0, gain=0.3 * gain)
    ph = 2 * np.pi * np.cumsum(160 * 2 ** (u * 3.0)) / SR
    fx.add(np.sin(ph) * u**2, t0, gain=0.16 * gain)

def boom(t0, gain=1.0):
    n = int(2.4 * SR)
    t = tt(n)
    s = np.sin(2 * np.pi * (58 - 18 * np.minimum(t, 0.6)) * t) * np.exp(-t * 2.2)
    s += np.convolve(rng.standard_normal(n), np.ones(30) / 30, mode="same") * np.exp(-t * 6) * 0.6
    fx.add(np.tanh(1.6 * s), t0, gain=0.5 * gain)

def chime(t0, gain=1.0):
    for m, dt in ((81, 0.0), (86, 0.1), (90, 0.2), (93, 0.3)):
        n = int(2.4 * SR)
        t = tt(n)
        s = (np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(2 * np.pi * hz(m) * 2.01 * t)) * np.exp(-t * 2.4)
        fx.add(s * np.minimum(1, t * 800), t0 + dt, pan=-0.3 if dt in (0.1, 0.3) else 0.3, gain=0.1 * gain)

# D major: I V vi IV, one chord per 3.2 s bar (4 beats at 75 bpm).
CH = [(38, [62, 66, 69]), (33, [61, 64, 69]), (35, [62, 66, 71]), (31, [62, 67, 71])]
BEAT = 0.8

def groove(a, b, anchor, intensity=1.0, arp=True, claps=True):
    """Drum + bass + arp + pad for [a, b), bars anchored at `anchor`."""
    k = int(np.ceil((a - anchor) / BEAT - 1e-9))
    while anchor + k * BEAT < b - 1e-9:
        t0 = anchor + k * BEAT
        bar = int(np.floor((t0 - anchor + 1e-9) / 3.2))
        beat = int(round((t0 - anchor - bar * 3.2) / BEAT)) % 4
        kick(t0, 1.0 if beat == 0 else 0.9)
        if beat in (1, 3) and claps:
            clap(t0 + 0.0, intensity)
        if beat == 3:
            kick(t0 + 0.4, 0.55)  # push into the next bar
        for q in range(4):  # 16th hats
            h = t0 + q * 0.2
            if h < b:
                hat(h, (1.0 if q % 2 else 0.5) * intensity, open_=(q == 2 and beat % 2 == 1))
        root, notes = CH[bar % 4]
        for q, off in enumerate((0.0, 0.4)):
            if t0 + off < b:
                bass(t0 + off, root + (12 if (q == 1 and beat == 3) else 0), 0.36, intensity)
        if arp:
            seq = [notes[0], notes[1], notes[2], notes[1]]
            for q in range(4):
                if t0 + q * 0.2 < b:
                    pluck(t0 + q * 0.2, seq[q] + 12 + (12 if beat % 2 else 0), 0.4, 0.9 * intensity, pan=-0.4 if q % 2 else 0.4)
        if beat == 0:
            pad(t0, notes, min(3.2, b - t0) + 0.4, intensity)
        k += 1

# --- 0-10 s: tension. Sub pulse, pad, quiet ticking hats and a rising filter-like sweep.
pad(0.0, [50, 57, 62], 10.2, 1.6)
t = 0.4
while t < 9.4:
    n = int(0.4 * SR)
    tn = tt(n)
    drums.add(np.sin(2 * np.pi * (50 - 12 * tn / 0.4) * tn) * np.exp(-tn * 10), t, gain=0.2 * (0.5 + 0.5 * min(1, t / 8)))
    if t > 3:
        hat(t + 0.4, 0.5)
    t += 0.8
swell(5.5, 4.4, 0.35)
# --- 9.5-12.6: riser, snare roll, soft boom as the logo forms.
swell(9.5, 3.1, 1.0)
tr = 10.4
gap = 0.4
while tr < 12.6:
    snare(tr, 0.5 + 0.5 * (tr - 10.4) / 2.2)
    gap = max(0.07, gap * 0.82)
    tr += gap
boom(12.6)
# --- the first groove.
groove(12.8, 36.4, 20.0)
for tc, m in zip([20.0, 23.2, 26.4, 29.6, 32.8], [86, 83, 81, 78, 83]):
    lead(tc, m, 1.4, 0.9, pan=-0.15)
    lead(tc, m - 12, 1.4, 0.5, pan=0.15)
    hat(tc, 2.0, open_=True)
# --- repository, profile, connect and the "how it works" payoff: the groove keeps running.
groove(36.4, 42.0, 20.0)
groove(42.0, 48.2, 20.0, intensity=0.8, claps=True)
groove(48.2, 57.0, 20.0, intensity=1.0)
chime(57.3, 0.7)  # the problem is marked solved
# --- 56.8-58.8: build, then the community drop.
swell(56.6, 2.2, 1.2)
tr = 57.4
gap = 0.4
while tr < 58.75:
    snare(tr, 0.5 + 0.7 * (tr - 57.4) / 1.4)
    gap = max(0.06, gap * 0.85)
    tr += gap
boom(58.8, 1.2)
groove(58.8, 65.0, 58.8, intensity=1.15)
for tc, m in zip([58.8, 60.4, 62.0], [86, 90, 88]):
    lead(tc, m, 1.8, 1.0, pan=0.0)
    lead(tc, m - 12, 1.8, 0.5, pan=0.2)
# the three invitation lines land on the beat
for tc, m in zip([62.3, 62.9, 63.5], [81, 85, 88]):
    pluck(tc, m, 0.6, 2.2, pan=0.0)
    hat(tc, 2.0, open_=True)
# --- 65-68.2: the groove drops out for the question; a sparse pad, a sub pulse and a riser into the logo.
pad(65.0, [50, 57, 62], 3.4, 1.8)
for k in range(4):
    n = int(0.4 * SR)
    tn = tt(n)
    drums.add(np.sin(2 * np.pi * (50 - 12 * tn / 0.4) * tn) * np.exp(-tn * 10), 65.4 + 0.8 * k, gain=0.22)
swell(65.6, 2.6, 1.0)
boom(68.1, 1.0)
chime(68.1, 1.0)
kick(68.1, 1.0)
# the closing chord, then a long tail
pad(68.1, [50, 57, 62, 66, 69, 74], 3.9, 2.2)
lead(69.1, 86, 2.4, 0.8, pan=-0.15)
lead(69.1, 74, 2.4, 0.5, pan=0.15)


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

# --- master: sidechain the musical bus, soft-clip the sum, fade the very end, normalise below -3 dBFS.
L = drums.L + mus.L * duck + fx.L
R = drums.R + mus.R * duck + fx.R
L, R = np.tanh(2.6 * L), np.tanh(2.6 * R)
fade = np.ones(N)
fade[: int(0.05 * SR)] = np.linspace(0, 1, int(0.05 * SR))
fn = int(1.6 * SR)
fade[-fn:] = np.linspace(1, 0, fn) ** 1.4
L, R = L * fade, R * fade
peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L * 0.66 / peak, R * 0.66 / peak
pcm = np.empty(N * 2, dtype="<i2")
pcm[0::2] = np.round(L * 32767).astype("<i2")
pcm[1::2] = np.round(R * 32767).astype("<i2")
out = sys.argv[1] if len(sys.argv) > 1 else "music.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
