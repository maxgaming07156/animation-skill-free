"""Build the on-screen captions from timeline.json (same rules as src/engine/captions.ts)."""
import re

MIN_FRAMES, MAX_CHARS = 6, 16


def build(timeline):
    total = timeline["total"]
    clean = lambda t: re.sub(r"[.,?!:;…]+$", "", re.sub(r"[“”\"]", "", t))
    w = [[clean(t), a, e] for t, a, e in timeline["words"] if clean(t)]
    for i in range(1, len(w)):
        if w[i][1] <= w[i - 1][1]:
            w[i][1] = w[i - 1][1] + 1
    k = 0
    while k < len(w):
        length = (w[k + 1][1] if k + 1 < len(w) else total) - w[k][1]
        if length >= MIN_FRAMES or len(w) == 1:
            k += 1
            continue
        nxt = w[k + 1] if k + 1 < len(w) else None
        if nxt and (k == 0 or len(f"{w[k][0]} {nxt[0]}") <= MAX_CHARS):
            w[k:k + 2] = [[f"{w[k][0]} {nxt[0]}", w[k][1], nxt[2]]]
        else:
            w[k - 1:k + 1] = [[f"{w[k - 1][0]} {w[k][0]}", w[k - 1][1], w[k][2]]]
            k -= 1
    return [{"text": t.upper(), "a": a if i else 0, "b": w[i + 1][1] if i + 1 < len(w) else total,
             "pop": i == 0 or a - w[i - 1][2] >= 10} for i, (t, a, e) in enumerate(w)]
