#!/usr/bin/env python3
"""Synthesize the launch film's original score. Usage: python3 video/music.py out.wav

Pure numpy, no samples, no licensed material. 44.1 kHz stereo 16-bit, exactly 42.000 s.
Cues follow the picture: sparse pad and pulse 0-10 s, riser 9.5-12.6 s into a soft impact when the
logo forms, a warm progression with a gentle arpeggio 12.6-36 s, a pluck at each feature cut
(20.0, 23.2, 26.4, 29.6, 32.8), a resolved chord from 36 s, and a swell and chime as the closing
logo lands at about 41.1 s.
"""
import sys
import wave

import numpy as np

SR = 44100
DUR = 42.0
N = int(SR * DUR)
T = np.arange(N) / SR
rng = np.random.default_rng(42)  # fixed seed: the render is reproducible

L = np.zeros(N)
R = np.zeros(N)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def env_adsr(n, a, r, sustain=1.0):
    e = np.ones(n) * sustain
    a_n, r_n = max(1, int(a * SR)), max(1, int(r * SR))
    e[:a_n] *= np.linspace(0, 1, a_n) ** 1.5
    e[-r_n:] *= np.linspace(1, 0, r_n) ** 1.5
    return e


def add(sig, start, pan=0.0, gain=1.0):
    """Mix a mono signal at `start` seconds with equal-power panning."""
    i = int(start * SR)
    if i >= N:
        return
    sig = sig[: N - i]
    th = (pan + 1) * np.pi / 4
    L[i : i + len(sig)] += sig * np.cos(th) * gain
    R[i : i + len(sig)] += sig * np.sin(th) * gain


def tone(f, dur, a=0.05, r=0.3, harmonics=((1, 1.0),), sustain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = sum(w * np.sin(2 * np.pi * f * k * t) for k, w in harmonics)
    return s * env_adsr(n, a, r, sustain)


def pluck(f, dur=1.4, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 9))
    return s * np.exp(-t * 3.2) * np.minimum(1, t * 400) * gain


# D major world: I V vi IV, one chord per 3.2 s so changes land on the feature cuts.
CHORDS = [
    (50, [62, 66, 69]),  # D
    (45, [61, 64, 69]),  # A
    (47, [62, 66, 71]),  # Bm
    (43, [62, 67, 71]),  # G
]


def chord_at(t):
    return CHORDS[int(np.floor((t - 20.0) / 3.2)) % 4]


# --- 0-10 s: sparse pad on D + A, slow breathing, with a quiet heartbeat pulse.
for i, (f, g) in enumerate([(hz(50), 1.0), (hz(57), 0.7), (hz(62), 0.45)]):
    d = 10.2
    s = tone(f, d, a=2.5, r=1.5)
    s *= 0.8 + 0.2 * np.sin(2 * np.pi * (0.11 + 0.03 * i) * np.arange(len(s)) / SR)
    add(s, 0.0, pan=-0.25, gain=0.07 * g)
    add(s * 0.98, 0.0, pan=0.25, gain=0.07 * g)
for k in range(12):
    t0 = 0.4 + k * 0.8
    if t0 > 9.4:
        break
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * (52 - 14 * t / 0.35) * t) * np.exp(-t * 11)
    add(thump, t0, gain=0.16 * (0.5 + 0.5 * min(1, t0 / 9)))

# --- 9.5-12.6 s: riser (rising sine plus smoothed noise) into a soft impact.
n = int(3.1 * SR)
t = np.arange(n) / SR
u = t / 3.1
ph = 2 * np.pi * np.cumsum(180 * 2 ** (u * 2.6)) / SR
rise = np.sin(ph) * u**2 * 0.5
noise = rng.standard_normal(n)
k = np.ones(9) / 9
noise = np.convolve(noise, k, mode="same") * u**2.2
add(rise, 9.5, gain=0.22)
add(noise, 9.5, gain=0.26)
n = int(2.2 * SR)
t = np.arange(n) / SR
imp = np.sin(2 * np.pi * (70 - 30 * np.minimum(t, 1) * 0.5) * t) * np.exp(-t * 2.6)
imp += np.convolve(rng.standard_normal(n), np.ones(40) / 40, mode="same") * np.exp(-t * 7) * 0.5
add(imp, 12.6, gain=0.5)

# --- 12.6-36 s: warm progression, a soft bass, and an eighth-note arpeggio.
t_start, t_end = 12.6, 36.0
cut = 20.0 + 3.2 * np.arange(-3, 6)
cut = cut[(cut + 3.2 > t_start) & (cut < t_end)]
for c0 in cut:
    a, b = max(c0, t_start), min(c0 + 3.2, t_end)
    bass, notes = chord_at(c0 + 0.01)
    dur = (b - a) + 0.6
    pad = sum(tone(hz(m), dur, a=0.6, r=0.7, harmonics=((1, 1.0), (2, 0.15))) for m in notes)
    add(pad, a, pan=-0.3, gain=0.05)
    add(pad * 0.97, a, pan=0.3, gain=0.05)
    add(tone(hz(bass), dur, a=0.15, r=0.5, harmonics=((1, 1.0), (2, 0.3))), a, gain=0.16)
    step = 0.4
    pat = [0, 1, 2, 1, 2, 1, 2, 1]
    for j in range(int(round(3.2 / step))):
        tt = c0 + j * step
        if tt < t_start or tt >= t_end:
            continue
        m = notes[pat[j % len(pat)]] + 12
        add(pluck(hz(m), 0.9, 1.0), tt, pan=(-0.4 if j % 2 else 0.4), gain=0.06)

# --- plucked accents at each feature cut.
for tc, m in zip([20.0, 23.2, 26.4, 29.6, 32.8], [86, 83, 81, 78, 83]):
    add(pluck(hz(m), 1.6), tc, pan=-0.2, gain=0.2)
    add(pluck(hz(m - 12), 1.6), tc, pan=0.2, gain=0.1)

# --- 36-42 s: resolved D major, a swell into the closing logo and a chime when it lands.
n = int(6.0 * SR)
t = np.arange(n) / SR
fin = sum(tone(hz(m), 6.0, a=1.2, r=1.2, harmonics=((1, 1.0), (2, 0.18))) for m in (50, 57, 62, 66, 69, 74))
swell = 0.6 + 0.4 * np.clip((t - 3.6) / 1.2, 0, 1)
add(fin * swell, 36.0, pan=-0.2, gain=0.045)
add(fin * swell * 0.97, 36.0, pan=0.2, gain=0.045)
for m, dt in ((81, 0.0), (86, 0.09), (90, 0.18)):
    add(pluck(hz(m), 1.8), 41.1 + dt - 0.0, pan=(-0.3 if dt == 0.09 else 0.3), gain=0.1)
add(np.sin(2 * np.pi * hz(38) * np.arange(int(2 * SR)) / SR) * np.exp(-np.arange(int(2 * SR)) / SR * 1.6), 41.05, gain=0.18)

# --- master: gentle fade at the very end, normalise below -3 dBFS.
fade = np.ones(N)
fn = int(0.6 * SR)
fade[-fn:] = np.linspace(1, 0, fn) ** 1.4
fade[: int(0.05 * SR)] = np.linspace(0, 1, int(0.05 * SR))
L *= fade
R *= fade
peak = max(np.abs(L).max(), np.abs(R).max())
scale = 0.62 / peak
L *= scale
R *= scale
pcm = np.empty(N * 2, dtype="<i2")
pcm[0::2] = np.round(L * 32767).astype("<i2")
pcm[1::2] = np.round(R * 32767).astype("<i2")
out = sys.argv[1] if len(sys.argv) > 1 else "music.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
