"""Check every frame of the final video.   python3 tools/check.py <short>

Looks for: wrong size or length, black frames, missing captions, one-frame glitches, unplanned jumps, frozen picture, loudness.
"""
import re
import subprocess
import sys

import numpy as np

from captions import build
from common import FPS, need, out_dir, probe, timeline


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    name = sys.argv[1]
    video, tl = out_dir(name) / "final.mp4", timeline(name)
    w, h, n = probe(video)
    W, H, ff = 360, 640, need("ffmpeg")
    raw = subprocess.run([ff, "-v", "error", "-i", str(video), "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
    F = np.frombuffer(raw, np.uint8).reshape(-1, H, W)
    picture = np.concatenate([F[:, :int(H * .64)], F[:, int(H * .76):]], 1).astype(np.int16)
    d1 = np.array([0] + [np.abs(picture[i] - picture[i - 1]).mean() for i in range(1, n)])
    d2 = np.array([0, 0] + [np.abs(picture[i] - picture[i - 2]).mean() for i in range(2, n)])
    white = (F[:, int(H * .665):int(H * .735)] > 245).reshape(n, -1).sum(1).astype(float)
    cuts = {a for _, a, _ in tl["shots"][1:]}
    cues = build(tl)
    log = subprocess.run([ff, "-i", str(video), "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    log = log[log.rfind("Summary:"):]
    num = lambda key: float(re.search(key + r":\s+(-?[\d.]+)", log).group(1))
    loud, peak = num("I"), num("Peak")
    runs, start = [], None
    for i in range(1, n):
        if d1[i] < 0.02:
            start = i if start is None else start
        elif start is not None:
            if i - start >= 12: runs.append((start, i))
            start = None
    results = [
        ("size 1440x2560", (w, h) == (1440, 2560), f"{w}x{h}"),
        ("length", n == tl["total"], f"{n} frames, {n / FPS:.1f} s"),
        ("black frames", not (b := [i for i in range(n) if picture[i].mean() < 6]), b[:10]),
        ("caption timing", all(c["b"] - c["a"] >= 6 for c in cues) and all(x["b"] == y["a"] for x, y in zip(cues, cues[1:])), f"{len(cues)} captions"),
        ("missing captions", not (b := [i for i in range(1, n - 1) if white[i] < .25 * white[i - 1] and white[i] < .25 * white[i + 1]]), b[:10]),
        ("one-frame glitches", not (b := [i for i in range(1, n - 1) if min(d1[i], d1[i + 1]) > 1.2 and d2[i + 1] < .5 * min(d1[i], d1[i + 1])]), b[:10]),
        ("unplanned jumps", not (b := [i for i in range(1, n) if d1[i] > 14 and d1[i] > 3 * np.median(d1[max(1, i - 6):i + 7]) and i not in cuts]), b[:10]),
        ("frozen picture", not runs, runs[:5]),
        ("loudness", abs(loud + 14) <= 1 and peak <= -1, f"{loud} LUFS, peak {peak} dB"),
    ]
    for label, ok, note in results:
        print(f"{'ok   ' if ok else 'LOOK '} {label:20s} {note if note else ''}")
    bad = sum(not ok for _, ok, _ in results)
    print("All clear." if not bad else f"{bad} to look at. Open those frames: fast motion can trigger a false alarm.")


if __name__ == "__main__":
    main()
