"""Sound for "The Pig War" (1859): v2 Light Background Audio mix.
Unchanged narration (66.90 s, 48 kHz) + light original score (soft pads, pizzicato plucks,
gentle pulse; no melody under speech) + subtle story-beat SFX + coastal ambience -> mix.wav.
Master: ~-14 LUFS, true peak <= -1.5 dBTP.
"""
import json
import os
import numpy as np
from dsp import (
    SR, TAU, ns, rng, dbg, lp, hp, bp, pan, st, place, fades, phase, modal,
    make_ir, convolve_st, integrated, true_peak, norm_to, read_wav, write_wav, lra,
)
import instruments as I
import sfx_gen as G

HERE = os.path.dirname(os.path.abspath(__file__))

# Load narration first so duration matches sample-for-sample (66.90 s = 2007 frames @ 30fps)
v_raw, sr = read_wav(os.path.join(HERE, "narration.wav"))
assert sr == SR, f"Expected {SR} Hz, got {sr}"
v = st(v_raw)
N = v.shape[1]
DUR = N / SR

words_data = json.load(open(os.path.join(HERE, "words.json")))
WL = words_data["words"]

print(f"narration: {DUR:.3f} s ({N} samples), {len(WL)} words, {integrated(v):.2f} LUFS")

m2f = I.m2f
R = rng(1859)


def tt_(d):
    return np.arange(ns(d)) / SR


def chord(root, kind=""):
    return [root, root + (3 if kind == "m" else 4), root + 7]


# ================================================================ MUSIC BED (v2 Light)
# Soft pads, pizzicato plucks, and a gentle pulse only (no competing melody under speech).
music = np.zeros((2, N))


def bed_pulse(t0, t1, prog, bpm, vel=0.35, beats=4, bass=True, pizz=True, brush=False, cresc=(1.0, 1.0)):
    B = 60.0 / bpm
    span = max(0.1, t1 - t0)
    nb = int(span / B)
    for k in range(nb):
        t = t0 + k * B
        u = np.clip((t - t0) / span, 0.0, 1.0)
        g = vel * (cresc[0] + (cresc[1] - cresc[0]) * u)
        bar, beat = divmod(k, beats)
        root, kind = prog[bar % len(prog)]
        # Gentle low plucked bass pulse on downbeats
        if bass and beat in ((0, 2) if beats == 4 else (0,)):
            note = root - 12 + (7 if beat == 2 else 0)
            place(music, pan(I.pluck(m2f(note), 0.55 * g, R, dur=B * 0.85, bright=0.25), -0.12), t, 0.70)
        # Soft pizzicato offbeat chord
        if pizz and beat in ((1, 3) if beats == 4 else (1, 2)):
            for j, n in enumerate(chord(root, kind)):
                p_pan = -0.35 + 0.35 * j
                place(
                    music,
                    pan(I.pluck(m2f(n), 0.36 * g, R, dur=0.42, bright=0.38), p_pan),
                    t + 0.008 * j,
                    0.48,
                )
        # Optional soft brushed pulse
        if brush and beat in (1, 3):
            place(music, pan(I.brush(0.16 * g, R, dur=0.14), 0.28), t, 0.42)


# Note MIDI constants
D3, E3, F3, G3, A3, Bb3, B3, C4, D4, E4, F4, G4 = 50, 52, 53, 55, 57, 58, 59, 60, 62, 64, 65, 67

# 1) 0.0 - 23.5 s: Hook + San Juan Island + Lyman Cutler's sunny potato patch
# Light pastoral G major pizzicato pulse (108 BPM) + warm pad
PROG_PASTORAL = [(G3 + 12, ""), (D4, ""), (E4, "m"), (C4, "")]
bed_pulse(0.0, 23.5, PROG_PASTORAL, bpm=108, vel=0.34, beats=4)
place(music, I.pad([m2f(G3), m2f(B3), m2f(D4)], 23.5, 0.24, R, att=1.0, rel=0.8, warm=620), 0.0, 0.40)

# 2) 23.5 - 34.0 s: The shot & Griffin's fury / arrest threat
# Shifts to dry, cautious E minor (104 BPM) + low pad
PROG_DISPUTE = [(E4, "m"), (A3 + 12, "m"), (B3, "m"), (E4, "m")]
bed_pulse(23.6, 34.0, PROG_DISPUTE, bpm=104, vel=0.32, beats=4)
place(music, I.pad([m2f(E3), m2f(G3), m2f(B3)], 10.6, 0.28, R, att=0.6, rel=0.8, warm=520), 23.5, 0.45)

# 3) 34.0 - 50.6 s: Military buildup (Pickett lands, 5 Royal Navy warships, 400 more troops, attack order)
# Slow, subtle crescendo in D minor (100 BPM): low pad swelling + steady soft pulse + gentle timpani heartbeat
PROG_BUILD = [(D4, "m"), (Bb3, ""), (G3 + 12, "m"), (A3 + 12, "m")]
bed_pulse(34.0, 50.5, PROG_BUILD, bpm=100, vel=0.36, beats=4, brush=True, cresc=(0.65, 1.35))
# Two overlapping pads for a smooth slow crescendo across 34.0 -> 50.6 s
place(music, I.pad([m2f(D3), m2f(A3), m2f(D4)], 10.0, 0.24, R, att=1.8, rel=1.6, warm=460), 34.0, 0.45)
place(music, I.pad([m2f(D3 - 12), m2f(D3), m2f(F3), m2f(A3)], 9.0, 0.42, R, att=3.2, rel=1.2, warm=480), 41.6, 0.58)
# Subtle low pulse every 2 beats from 41.0 -> 50.2 s
B100 = 60.0 / 100.0
t_p = 41.0
idx_p = 0
while t_p < 50.2:
    u = np.clip((t_p - 41.0) / 9.2, 0.0, 1.0)
    note_t = D3 - 12 + (5 if idx_p % 4 == 3 else 0)
    place(music, pan(I.timpani(m2f(note_t), 0.16 + 0.16 * u, R, dur=1.2), 0.0), t_p, 0.32)
    t_p += 2 * B100
    idx_p += 1

# 4) 50.6 - 59.2 s: Admiral Baynes refuses ("wouldn't start a war over a squabble about a pig")
# Tension releases into a calm, open C major -> G major bed (96 BPM)
PROG_CALM = [(C4, ""), (G3 + 12, ""), (A3 + 12, "m"), (D4, "")]
bed_pulse(50.7, 59.1, PROG_CALM, bpm=96, vel=0.28, beats=4)
place(music, I.pad([m2f(C4 - 12), m2f(G3), m2f(C4), m2f(E4)], 8.5, 0.24, R, att=1.0, rel=1.0, warm=680), 50.6, 0.42)

# 5) 59.2 - 66.9 s: Peace, shared island for 12 years, "zero humans, and one very unlucky pig"
# Warm, gentle 3/4 release in G major (92 BPM) + soft resolving chord
PROG_PEACE = [(G3 + 12, ""), (C4, ""), (D4, ""), (G3 + 12, "")]
bed_pulse(59.2, DUR - 1.2, PROG_PEACE, bpm=92, vel=0.32, beats=3)
place(music, I.pad([m2f(G3), m2f(B3), m2f(D4), m2f(G4)], DUR - 59.4, 0.28, R, att=1.2, rel=1.2, warm=760), 59.2, 0.48)
# Warm final G major resolve under "one very unlucky pig"
place(music, I.pad([m2f(G3 - 12), m2f(G3), m2f(B3), m2f(D4)], max(0.5, DUR - 64.6), 0.26, R, att=0.5, rel=0.9, warm=720), 64.3, 0.42)

music = music[:, :N]
music += convolve_st(music, make_ir(1.2, 1859))[:, :N] * 0.18


# ================================================================ STORY-BEAT SFX (v2 Light)
# Only on the 9 real story beats; no cut whooshes, no continuous ticks.
sfx = np.zeros((2, N))


def add_sfx(x, t, db=0.0, p=0.0):
    x = np.asarray(x, float)
    if x.ndim == 1:
        x = pan(x, p)
    place(sfx, x, max(0.0, t), dbg(db))


def pig_oink(r):
    """Tiny soft comic pig oink: short nasal formant grunt."""
    dur = 0.26
    t = tt_(dur)
    f0 = 155.0 + 75.0 * np.sin(np.pi * np.clip(t / 0.20, 0, 1)) ** 1.2
    ph = phase(f0)
    # Soft saw-ish glottal pulse with gentle flutter
    y = sum(np.sin(k * ph) / (k ** 1.25) for k in range(1, 9))
    y *= 0.85 + 0.15 * np.sin(TAU * 36.0 * t)
    # Nasal pig formant around 650 Hz & 1350 Hz
    y = bp(y, 220, 1600, 2) + 0.35 * bp(r.standard_normal(len(t)), 500, 1400, 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    return fades(lp(y * env, 2200), 0.008, 0.03)


def dirt_dig_snort(r):
    """Subtle dirt rooting scrape + soft low pig snort."""
    dur = 0.55
    t = tt_(dur)
    # Soft granular dirt scrape
    nz = r.standard_normal(len(t))
    dirt = bp(nz, 280, 1600, 2) * (0.5 + 0.5 * np.sin(TAU * 7.5 * t)) * np.sin(np.pi * np.clip(t / 0.38, 0, 1)) ** 1.5
    # Short soft snort at 0.18 s
    ts = np.clip(t - 0.16, 0, None)
    snort_env = np.where((t >= 0.16) & (t <= 0.42), np.sin(np.pi * np.clip(ts / 0.26, 0, 1)) ** 1.3, 0.0)
    f0 = 135.0 + 50.0 * np.exp(-ts / 0.09)
    snort = bp(np.sin(phase(f0)) + 0.45 * np.sin(2 * phase(f0)) + 0.4 * r.standard_normal(len(t)), 180, 1200, 2) * snort_env
    return fades(lp(0.55 * dirt + 0.75 * snort, 2000), 0.01, 0.04)


def musket_pop(r):
    """Crisp muffled black-powder musket pop (never harsh or piercing)."""
    dur = 0.65
    t = tt_(dur)
    nz = r.standard_normal(len(t))
    # Punchy muffled crack
    crack = bp(nz, 220, 2400, 2) * np.exp(-t / 0.022)
    # Low-mid chest thump
    thump = np.sin(phase(135.0 * (1.0 + 0.8 * np.exp(-t / 0.012)))) * np.exp(-t / 0.055) * 0.9
    # Brief soft outdoor tail
    tail = lp(nz, 900, 2) * np.exp(-t / 0.18) * (1.0 - np.exp(-t / 0.015)) * 0.32
    return fades(lp(crack + thump + tail, 3200), 0.001, 0.06)


def comic_thud(r):
    """Subtle low comic thud for Griffin's fury."""
    dur = 0.32
    t = tt_(dur)
    f = 115.0 * (0.58 + 0.42 * np.exp(-t / 0.035))
    body = np.sin(phase(f)) * np.exp(-t / 0.075)
    tap = lp(r.standard_normal(len(t)), 650, 2) * np.exp(-t / 0.014) * 0.35
    return fades(body + tap, 0.002, 0.04)


def distant_ship_bell(r):
    """Soft distant brass ship bell (two gentle dings)."""
    dur = 1.6
    out = np.zeros(ns(dur))
    for offset, gain in [(0.0, 0.75), (0.34, 0.90)]:
        d = 1.15
        modes = [
            (740.0, 1.0, 0.85),
            (1488.0, 0.42, 0.42),
            (2215.0, 0.22, 0.22),
            (2960.0, 0.10, 0.12),
        ]
        ding = modal(d, modes, r) * gain
        k = ns(offset)
        m = min(len(ding), len(out) - k)
        out[k:k + m] += ding[:m]
    return fades(lp(out, 3600), 0.002, 0.08)


def sea_horn_swell(r):
    """Soft distant low maritime horn swell."""
    dur = 1.9
    t = tt_(dur)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.35
    f0 = 110.0  # A2
    ph = phase(f0 * (1.0 + 0.004 * np.sin(TAU * 1.4 * t)))
    y = np.sin(ph) + 0.55 * np.sin(2 * ph + 0.3) + 0.28 * np.sin(3 * ph + 0.8) + 0.12 * np.sin(4 * ph)
    y = lp(y, 680, 2) * env
    return fades(y, 0.08, 0.15)


# 1) ~5.2 s (f 155, "over a pig"): tiny soft pig oink + tiny comic pluck
add_sfx(pig_oink(rng(101)), 5.32, db=-6.0, p=0.12)
add_sfx(I.pluck(m2f(G4), 0.38, rng(102), dur=0.35, bright=0.45), 5.20, db=-10.0, p=-0.18)

# 2) ~15.5 s (f 465, "huge black pig"): subtle dirt dig / soft snort
add_sfx(dirt_dig_snort(rng(103)), 15.50, db=-6.5, p=-0.15)

# 3) ~23.6 s (f 707, "shot the pig"): crisp muffled musket pop
add_sfx(musket_pop(rng(104)), 23.58, db=-3.5, p=0.05)

# 4) ~27.1 s (f 812, "Griffin was furious"): subtle low comic thud
add_sfx(comic_thud(rng(105)), 27.10, db=-5.5, p=0.0)

# 5) ~34.6 s (f 1037, "Captain George Pickett"): soft snare drum roll / march tap
for ts, vs in I.snare_roll(34.55, 35.55, 0.16, 0.42, rng(106), rate=20.0):
    add_sfx(I.snare(vs * 0.42, rng(107), dur=0.12, snappy=0.65, buzz=True), ts, db=-9.0, p=-0.18)
add_sfx(I.snare(0.45, rng(108), dur=0.18, snappy=0.70, buzz=False), 35.62, db=-8.0, p=-0.15)

# 6) ~41.0 s (f 1231, "five Royal Navy warships"): soft distant ship bell + sea horn swell
add_sfx(distant_ship_bell(rng(109)), 41.02, db=-8.5, p=0.28)
add_sfx(sea_horn_swell(rng(110)), 41.20, db=-7.5, p=-0.22)

# 7) ~48.6 s (f 1458, "ordered an immediate attack"): subtle low timpani pulse
add_sfx(I.timpani(m2f(D3 - 12), 0.55, rng(111), dur=1.4), 48.60, db=-5.0, p=0.0)
add_sfx(I.timpani(m2f(A3 - 12), 0.48, rng(112), dur=1.2), 49.05, db=-6.5, p=0.08)

# 8) ~59.2 s (f 1775, "Both sides cooled off"): warm soft chime / chord resolve
for idx, midi_n in enumerate([67, 71, 74, 79]):  # G4, B4, D5, G5
    add_sfx(I.vibes(m2f(midi_n), 0.32, rng(113 + idx), dur=1.8, trem_depth=0.15), 59.20 + idx * 0.06, db=-9.5, p=-0.2 + 0.13 * idx)

# 9) ~64.3 s (f 1930, "one very unlucky pig"): soft angelic harp shimmer
harp_notes = [67, 71, 74, 76, 79, 83, 86]  # G major pentatonic rise
for idx, midi_n in enumerate(harp_notes):
    add_sfx(
        I.pluck(m2f(midi_n), 0.28, rng(120 + idx), dur=1.5, bright=0.55, pos=0.22),
        64.32 + idx * 0.055,
        db=-10.0,
        p=-0.30 + 0.10 * idx,
    )

sfx = sfx[:, :N]
sfx += convolve_st(sfx, make_ir(0.85, 1860))[:, :N] * 0.14


# ================================================================ COASTAL AMBIENCE (-42 LUFS)
amb = np.zeros((2, N))
place(amb, G.breeze(DUR, rng(201), level=0.45, gust=0.14, bright=720), 0.0, 0.55)
place(amb, G.water_bed(DUR, rng(202), close=0.22, slosh_rate=0.45), 0.0, 0.30)
amb = amb[:, :N]
amb = np.stack([lp(amb[0], 4500), lp(amb[1], 4500)])
amb = norm_to(amb, -42.0, "integrated")


# ================================================================ MIX & MASTER (v2 Light)
# Speech ducking envelope from words.json with 0.35 s smooth Hanning window
key = np.zeros(N)
for w in WL:
    a = ns(max(0.0, w["s"] - 0.08))
    b = ns(min(DUR, w["e"] + 0.15))
    key[a:b] = 1.0
ker = np.hanning(ns(0.35))
ker /= ker.sum()
duck = np.convolve(key, ker, "same")

# Carve ~7 dB from music's 0.9-4.2 kHz voice band + low-pass at 7 kHz
music = music - 0.55 * np.stack([bp(music[0], 900, 4200), bp(music[1], 900, 4200)])
music = np.stack([lp(music[0], 7000), lp(music[1], 7000)])

# Duck music (-7 dB) and SFX (-4 dB) on speech
music_d = music * dbg(-7.0 * duck)[None, :]
sfx_d = sfx * dbg(-4.0 * duck)[None, :]

# Balance stems relative to voice
vI = integrated(v)
music_d = norm_to(music_d, vI - 14.0, "integrated")
sfx_b = norm_to(sfx_d, vI - 19.0, "integrated")

mix = v + music_d + sfx_b + amb
mix = mix * dbg(-13.6 - integrated(mix))


def limit(x, ceil_db=-1.6):
    c = dbg(ceil_db)
    env = np.max(np.abs(x), axis=0)
    look = ns(0.003)
    rel = np.exp(-1.0 / (0.08 * SR))
    g = np.minimum(1.0, c / np.maximum(env, 1e-9))
    g = np.lib.stride_tricks.sliding_window_view(
        np.pad(g, (0, look), constant_values=1.0), look + 1
    ).min(axis=1)
    out = np.empty_like(g)
    cur = 1.0
    for i in range(len(g)):
        cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * rel
        out[i] = cur
    return x * out[None, :]


ceil = -1.8
mix = limit(mix, ceil)
for _ in range(4):
    tp = true_peak(mix)
    if tp > -1.6:
        ceil -= (tp + 1.6) + 0.15
        mix = limit(mix, ceil)
mix = mix * dbg(-14.0 - integrated(mix))
ceil = -1.8
mix = limit(mix, ceil)
for _ in range(5):
    tp = true_peak(mix)
    if tp > -1.55:
        ceil -= (tp + 1.55) + 0.15
        mix = limit(mix, ceil)

out_path = os.path.join(HERE, "mix.wav")
write_wav(out_path, mix)

print(
    f"MASTER: LUFS {integrated(mix):.2f}  TP {true_peak(mix):.2f} dBTP  LRA {lra(mix):.1f} LU\n"
    f"STEMS:  voice {vI:.1f}  music {integrated(music_d):.1f} ({integrated(music_d) - vI:+.1f} LU)  "
    f"sfx {integrated(sfx_b):.1f} ({integrated(sfx_b) - vI:+.1f} LU)  amb {integrated(amb):.1f} LUFS\n"
    f"WROTE:  {out_path} ({mix.shape[1] / SR:.3f} s, {mix.shape[0]} ch, {SR} Hz)"
)
