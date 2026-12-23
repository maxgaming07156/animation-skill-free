"""Contact sheet: first, middle and last still of every shot, labelled.   python3 tools/sheet.py <short>"""
import sys

from PIL import Image, ImageDraw

from common import ROOT, out_dir, timeline


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    name = sys.argv[1]
    out, shots = out_dir(name), timeline(name)["shots"]
    w, h, cols = 216, 384, 3
    rows = -(-len(shots) // cols)
    sheet = Image.new("RGB", (cols * (3 * w + 12), rows * (h + 12)), "#111")
    for i, (sid, a, b) in enumerate(shots):
        x0, y0 = i % cols * (3 * w + 12), i // cols * (h + 12)
        for k, f in enumerate((a + 2, (a + b) // 2, b - 2)):
            path = out / "stills" / f"{f:05d}.jpg"
            if not path.exists():
                sys.exit(f"Missing still {f}. Run: node tools/stills.mjs {name}")
            sheet.paste(Image.open(path).resize((w, h)), (x0 + k * w, y0))
        ImageDraw.Draw(sheet).text((x0 + 6, y0 + 6), f"{sid}  {a}-{b}", fill="yellow", stroke_width=2, stroke_fill="black")
    sheet.save(out / "sheet.jpg", quality=90)
    print((out / "sheet.jpg").relative_to(ROOT))


if __name__ == "__main__":
    main()
