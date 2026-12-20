# animation-skill-free

A free, open-source **Agent Skill** for producing ~60-second vertical **2K (`1440×2560`, 30 fps) 3D Cartoon Animated Shorts** using **Three.js, React Three Fiber, and Remotion**.

## What's Inside

`skills/cartoon-3d-shorts/` bundles a complete, battle-tested studio pipeline:
- **`SKILL.md`** — Full step-by-step workflow for coding agents (script → voiceover & word timings → 3D world & character staging → light background audio mix → still verification → 2K render → zero-flicker caption burn → QA).
- **`templates/look/`** — Shared PBR lighting & look module (`LookRig`, `LookPost`, `LookWater`, Neutral tone mapping, 5-stop skies, PMREM sky reflections, coloured cool shadows, physical water).
- **`templates/scene/`** — Reusable procedural PBR kit (`kit.ts`), v3 hybrid 3D character rig with 50+ outfits/hats & 2D lip-sync faces (`actor.ts`), and a reference Remotion composition (`PigWar.tsx`).
- **`templates/audio/`** — Python DSP helpers (`dsp.py`, `instruments.py`, `sfx_gen.py`) and light background audio mixer (`mix.py`, mastered to `−14 LUFS`, `≤ −1.5 dBTP`).
- **`scripts/`** —
  - `gen_voice_template.py` — Gemini TTS + dead-pause tightening + `faster-whisper` word timestamps.
  - `bridge-stills.mjs` — Fast half-scale Remotion still renderer for pre-render visual QA.
  - `burn_captions.py` — Frame-exact PIL caption burner (eliminates headless Chrome HTML caption flicker).
  - `short_qa.py` — Automated video/audio integrity & loudness QA.
- **`references/`** — Environment detail guide (`DETAIL_GUIDE.md`) and 9:16 camera/framing spec (`CAMERA_AND_PACING.md`).

## Quick Install

### With `skills` CLI (Antigravity / Claude Code / Cursor / Codex)
```bash
npx skills add maxgaming07156/animation-skill-free
```

### Manual Install
Clone this repo and copy `skills/cartoon-3d-shorts` into your agent's skills directory (for example `~/.agents/skills/cartoon-3d-shorts`):
```bash
git clone https://github.com/maxgaming07156/animation-skill-free.git
cp -r animation-skill-free/skills/cartoon-3d-shorts ~/.agents/skills/
```

## Prerequisites (for rendering)
- **Node.js 20+** with a Remotion + Three.js (`@remotion/three`, `@react-three/fiber`, `three`, `postprocessing`) project
- **FFmpeg** (`ffmpeg` / `ffprobe`)
- **Python 3.10+** with `numpy`, `scipy`, `Pillow`, and `faster-whisper`
- **Google Chrome** (for Remotion ANGLE/WebGL rendering)
- Optional: `GEMINI_API_KEY` in `.env` for automated Gemini TTS narration

## License
MIT
