"""Paint the captions onto the finished picture and add the sound.

  python3 tools/burn.py <short>

picture.mp4 + timeline.json + audio/mix.wav -> out/<short>/final.mp4
Captions are painted here, not in the browser: a browser render can drop them from single frames, which looks like flicker.
"""
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from captions import build
from common import FPS, ROOT, need, out_dir, probe, timeline

FONT = ROOT / "assets" / "Montserrat-ExtraBold.ttf"
CENTER, SIZE, POP = 0.70, 0.045, 1.13  # height in frame, text size, first-word pop
MAX_WIDTH = 0.86


def layer(text, w, h, scale):
    size = h * SIZE * scale
    font = ImageFont.truetype(str(FONT), round(size))
    wide = font.getlength(text)
    if wide > w * MAX_WIDTH:
        size *= w * MAX_WIDTH / wide
        font = ImageFont.truetype(str(FONT), round(size))
    stroke, band = max(2, round(size * 0.055)), round(h * SIZE * 2.4)
    img = Image.new("RGBA", (w, band))
    shadow = Image.new("RGBA", (w, band))
    ImageDraw.Draw(shadow).text((w / 2, band / 2 + h * 0.003), text, font=font, anchor="mm", fill=(0, 0, 0, 140), stroke_width=stroke, stroke_fill=(0, 0, 0, 140))
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(h * 0.003)))
    ImageDraw.Draw(img).text((w / 2, band / 2), text, font=font, anchor="mm", fill="white", stroke_width=stroke, stroke_fill="black")
    a = np.asarray(img, np.float32) / 255
    return a[..., :3] * 255, a[..., 3:], round(h * CENTER - band / 2)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    name = sys.argv[1]
    out, tl = out_dir(name), timeline(name)
    src, audio = out / "picture.mp4", out / "audio" / "mix.wav"
    for f in (src, audio):
        if not f.exists():
            sys.exit(f"Missing {f.relative_to(ROOT)}")
    w, h, n = probe(src)
    if n != tl["total"]:
        sys.exit(f"The picture has {n} frames but the timeline has {tl['total']}. Render again.")
    cue_at = [c for c in build(tl) for _ in range(c["b"] - c["a"])]
    ff, cache = need("ffmpeg"), {}
    dec = subprocess.Popen([ff, "-v", "error", "-i", str(src), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen([ff, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", "-i", str(audio),
                            "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p",
                            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(out / "final.mp4")], stdin=subprocess.PIPE)
    for f in range(n):
        frame = np.frombuffer(dec.stdout.read(w * h * 3), np.uint8).reshape(h, w, 3).copy()
        c = cue_at[f]
        step = min(4, f - c["a"]) if c["pop"] else 4
        key = (c["text"], step)
        if key not in cache:
            cache[key] = layer(c["text"], w, h, POP + (1 - POP) * step / 4)
        rgb, alpha, y = cache[key]
        band = frame[y:y + len(rgb)]
        band[:] = (rgb * alpha + band * (1 - alpha) + 0.5).astype(np.uint8)
        enc.stdin.write(frame.tobytes())
    enc.stdin.close()
    dec.wait()
    if enc.wait():
        sys.exit("FFmpeg could not write the video.")
    print(f"wrote {(out / 'final.mp4').relative_to(ROOT)}")


if __name__ == "__main__":
    main()
