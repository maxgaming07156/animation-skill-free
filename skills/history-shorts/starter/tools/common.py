"""Paths and small helpers shared by the Python tools."""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FPS = 30
SR = 48000


def need(program):
    path = shutil.which(program)
    if not path:
        sys.exit(f"{program} is not installed. Install FFmpeg first: https://ffmpeg.org/download.html")
    return path


def short_dir(name):
    d = ROOT / "src" / "shorts" / name
    if not (d / "script.json").exists():
        sys.exit(f"No short called '{name}'. Expected {d.relative_to(ROOT)}/script.json")
    return d


def out_dir(name):
    d = ROOT / "out" / name
    (d / "audio").mkdir(parents=True, exist_ok=True)
    return d


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save(path, data):
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def script(name):
    return load(short_dir(name) / "script.json")


def timeline(name):
    path = short_dir(name) / "timeline.json"
    return load(path) if path.exists() else sys.exit("No timeline.json yet. Run tools/timeline.py first.")


def env(key):
    if os.environ.get(key):
        return os.environ[key].strip()
    path = ROOT / ".env"
    for line in path.read_text().splitlines() if path.exists() else []:
        if line.startswith(key + "="):
            return line.split("=", 1)[1].strip().strip("\"'")
    return ""


def to_wav(src, dst):
    """Any audio file -> 48 kHz mono WAV."""
    subprocess.run([need("ffmpeg"), "-y", "-v", "error", "-i", str(src), "-ac", "1", "-ar", str(SR), str(dst)], check=True)


def probe(video):
    r = subprocess.run([need("ffprobe"), "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                        "stream=width,height,nb_read_packets", "-of", "csv=p=0", str(video)], capture_output=True, text=True, check=True)
    w, h, n = r.stdout.strip().split(",")[:3]
    return int(w), int(h), int(n)
