"""Record the voices with Gemini TTS.

  python3 tools/voice.py <short>            narrator + every character line
  python3 tools/voice.py <short> --redo who record one voice again (narrator or a cast name)

Files land in out/<short>/audio/. Finished files are kept, so running it again only fills gaps.
Your own recording works too: save it as out/<short>/audio/narrator.wav and skip this tool.
"""
import base64
import json
import os
import re
import ssl
import sys
import time
import urllib.error
import urllib.request
import wave

from common import env, out_dir, script, to_wav

MODEL = os.environ.get("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts")
URL = "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent"
try:
    import certifi
    SSL = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    SSL = ssl.create_default_context()


def speak(key, voice, style, text, dst):
    prompt = f"### DIRECTOR'S NOTES\n{style} Speak only the transcript, exactly as written.\n\n#### TRANSCRIPT\n{text}"
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    for attempt in range(5):
        req = urllib.request.Request(URL.format(MODEL), json.dumps(body).encode(),
                                     {"Content-Type": "application/json", "x-goog-api-key": key})
        try:
            with urllib.request.urlopen(req, timeout=300, context=SSL) as r:
                res = json.load(r)
            parts = res.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            audio = next((p["inlineData"] for p in parts if "inlineData" in p), None)
            if audio:
                break
            problem = "no audio returned"
        except urllib.error.HTTPError as e:
            problem = f"HTTP {e.code}: {e.read().decode()[:200]}"
            if e.code not in (429, 500, 503):
                sys.exit(problem)
        except (urllib.error.URLError, TimeoutError) as e:
            problem = str(e)
        print(f"  {problem}; trying again", flush=True)
        time.sleep(15 * (attempt + 1))
    else:
        sys.exit("Gave up after 5 tries. Finished files are kept, so run the same command later.")
    rate = re.search(r"rate=(\d+)", audio.get("mimeType", ""))
    raw = dst.with_suffix(".raw.wav")
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(int(rate.group(1)) if rate else 24000)
        w.writeframes(base64.b64decode(audio["data"]))
    to_wav(raw, dst)
    raw.unlink()
    print("  saved", dst.name)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    name = sys.argv[1]
    s, audio = script(name), out_dir(name) / "audio"
    redo = sys.argv[sys.argv.index("--redo") + 1] if "--redo" in sys.argv else None
    key = env("GEMINI_API_KEY") or sys.exit("Add GEMINI_API_KEY to .env (free key: https://aistudio.google.com/apikey)")
    # the narrator is one take, so the tone stays the same from start to end
    paragraphs = [seg["text"] for seg in s["segments"] if seg["who"] == "narrator"]
    jobs = [("narrator", s["narrator"], "\n\n".join(paragraphs), audio / "narrator.wav")]
    for i, seg in enumerate(s["segments"]):
        if seg["who"] != "narrator":
            jobs.append((seg["who"], s["cast"][seg["who"]], seg["text"], audio / f"line_{i:02d}_{seg['who']}.wav"))
    for who, voice, text, dst in jobs:
        if dst.exists() and who != redo:
            print("  kept", dst.name)
            continue
        speak(key, voice["voice"], voice["style"], text, dst)


if __name__ == "__main__":
    main()
