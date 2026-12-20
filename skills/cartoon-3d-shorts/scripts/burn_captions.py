"""Burn captions into a rendered short, frame-exact, so they can never flicker.

Why: Chrome sometimes drops the HTML caption layer from a frame of a Remotion *video* render (stills are fine). In
Karánsebes and Acoustic Kitty that left ~70 one-frame blanks, which read as flicker. So render the picture with
captions off (--props '{"captions":false}') and burn the cues here: every frame gets its caption, painted by PIL.

Style matches the in-browser captions: Avenir Next Heavy, white, black outline (~0.26 % of height outside the glyph),
soft drop shadow, centred at 70 % of the height, scale pop 1.13 -> 1.0 over 4 frames only on cues marked pop.

usage: python3 scripts/burn_captions.py <video_nocap.mp4> <captions.json> <audio.wav> <out.mp4> [--crf 16]
captions.json = {"fps": 30, "cues": [{"a": f0, "b": f1, "text": "...", "pop": bool}, ...]}
"""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FFMPEG = "/opt/homebrew/bin/ffmpeg"
# 16:9 long-form: --y 0.88 --size 0.062 (defaults = vertical shorts)
opt = lambda k, d: float(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
CAP_Y, CAP_SIZE, CAP_POP = opt("--y", 0.70), opt("--size", 0.047), opt("--pop", 1.13)
FONT = ("/System/Library/Fonts/Avenir Next.ttc", 8)  # Heavy


def probe(path):
    out = subprocess.run(["/opt/homebrew/bin/ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets",
                          "-show_entries", "stream=width,height,nb_read_packets", "-of", "csv=p=0", path],
                         capture_output=True, text=True, check=True).stdout.strip().split(",")
    return int(out[0]), int(out[1]), int(out[2])


def caption_layer(text, W, H, scale=1.0):
    """RGBA layer the size of the caption band; returns (image, top y in frame)"""
    size = round(H * CAP_SIZE * scale)
    font = ImageFont.truetype(FONT[0], size, index=FONT[1])
    stroke = max(2, round(H * 0.0052 * (CAP_SIZE / 0.047) * scale / 2))
    band_h = round(size * 2.2)
    y0 = round(H * CAP_Y - band_h / 2)
    img = Image.new("RGBA", (W, band_h), (0, 0, 0, 0))
    # soft shadow: the outlined text in black, offset down, blurred
    sh = Image.new("RGBA", (W, band_h), (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((W / 2, band_h / 2 + H * 0.0031), text, font=font, anchor="mm", fill=(0, 0, 0, 140),
                            stroke_width=stroke, stroke_fill=(0, 0, 0, 140))
    sh = sh.filter(ImageFilter.GaussianBlur(H * 0.0031))
    img.alpha_composite(sh)
    ImageDraw.Draw(img).text((W / 2, band_h / 2), text, font=font, anchor="mm", fill=(255, 255, 255, 255),
                             stroke_width=stroke, stroke_fill=(0, 0, 0, 255))
    return img, y0


def main():
    src, cap_path, audio, out = sys.argv[1:5]
    crf = sys.argv[sys.argv.index("--crf") + 1] if "--crf" in sys.argv else "16"
    W, H, n = probe(src)
    cues = json.load(open(cap_path))["cues"]
    cue_at = [None] * n
    for c in cues:
        for f in range(max(0, c["a"]), min(n, c["b"])):
            cue_at[f] = c
    missing = [f for f in range(n) if cue_at[f] is None]
    if missing:
        print(f"warning: {len(missing)} frames have no cue (first {missing[:5]})")
    cache = {}

    def layer(c, f):
        k = min(4, f - c["a"]) if c["pop"] else 4
        key = (c["text"], k)
        if key not in cache:
            s = CAP_POP + (1.0 - CAP_POP) * (k / 4)
            img, y0 = caption_layer(c["text"], W, H, s)
            a = np.asarray(img, dtype=np.float32) / 255.0
            cache[key] = (a[..., :3], a[..., 3:4], y0)
        return cache[key]

    dec = subprocess.Popen([FFMPEG, "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen([FFMPEG, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30",
                            "-i", "-", "-i", audio, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264", "-crf", crf,
                            "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest",
                            "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    fb = W * H * 3
    for f in range(n):
        buf = dec.stdout.read(fb)
        if len(buf) < fb:
            break
        fr = np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32) / 255.0
        c = cue_at[f]
        if c is not None:
            rgb, al, y0 = layer(c, f)
            h = rgb.shape[0]
            seg = fr[y0:y0 + h]
            fr[y0:y0 + h] = rgb * al + seg * (1 - al)
        enc.stdin.write((fr * 255 + 0.5).astype(np.uint8).tobytes())
        if f % 300 == 0:
            print(f"frame {f}/{n}", flush=True)
    enc.stdin.close(); enc.wait(); dec.wait()
    print("wrote", out)


if __name__ == "__main__":
    main()
