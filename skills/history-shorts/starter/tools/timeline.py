"""Turn the recordings into the edit: finds every word, trims dead air, places character lines, sets the cuts.

  python3 tools/timeline.py <short>

Reads  out/<short>/audio/narrator.wav and line_*.wav (from voice.py, or your own)
Writes out/<short>/audio/dialogue.wav and src/shorts/<short>/timeline.json
Speech is never sped up. Only silence longer than MAX_PAUSE inside a sentence group is shortened.
"""
import difflib
import re
import sys

import numpy as np
from scipy.signal import resample_poly

from common import FPS, SR, out_dir, save, script, short_dir
from sound.dsp import integrated, read_wav, write_wav

MAX_PAUSE = 0.42   # seconds of silence allowed inside one segment
KEEP_PAUSE = 0.26  # what a longer silence is cut down to
TAIL = 1.6         # picture after the last word
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())


def read(path):
    x, sr = read_wav(str(path))
    x = np.atleast_2d(np.asarray(x, dtype=float)).mean(0)
    return x if sr == SR else resample_poly(x, SR, sr)


def hear(model, x):
    segs, _ = model.transcribe(resample_poly(x, 1, SR // 16000).astype(np.float32), word_timestamps=True, beam_size=5)
    return [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]


def align(tokens, heard, length):
    """Give every scripted word a time. Spelling comes from the script, timing from the recording."""
    a, b = [norm(t) for t in tokens], [norm(h[0]) for h in heard]
    times = [None] * len(tokens)
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                times[i1 + k] = heard[j1 + k][1:]
        elif op == "replace":
            start, end = heard[j1][1], heard[j2 - 1][2]
            size = np.cumsum([0] + [len(t) + 1 for t in a[i1:i2]]) / sum(len(t) + 1 for t in a[i1:i2])
            for k in range(i2 - i1):
                times[i1 + k] = (start + (end - start) * size[k], start + (end - start) * size[k + 1])
    missing = [tokens[i] for i, t in enumerate(times) if t is None]
    for i, t in enumerate(times):
        if t is None:
            before = times[i - 1][1] if i else 0.0
            after = next((q[0] for q in times[i + 1:] if q), length)
            times[i] = (before, min(after, before + 0.2))
    if len(missing) > max(2, 0.1 * len(tokens)):
        sys.exit(f"The recording does not match the script. Not heard: {' '.join(missing[:20])}")
    if missing:
        print("  not clearly heard:", " ".join(missing))
    return times


def loudness_env(x):
    n = SR // 100
    k = len(x) // n
    return np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1))


def span(env, start, end, lo, hi):
    """Widen a word span to where the sound really starts and stops, without entering the neighbours."""
    a, b = int(start * 100), min(len(env) - 1, int(end * 100))
    while a > lo * 100 and env[max(0, a - 3):a + 1].max() > 0.008:
        a -= 1
    while b < min(len(env) - 4, hi * 100) and env[b:b + 4].max() > 0.008:
        b += 1
    return max(lo, a / 100 - 0.01), min(hi, b / 100 + 0.04)


def fade(x, n=480):
    x = x.copy()
    n = min(n, len(x) // 2)
    x[:n] *= np.linspace(0, 1, n)
    x[-n:] *= np.linspace(1, 0, n)
    return x


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    from faster_whisper import WhisperModel
    name = sys.argv[1]
    s, audio = script(name), out_dir(name) / "audio"
    model = WhisperModel("small.en", compute_type="int8")
    segs = s["segments"]
    nar = read(audio / "narrator.wav") if any(g["who"] == "narrator" for g in segs) else np.zeros(SR)
    level = integrated(np.stack([nar, nar]))
    tokens = [w for g in segs if g["who"] == "narrator" for w in g["text"].split()]
    times, env, cursor = align(tokens, hear(model, nar), len(nar) / SR), loudness_env(nar), 0

    pieces, words, shots, lines, t = [], [], [], [], 0.1
    for i, g in enumerate(segs):
        toks = g["text"].split()
        t += g.get("gap", 0.4) if i else 0
        first = t
        if g["who"] == "narrator":
            src, e, tm = nar, env, times[cursor:cursor + len(toks)]
            lo = times[cursor - 1][1] if cursor else 0.0
            cursor += len(toks)
            hi = times[cursor][0] if cursor < len(times) else len(nar) / SR
        else:
            src = read(audio / f"line_{i:02d}_{g['who']}.wav")
            src = src * 10 ** ((level + 1 - integrated(np.stack([src, src]))) / 20)
            src *= min(1, 0.98 / max(1e-9, np.abs(src).max()))
            e, tm, lo, hi = loudness_env(src), align(toks, hear(model, src), len(src) / SR), 0.0, len(src) / SR
        # split where the speaker pauses too long, then rejoin with a short natural breath
        start = 0
        for k in range(1, len(toks) + 1):
            if k < len(toks) and tm[k][0] - tm[k - 1][1] <= MAX_PAUSE:
                continue
            a, b = span(e, tm[start][0], tm[k - 1][1], tm[start - 1][1] if start else lo, tm[k][0] if k < len(toks) else hi)
            pieces.append((t, fade(src[int(a * SR):int(b * SR)])))
            words += [[toks[j], t + max(0, tm[j][0] - a), t + tm[j][1] - a] for j in range(start, k)]
            t += b - a + (KEEP_PAUSE if k < len(toks) else 0)
            start = k
        if g["who"] != "narrator":
            lines.append({"who": g["who"], "a": round(first * FPS), "b": round(t * FPS)})
        if not shots or shots[-1][0] != g["shot"]:
            shots.append([g["shot"], max(0, round(first * FPS) - 2) if shots else 0])  # cut 2 frames before the word

    ids = [x[0] for x in shots]
    if len(ids) != len(set(ids)):
        sys.exit("Shot names must be unique: use a new name when a place comes back.")
    total = round((t + TAIL) * FPS)
    mix = np.zeros(int(total / FPS * SR) + SR)
    for at, x in pieces:
        k = int(at * SR)
        mix[k:k + len(x)] += x
    write_wav(str(audio / "dialogue.wav"), np.stack([mix, mix])[:, :int(total / FPS * SR)])
    save(short_dir(name) / "timeline.json", {
        "total": total,
        "words": [[w, round(a * FPS), round(b * FPS)] for w, a, b in words],
        "shots": [[sid, a, shots[i + 1][1] if i + 1 < len(shots) else total] for i, (sid, a) in enumerate(shots)],
        "lines": lines,
    })
    for i, (sid, a) in enumerate(shots):
        b = shots[i + 1][1] if i + 1 < len(shots) else total
        print(f"{sid:12s} {(b - a) / FPS:5.2f}s  {' '.join(w for w, x, _ in words if a <= round(x * FPS) < b)}")
    print(f"{total / FPS:.1f} s, {len(words)} words, {len(words) / (total / FPS):.1f} words/s")


if __name__ == "__main__":
    main()
