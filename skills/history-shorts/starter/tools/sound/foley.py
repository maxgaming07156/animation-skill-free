"""Layered foley for the shorts: every hit = transient + body + tail, randomised per call, then placed in a room.
Mono arrays at 48 kHz, peak about 1."""
import numpy as np
from .dsp import SR, ns, lp, hp, bp, fades, make_ir, convolve_st, st, pan
from . import effects as G
PI2 = 2 * np.pi
tt = lambda d: np.arange(ns(d)) / SR
nz = lambda r, d: r.standard_normal(ns(d))
def pk(x, p=1.0): return x * p / max(1e-9, np.abs(x).max())
def mixin(d, *parts):
    o = np.zeros(ns(d))
    for x, t, g in parts:
        a = ns(max(0, t)); x = x[:max(0, len(o) - a)]; o[a:a + len(x)] += x * g
    return o
def slow(n, r, hz):  # smooth random 0..1 modulation
    k = max(4, int(n / SR * hz) + 3); return np.interp(np.arange(n) / SR * hz, np.arange(k), r.random(k))
def modes(d, f0, table, r, det=0.012):
    t = tt(d); return sum(a * np.sin(PI2 * f0 * m * (1 + r.normal(0, det)) * t + r.random() * 6) * np.exp(-t / tau) for m, a, tau in table)
def grains(d, r, rate, lo, hi, tau=(0.002, 0.012), env=None):
    """thousands of tiny filtered ticks: gravel, paper, spray, crackle"""
    n = ns(d); o = np.zeros(n + ns(0.1)); k = max(1, int(rate * d)); ts = np.sort(r.random(k)) * d
    for q in ts:
        g = 1 if env is None else env(q / d)
        if r.random() > g: continue
        tau_ = r.uniform(*tau); m = ns(tau_ * 5); f = np.exp(r.uniform(np.log(lo), np.log(hi))); t = np.arange(m) / SR; a = int(q * SR)
        o[a:a + m] += (np.sin(PI2 * f * t + r.random() * 6) * 0.6 + r.standard_normal(m) * 0.4) * np.exp(-t / tau_) * r.random() ** 2 * g
    return o[:n]
def thud(r, f=80, d=0.35, tau=0.07, click=0.4):
    t = tt(d); b = np.sin(PI2 * np.cumsum(f * (1 + 1.2 * np.exp(-t / 0.018))) / SR) * np.exp(-t / tau); return pk(b + click * bp(nz(r, d), 250, 2200) * np.exp(-t / 0.012))
def pick_hit(r):
    """iron on earth and stone: knock, short metal ring, loose dirt falling"""
    f = r.uniform(1750, 2500); m = modes(0.35, f, [(1, .5, .05), (1.52, .35, .035), (2.71, .3, .02)], r); c = bp(nz(r, 0.08), 900, 7000) * np.exp(-tt(0.08) / 0.008)
    return pk(mixin(0.75, (pk(m), 0, .33), (pk(c), 0, .6), (thud(r, r.uniform(95, 130), .25, .045), 0, .75), (pk(grains(.55, r, 260, 500, 5000, env=lambda u: (1 - u) ** 2)), .07, .32)))
def paper(r, d=0.9):
    """stiff parchment unrolling: crackle clusters over a soft slide"""
    t = tt(d); c = grains(d, r, 900, 1200, 8000, (0.0006, 0.004), env=lambda u: 0.25 + 0.75 * abs(np.sin(u * 9 + 1)) * (1 - u * .5)); s = bp(nz(r, d), 1500, 6500) * slow(len(t), r, 14) ** 2 * np.sin(np.pi * np.clip(t / d, 0, 1))
    return fades(pk(pk(c) + .45 * pk(s)), .01, .08)
def coin(r, f=None, d=0.5): f = f or r.uniform(3300, 4700); return pk(modes(d, f, [(1, .5, .13), (1.47, .45, .10), (2.09, .3, .06), (2.56, .25, .04)], r) + .5 * np.pad(hp(nz(r, .01), 3000) * np.hanning(ns(.01)), (0, ns(d) - ns(.01))))
def coins(r, n=6, d=1.0):
    p = []; t = 0
    for i in range(n): p.append((coin(r), t, r.uniform(.35, 1))); p.append((coin(r, d=.2), t + r.uniform(.05, .09), .25)); t += r.uniform(.05, .14)
    return pk(mixin(d, *p))
def gold_ting(r): return fades(pk(modes(1.8, 1560, [(1, .5, .7), (2.32, .35, .45), (3.9, .2, .25), (5.6, .12, .12)], r, .003)), .004, .3)
def clang(r, shake=12.9, d=1.1):
    """steel blade stopping dead on baked mud, handle quivering at the same rate as the picture"""
    t = tt(d); m = modes(d, 640, [(1, .6, .30), (2.41, .5, .24), (3.86, .4, .16), (6.3, .3, .08), (8.9, .2, .04)], r); m = m * (1 + .75 * np.sin(PI2 * shake * t) * np.exp(-t / .35)); w = np.sin(PI2 * 190 * t * (1 + .015 * np.sin(PI2 * shake * t))) * np.exp(-t / .28) * (.5 + .5 * np.sin(PI2 * shake * t))
    return pk(mixin(d, (pk(m), 0, .75), (pk(w), .02, .35), (thud(r, 120, .3, .04, .8), 0, .9), (pk(grains(.6, r, 220, 700, 6000, env=lambda u: (1 - u) ** 2)), .05, .3)))
def squelch(r, d=0.45):
    t = tt(d); f = 160 + 420 * np.exp(-t / .05) + 260 * np.clip((t - .16) / .15, 0, 1); b = np.sin(PI2 * np.cumsum(f) / SR) * (np.exp(-t / .06) + .5 * np.exp(-((t - .24) / .05) ** 2)); s = bp(nz(r, d), 300, 2600) * (np.exp(-t / .05) + .7 * np.exp(-((t - .25) / .06) ** 2)) * (.3 + slow(len(t), r, 70))
    return pk(mixin(d, (pk(b), 0, .4), (pk(s), 0, .7), (thud(r, 75, .3, .05), 0, .8), (pk(G.bubbles(.3, r, 30, 250, 900)), .12, .3)))
def plunk(r, deep=True):
    """gold dropping through water, heard from below: dull knock, then its bubble trail"""
    b = pk(G.bubbles(1.0, r, 26, 260, 1300)[:ns(1.0)]) * np.interp(tt(1.0), [0, .08, 1], [1, .8, 0]); x = mixin(1.1, (thud(r, r.uniform(110, 180), .3, .07, .5), 0, 1), (b, .03, .5)); return pk(lp(x, 1500 if deep else 5000))
def flood(r, d, hit=0.0):
    """dam break: rock cracks and boulders, then sub rumble + roar + spray that come closer"""
    t = tt(d); u = t / d; near = .25 + .75 * u ** 1.3
    rum = pk(bp(nz(r, d), 32, 130)) * (.6 + .4 * slow(len(t), r, 7)); roar = pk(bp(nz(r, d), 180, 1700)) * (.45 + .55 * slow(len(t), r, 11)); spray = pk(bp(nz(r, d), 2200, 9500)) * (.35 + .65 * slow(len(t), r, 19)) * u; dr = pk(grains(d, r, 700, 700, 5200, (.002, .01), env=lambda q: .2 + .8 * q))
    w = (rum * .9 + roar * .8 + spray * .42 + dr * .28) * near; p = [(fades(w, .05, .06), 0, 1)] + [(thud(r, r.uniform(45, 80), .5, .12, .7), hit + i * .11 + r.random() * .05, .8) for i in range(5)] + [(pk(G.wood_crack(r)), hit + .02, .5), (pk(G.wood_crack(r)), hit + .2, .35)]
    return pk(mixin(d, *p))
def stream(r, d):
    t = tt(d); return pk(pk(G.bubbles(d, r, 55, 380, 2600)[:len(t)]) * .7 + pk(bp(nz(r, d), 350, 2400)) * .30 * (.4 + .6 * slow(len(t), r, 9)) + pk(grains(d, r, 200, 900, 4000, (.003, .012))) * .3)
def chuff(r, gain=1.0):
    d = .34; t = tt(d); e = (1 - np.exp(-t / .006)) * np.exp(-t / .075); x = bp(nz(r, d), 170, 1300) + .55 * bp(nz(r, d), 1500, 6000) * np.exp(-t / .03); return pk(mixin(d, (pk(x * e), 0, .9), (thud(r, 68, .25, .05, .2), 0, .6))) * gain
def clank(r): return pk(mixin(.3, (pk(modes(.3, r.uniform(520, 640), [(1, .5, .05), (2.7, .5, .04), (4.4, .3, .02)], r)), 0, .7), (thud(r, 150, .15, .02, .9), 0, .5)))
def hiss(r, d=1.0): t = tt(d); return fades(pk(bp(nz(r, d), 2200, 9000)) * np.exp(-t / (d * .4)), .03, .2)
def drip(r): d = .16; t = tt(d); f = r.uniform(900, 1500); return pk(np.sin(PI2 * np.cumsum(f * (1 + 1.1 * (t / d) ** 1.5)) / SR) * np.exp(-t / .022))
def squeak(r, d=.28): t = tt(d); f = 1350 + 260 * np.sin(np.pi * t / d); return pk(np.sin(PI2 * np.cumsum(f) / SR + 1.8 * np.sin(PI2 * np.cumsum(f * .5) / SR)) * np.sin(np.pi * t / d) ** 2 * (.6 + .4 * slow(len(t), r, 60)))
def step(r, kind="earth"): return pk(mixin(.3, (thud(r, 95, .2, .03, .5), 0, .7), (pk(grains(.18, r, 500 if kind == "earth" else 260, 500, 4200, env=lambda u: 1 - u)), .015, .5)))
def puff(r, d=.5): t = tt(d); return fades(pk(bp(nz(r, d), 500, 3800) * np.sin(np.pi * t / d) ** 1.5 * (.7 + .3 * slow(len(t), r, 18))), .02, .05)
def swish(r, d=.7, lo=250, hi=1500):
    t = tt(d); x = np.zeros(len(t)); n = nz(r, d)
    for k in range(6): c = lo * (hi / lo) ** (k / 5); x += bp(n, c * .8, c * 1.25) * np.exp(-((t / d - (.15 + .13 * k)) / .16) ** 2)
    return fades(pk(x), .02, .08)
def clatter(r):
    p = []; t = 0; g = 1.0
    for i in range(6): p += [(pk(modes(.4, r.uniform(560, 760), [(1, .5, .09), (2.4, .5, .07), (3.9, .4, .05), (6.2, .2, .03)], r)), t, .7 * g), (thud(r, r.uniform(130, 200), .15, .03, .9), t, .6 * g)]; t += .20 * .72 ** i; g *= .72
    return pk(mixin(1.3, *p))
# ---- rooms
_IR = {}
ROOM = {"office": (.42, 5, .7), "cave": (1.7, 9, .65), "trench": (.55, 11, .8), "open": (.25, 3, .9)}
def room(x, kind, wet=.25):
    """dry + convolution room; 'crater' = far, dark echoes off the rim"""
    x = st(x); pad = ns(2.2); x = np.pad(x, ((0, 0), (0, pad)))
    if kind == "crater":
        o = x.copy()
        for dl, g, c, p in ((.23, .30, 2600, -.4), (.41, .20, 1900, .45), (.66, .11, 1300, -.2)):
            e = np.stack([lp(x[0], c), lp(x[1], c)]) * g * wet / .25; k = ns(dl); o[0, k:] += e[0, :-k] * (1 - p); o[1, k:] += e[1, :-k] * (1 + p)
        return o
    rt, seed, hf = ROOM[kind]
    if kind not in _IR: _IR[kind] = make_ir(rt, seed, hf=hf)
    w = np.asarray(convolve_st(x, _IR[kind]))[:, :x.shape[1]]; w = w * np.sqrt((x ** 2).mean() / max(1e-12, (w ** 2).mean())); return x + w * wet
