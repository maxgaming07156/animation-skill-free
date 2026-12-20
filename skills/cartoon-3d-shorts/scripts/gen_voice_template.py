#!/usr/bin/env python3
"""Generate narration.wav via Gemini TTS and word timestamps via faster-whisper."""
import base64, json, os, re, ssl, subprocess, sys, urllib.error, urllib.request, wave
from pathlib import Path

try:
    import certifi
    SSL_CTX = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    SSL_CTX = ssl.create_default_context(cafile="/etc/ssl/cert.pem")

HERE = Path(__file__).resolve().parent
PROJ = HERE.parent
ROOT = PROJ.parent.parent
FFMPEG = "/opt/homebrew/bin/ffmpeg"
API = "https://generativelanguage.googleapis.com/v1beta"
MODELS = ["gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"]
VOICE = "Charon"

STYLE = (
    "You are an energetic, casual, slightly cheeky American male storyteller in your thirties "
    "telling a friend an absurd true history story. Brisk, engaging natural pace (about 210 words "
    "in 58 to 62 seconds) with crisp short pauses, never sleepy or robotic. Land the comedic "
    "beats dryly. Speak only the transcript text, exactly as written."
)

TEXT = (
    "In 1859, the United States and the British Empire nearly went to war... over a pig.\n\n"
    "It happened on San Juan Island, a tiny patch of land both countries claimed as their own.\n\n"
    "One sunny morning, an American farmer named Lyman Cutlar stepped outside and caught a huge black pig digging up his potatoes.\n\n"
    "It belonged to Charles Griffin, a local British official. Cutlar had warned him before. This time, he grabbed his rifle... and shot the pig.\n\n"
    "Feeling bad, Cutlar offered ten dollars to pay for it. Griffin was furious. He demanded a hundred dollars, and threatened to have the British arrest him.\n\n"
    "So the American settlers panicked and called the U.S. Army. Captain George Pickett landed with sixty-six soldiers, built a camp, and aimed cannons at the sea.\n\n"
    "Britain wasn't amused. Within weeks, five Royal Navy warships sailed into the harbor, packing seventy cannons and two thousand men. The Americans rushed in four hundred more troops.\n\n"
    "The British governor ordered an immediate attack.\n\n"
    "Luckily, Admiral Robert Baynes took one look at the standoff and refused, saying he wouldn't start a war between two great nations over a squabble about a pig.\n\n"
    "Both sides cooled off and shared the island for twelve years. Total casualties of the Pig War? Zero humans... and one very unlucky pig."
)

def load_key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"].strip()
    env = ROOT / ".env"
    for line in env.read_text().splitlines():
        if line.startswith("GEMINI_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"')
    sys.exit("No GEMINI_API_KEY")

def gen_tts(out_wav: Path):
    if out_wav.exists() and out_wav.stat().st_size > 10000:
        print("narration.wav already exists, skipping TTS")
        return
    key = load_key()
    prompt = f"### DIRECTOR'S NOTES\n{STYLE}\n\n#### TRANSCRIPT\n{TEXT}"
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}},
        },
    }
    res = None
    for model in MODELS:
        try:
            print(f"Calling {model} ({VOICE})...", flush=True)
            req = urllib.request.Request(
                f"{API}/models/{model}:generateContent",
                data=json.dumps(body).encode(),
                headers={"Content-Type": "application/json", "x-goog-api-key": key},
            )
            with urllib.request.urlopen(req, timeout=180, context=SSL_CTX) as r:
                res = json.load(r)
            parts = res.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            audio = [p["inlineData"] for p in parts if "inlineData" in p]
            if audio:
                part = audio[0]
                break
        except Exception as e:
            print(f"  {model} failed: {e}", flush=True)
    else:
        sys.exit("All TTS models failed")

    rate = int(re.search(r"rate=(\d+)", part.get("mimeType", "")).group(1)) if "rate=" in part.get("mimeType", "") else 24000
    raw = out_wav.with_suffix(".raw.wav")
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes(base64.b64decode(part["data"]))
    # Trim leading/trailing silence slightly and convert to 48kHz mono
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(raw), "-ar", "48000", "-ac", "1", str(out_wav)], check=True)
    raw.unlink()
    with wave.open(str(out_wav)) as w:
        dur = w.getnframes() / w.getframerate()
        print(f"Wrote {out_wav} ({dur:.2f}s, {round(dur*30)} frames @ 30fps)", flush=True)

def trim_long_pauses(wav_path: Path):
    """Tighten only dead-air pauses > 0.42s down to 0.16s (never speeds up speech!)."""
    import numpy as np
    with wave.open(str(wav_path)) as wf:
        sr = wf.getframerate()
        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    # Compute 20ms RMS
    win = int(sr * 0.02)
    n_win = len(pcm) // win
    rms = np.sqrt(np.mean(pcm[:n_win * win].reshape(n_win, win) ** 2, axis=1))
    thresh = 0.012
    silent = rms < thresh
    # Trim leading/trailing silence to 0.06s / 0.25s, internal pauses > 21 frames (0.42s) -> 8 frames (0.16s)
    keep = np.ones(n_win, dtype=bool)
    i = 0
    while i < n_win:
        if silent[i]:
            j = i
            while j < n_win and silent[j]:
                j += 1
            length = j - i
            if i == 0 and length > 3:
                keep[0:j - 3] = False
            elif j == n_win and length > 12:
                keep[i + 12:j] = False
            elif length > 21:
                keep[i + 4:j - 4] = False
            i = j
        else:
            i += 1
    chunks = [pcm[k * win:(k + 1) * win] for k in range(n_win) if keep[k]]
    out = np.concatenate(chunks)
    out_i16 = np.clip(out * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr)
        wf.writeframes(out_i16.tobytes())
    print(f"Trimmed dead pauses: {len(pcm)/sr:.2f}s -> {len(out)/sr:.2f}s ({round(len(out)/sr*30)} frames)", flush=True)


def transcribe(wav_path: Path):
    import numpy as np
    from scipy.signal import resample_poly
    from faster_whisper import WhisperModel
    trim_long_pauses(wav_path)
    with wave.open(str(wav_path)) as wf:
        sr = wf.getframerate()
        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        dur = round(len(pcm) / sr, 3)
    # Resample 48kHz -> 16kHz directly (avoids PyAV metadata_errors incompatibility)
    audio_16k = resample_poly(pcm, 1, 3).astype(np.float32) if sr == 48000 else pcm
    print("Transcribing with faster-whisper...", flush=True)
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    segments, info = model.transcribe(audio_16k, word_timestamps=True, initial_prompt=TEXT)
    words = []
    for seg in segments:
        for w in (seg.words or []):
            t = w.word.strip()
            if not t:
                continue
            words.append({"w": t, "s": round(float(w.start), 3), "e": round(float(w.end), 3)})
    out = {"duration": dur, "words": words}
    (HERE / "words.json").write_text(json.dumps(out, indent=2))
    print(f"Wrote words.json ({len(words)} words, {dur:.2f}s)", flush=True)

    # Also write src/videos/pig-war/words.ts in [word, f0, f1] @30fps format
    ts_dir = ROOT / "src" / "videos" / "pig-war"
    ts_dir.mkdir(parents=True, exist_ok=True)
    lines = [
        "// Auto-generated from words.json (word, f0, f1) @30fps",
        f"export const DURATION_S = {dur};",
        f"export const TOTAL_FRAMES = {round(dur * 30)};",
        "export const WORDS: [string, number, number][] = [",
    ]
    for w in words:
        f0 = round(w["s"] * 30)
        f1 = max(f0 + 1, round(w["e"] * 30))
        lines.append(f'  [{json.dumps(w["w"])}, {f0}, {f1}],')
    lines.append("];")
    (ts_dir / "words.ts").write_text("\n".join(lines) + "\n")
    print(f"Wrote {ts_dir / 'words.ts'} ({round(dur * 30)} frames)", flush=True)

if __name__ == "__main__":
    wav = HERE / "narration.wav"
    gen_tts(wav)
    transcribe(wav)
