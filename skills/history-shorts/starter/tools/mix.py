"""Music, sound effects and final loudness.

  python3 tools/mix.py <short>

Reads the "sound" part of script.json:
  "music":   one mood per shot (march, tiptoe, scurry, warm, tense, still, none)
  "effects": [{"at": "<shot>", "offset": seconds, "name": "...", "db": -3, "pan": -0.4}]
Run `python3 tools/mix.py --list` for the effect names. Writes out/<short>/audio/mix.wav at -14 LUFS.
"""
import sys

import numpy as np

from common import FPS, SR, out_dir, script, timeline
from sound import effects as E
from sound import foley as Y
from sound import instruments as I
from sound.dsp import bp, dbg, fades, integrated, lp, lra, norm_to, ns, pan, place, read_wav, rng, st, true_peak, write_wav

MUSIC_UNDER = 14.5  # LU below the voice
DUCK = 7.0          # extra dB down while someone speaks

R = rng(1807)

EFFECTS = {
    "thud": lambda: Y.thud(R), "step": lambda: Y.step(R), "swish": lambda: Y.swish(R), "clank": lambda: Y.clank(R),
    "clang": lambda: Y.clang(R), "coin": lambda: Y.coin(R), "coins": lambda: Y.coins(R), "paper": lambda: Y.paper(R),
    "squeak": lambda: Y.squeak(R), "puff": lambda: Y.puff(R), "drip": lambda: Y.drip(R), "splash": lambda: Y.plunk(R),
    "squelch": lambda: Y.squelch(R), "hiss": lambda: Y.hiss(R), "clatter": lambda: Y.clatter(R), "gold": lambda: Y.gold_ting(R),
    "pick": lambda: Y.pick_hit(R), "creak": lambda: E.creak(0.5, R), "wood_crack": lambda: E.wood_crack(R),
    "hammer": lambda: E.hammer_hit(R), "chain": lambda: E.rattle(0.6, R), "flag": lambda: E.flag_flutter(1.2, R),
    "applause": lambda: E.applause(1.6, R), "breeze": lambda: E.breeze(3.0, R), "birds": lambda: E.bird_chirps(3.0, R),
    "crickets": lambda: E.crickets(3.0, R),
}


class Band:
    """Soft moods with no melody under speech: plucks, pads and a light pulse."""

    def __init__(self, n):
        self.bus = np.zeros((2, n))

    def pluck(self, note, t, v, p=0.0, dur=0.3, bright=0.42):
        place(self.bus, pan(I.pluck(I.m2f(note), v, R, dur=dur, bright=bright), p), t, 0.5)

    def pad(self, notes, a, b, v, warm=800, att=0.4):
        place(self.bus, I.pad([I.m2f(n) for n in notes], max(0.3, b - a - 0.15), v, R, att=att, rel=0.35, warm=warm), a, 0.45)

    def beats(self, a, b, bpm, sub=2):
        step = 60 / bpm / sub
        return [(k, a + k * step) for k in range(int((b - a) / step))]

    def march(self, a, b, root):
        for k, t in self.beats(a, b, 108):
            if k % 4 == 0: self.pluck(root, t, 0.46, -0.2)
            elif k % 4 == 2: self.pluck(root + 7, t, 0.36, -0.2)
            else: [self.pluck(root + 24 + n, t + 0.004 * j, 0.15, 0.15, 0.13, 0.5) for j, n in enumerate((0, 4, 7))]
            if k % 2 == 0: place(self.bus, pan(I.snare(0.09, R, dur=0.16), 0.25), t, 0.3)
        self.pad([root, root + 7, root + 12, root + 16], a, b, 0.12, 900)

    def tiptoe(self, a, b, root):
        for k, t in self.beats(a, b, 118):
            if k % 2 == 0: self.pluck(root + 12 + (0, 7, 4, 7)[k // 2 % 4], t, 0.42, -0.15, 0.16, 0.35)
            elif k % 4 == 3: self.pluck(root + 36, t, 0.12, 0.3, 0.12, 0.6)
        self.pad([root + 12, root + 16, root + 19], a, b, 0.08)

    def scurry(self, a, b, root):
        for k, t in self.beats(a, b, 168):
            grow = 0.8 + 0.4 * (t - a) / max(0.1, b - a)
            self.pluck(root + 12 + (0, 7, 3, 6)[k % 4], t, (0.38 if k % 2 == 0 else 0.24) * grow, (-0.2, 0.2)[k % 2], 0.13)
        self.pad([root, root + 6, root + 12], a, b, 0.1, 600, 0.08)

    def warm(self, a, b, root):
        chords = [(0, 7, 12, 16), (5, 12, 17, 21)]
        for k, t in self.beats(a, b, 96):
            self.pluck(root + 12 + chords[k // 8 % 2][k % 4], t, 0.2, (-0.3, -0.1, 0.1, 0.3)[k % 4], 0.7, 0.5)
        self.pad([root + n for n in chords[0]], a, b, 0.14, 950)

    def tense(self, a, b, root):
        for k, t in self.beats(a, b, 72, 1):
            place(self.bus, I.timpani(I.m2f(root - 5), 0.05 + 0.1 * (t - a) / max(0.1, b - a), R, dur=0.6), t, 0.35)
        self.pad([root - 5, root + 2, root + 7, root + 10], a, b, 0.14, 550, 0.9)

    def still(self, a, b, root):
        self.pad([root + 7, root + 13], a, b, 0.08, 420, 0.05)


def limit(x, ceiling):
    c = dbg(ceiling)
    look, release = ns(0.003), np.exp(-1 / (0.08 * SR))
    g = np.minimum(1.0, c / np.maximum(np.abs(x).max(0), 1e-9))
    g = np.lib.stride_tricks.sliding_window_view(np.pad(g, (0, look), constant_values=1), look + 1).min(axis=1)
    out, cur = np.empty_like(g), 1.0
    for i, q in enumerate(g):
        cur = q if q < cur else q + (cur - q) * release
        out[i] = cur
    return x * out[None, :]


def main():
    if "--list" in sys.argv:
        return print("moods:   march tiptoe scurry warm tense still none\neffects:", " ".join(EFFECTS))
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    name = sys.argv[1]
    tl, sound, audio = timeline(name), script(name).get("sound", {}), out_dir(name) / "audio"
    n = int(tl["total"] / FPS * SR)
    shots = {sid: (a / FPS, b / FPS) for sid, a, b in tl["shots"]}

    voice, sr = read_wav(str(audio / "dialogue.wav"))
    voice = st(np.asarray(voice, float))[:, :n]
    voice = np.pad(voice, ((0, 0), (0, n - voice.shape[1])))
    level = integrated(voice)

    speaking = np.zeros(n)
    for _, a, b in tl["words"]:
        speaking[ns(max(0, a / FPS - 0.06)):ns(b / FPS + 0.1)] = 1
    ker = np.hanning(ns(0.3))
    speaking = np.convolve(speaking, ker / ker.sum(), "same")

    band = Band(n)
    for i, (sid, (a, b)) in enumerate(shots.items()):
        mood = sound.get("music", {}).get(sid, "warm")
        if mood == "none":
            continue
        if mood not in ("march", "tiptoe", "scurry", "warm", "tense", "still"):
            sys.exit(f"Unknown mood '{mood}' for shot '{sid}'")
        getattr(band, mood)(a, b, (43, 41, 48, 45)[i % 4])
    music = np.stack([lp(c - 0.55 * bp(c, 900, 4200), 7000) for c in band.bus])  # leave room for the voice
    if np.abs(music).max() > 1e-6:
        music = fades(norm_to(music * dbg(-DUCK * speaking)[None, :], level - MUSIC_UNDER, "integrated"), 0.01, 0.6)

    sfx = np.zeros((2, n))
    for e in sound.get("effects", []):
        if e["at"] not in shots or e["name"] not in EFFECTS:
            sys.exit(f"Unknown shot or effect in {e}")
        x = np.asarray(EFFECTS[e["name"]](), float)
        x = x if x.ndim == 1 else x.mean(0)
        x = x / max(1e-9, np.abs(x).max()) * dbg(level + 1 + e.get("db", 0))
        place(sfx, pan(x, e.get("pan", 0.0)), shots[e["at"]][0] + e.get("offset", 0.0), 1.0)
    sfx = sfx * dbg(-4.0 * speaking)[None, :]

    dry = voice + music + sfx
    dry = dry * dbg(-14.0 - integrated(dry))
    push, ceiling = 0.0, -1.7
    for _ in range(8):  # the limiter eats a little level, so push until the target is really met
        mix = limit(dry * dbg(push), ceiling)
        miss, over = -14.0 - integrated(mix), true_peak(mix) + 1.5
        if abs(miss) < 0.15 and over <= 0:
            break
        push += miss
        ceiling -= max(0.0, over)
    write_wav(str(audio / "mix.wav"), mix)
    under = level - integrated(music) if np.abs(music).max() > 1e-6 else float("nan")
    print(f"{integrated(mix):.1f} LUFS, peak {true_peak(mix):.1f} dB, range {lra(mix):.1f} LU, music {under:.0f} LU under the voice")


if __name__ == "__main__":
    main()
