---
name: cartoon-3d-shorts
description: Produce ~60-second vertical (9:16, 2K 1440x2560 @ 30fps) 3D animated story shorts using Three.js, React Three Fiber, and Remotion. Includes a complete studio pipeline: script & Gemini TTS narration with faster-whisper word timestamps, v3 hybrid 3D characters (outlined 3D heads/torsos + articulated limbs + 2D lip-sync faces), PBR 3D worlds with Neutral tone mapping and coloured shadows, light ducked background music & story-beat SFX (-14 LUFS), frame-exact zero-flicker PIL caption burning, and automated QA. Use when the user asks to make a 3D cartoon short, animated history/science video, vertical Remotion 3D animation, or YouTube Shorts / Reels / TikTok 3D explainer.
---

# 3D Cartoon Animated Shorts Studio Skill

Build complete ~55–70 s vertical 3D animated story shorts (`1080×1920` logical, rendered at **2K `1440×2560` @ 30 fps**) with **Three.js + React Three Fiber + Remotion**.

Everything reusable is bundled right inside this skill:
- `templates/look/` — Shared PBR lighting, Neutral tone mapping, 5-stop skies, PMREM reflections, coloured shadows, and physical water (`LookRig`, `LookPost`, `LookWater`, `faceFillMaterial`, `untone`).
- `templates/scene/` — `kit.ts` (procedural textures, additive `Fire`, wispy `Puffs`), `actor.ts` (v3 hybrid 3D character rig with 50+ outfits/hats & 2D lip-sync faces), and `PigWar.tsx` (reference Remotion composition).
- `templates/audio/` — `dsp.py`, `instruments.py`, `sfx_gen.py`, and `mix.py` (light background audio mixer mastered to `−14 LUFS` / `≤ −1.5 dBTP`).
- `scripts/` — `gen_voice_template.py` (Gemini TTS + dead-pause tightening + `faster-whisper` word timings), `bridge-stills.mjs` (fast half-scale still renderer), `burn_captions.py` (frame-exact zero-flicker PIL caption burner), and `short_qa.py` (automated frame/loudness QA).
- `references/` — `DETAIL_GUIDE.md` and `CAMERA_AND_PACING.md`.

---

## End-to-End Pipeline

### 1. Topic & Script (~200–225 words, ~60–67 s)
Pick one surprising, visually driven true story with clear physical cause-and-effect and a comedic or ironic punchline.
- **Beat formula:**
  1. **Hook (0–6 s):** The absurd premise in one punchy line + deadpan visual gag.
  2. **Setting:** Year, place, stakes.
  3. **Escalation (3–4 beats):** Each beat raises the stakes visually.
  4. **Climax / Turn:** The breaking point or reversal.
  5. **Punchline / Callback:** Deadpan closer.
- Keep narration brisk and conversational (~3.3–3.7 words/s). Never speed up or pitch-shift TTS voices; instead tighten dead-air silences `> 0.42 s` down to `~0.16 s`.

### 2. Voiceover & Word Timestamps
Adapt `scripts/gen_voice_template.py`:
- Uses Gemini TTS (`gemini-3.8-flash-tts` / `gemini-2.5-flash-preview-tts`, 48 kHz mono WAV) with `GEMINI_API_KEY` from `.env` or environment.
- Trims dead pauses without altering speech speed, then transcribes exact word timings with `faster-whisper` (resampling 48 kHz → 16 kHz directly in NumPy to avoid PyAV compatibility issues).
- Outputs `words.json` and `words.ts` (`[word, f0, f1]` @ 30 fps). Hand-fix any proper noun spellings in `words.ts`.

### 3. Shot Timeline & Zero-Flicker Captions (`story.ts`)
- Plan **24–30 shots** locked to `words.ts` (~2.0–2.8 s average; shot length follows meaning).
- **Hard cuts only** — no dissolves, shakes, camera rolls, or whip pans.
- Build `CAPTIONS` directly from `words.ts`:
  - Mostly 1 word at a time, **on screen 100% of the time** (each cue's end = next cue's start; zero gaps).
  - Merge any cue `< 6 frames` into its neighbor (keep merged text `≤ 16` chars).
  - Set `pop: true` only on the first word after a real pause (`≥ 10 frames`); never animate opacity.
- Export `shots.json` (`{"shots": [...]}`) and `captions.json` (`{"fps": 30, "cues": [...]}`).

### 4. 3D World, Lighting & Characters (Parallelizable!)
For speed, build independent 3D sets, hero props, and the audio mix **in parallel**:
- **Shared Look (`templates/look/`):**
  - Wire `LookRig` + `LookPost` (bloom threshold `1.0` → **Neutral** tone mapping → grade). Avoid ACES for sunsets (ACES turns sunset orange yellow).
  - Pass your world root in `rig.update({ ..., tint: [W.root] })` so cast shadows and turned-away faces read cool (`hue 200–260°`), never grey or brown.
  - Set `ThreeCanvas` to `shadows="percentage"` and `gl={{ antialias: false, stencil: false }}`, with `cam.far >= 1500`.
- **Environment Detail (`references/DETAIL_GUIDE.md`):**
  - Clean PBR environments (NO heavy ink outlines on buildings/terrain).
  - 3-depth layering in every shot: foreground framing props, textured midground with practical objects, hazy distant background landmarks.
  - Never leave flat boxes or flat-colored ground: use procedural canvas textures, undulating terrain, scattered rocks/foliage, and isolated per-set visibility (`setA.visible = shot.set === "a"`).
- **Characters (`templates/scene/actor.ts`):**
  - v3 hybrid 3D characters: cream unlit sphere head (`faceFillMaterial()`), thick `#2a2420` inverted-hull outline, painted capsule torso, sculpted 3D hats, articulated 2-segment stick limbs, 2D canvas facial expressions & comic FX (`angerVein`, `sweatDrop`).
  - Keep characters on screen in **≥ 75% of shots**.
  - **Animals & Hero Props:** Sculpt realistic, recognizable 3D anatomy (e.g., `LatheGeometry` torsos, distinct snouts, flopped ears, cloven hooves, corkscrew tails; multi-stage telescoping brass props with glass lenses) rather than crude primitive spheres.

### 5. Camera, Framing & Staging (`references/CAMERA_AND_PACING.md`)
- Use `burst()` (single-axis ease-out over 15–45 frames, then gentle creep `≤ 0.001`) and locked `hold()` shots for dialogue and gags.
- **9:16 Vertical Framing Discipline:**
  - Two-shots: place characters `~1.3–1.5 m` apart laterally and pull the camera back `~5.5–6.5 m` (`fov 42–44`) so neither character's hat or shoulder clips the frame edge.
  - Check character spawn/walk paths against all building footprints so characters never clip through walls or fences.
  - Hand-held props (bills, weapons, tools): place cleanly in the outstretched hand, clear of the character's face (`> 0.35 m` clearance).
  - Eye-level props (spyglass, binoculars): `Actor` eyes sit at `y ≈ 1.84 m` (not chest/chin height!).

### 6. Light Background Audio (`templates/audio/mix.py`)
Music and SFX support narration and never compete with it:
- **Voice:** unchanged (`48 kHz`).
- **Music bed:** integrated `~14 LU` under voice, ducked `~7 dB` on speech (`~0.35 s` window), `−7 dB` carve in `0.9–4.2 kHz`, low-passed at `7 kHz`. Soft pads, pizzicato plucks, and gentle pulse only (no competing melody under speech).
- **SFX:** `~19 LU` under voice, ducked `4 dB` on speech; **story beats only** (6–10 subtle hits total — no whoosh on every cut, no continuous ticks).
- **Ambience:** `~−42 LUFS`.
- **Master:** `−14 LUFS`, LRA `~2 LU`, true peak `≤ −1.5 dBTP`.

### 7. Pre-Render Visual QA Gate (Mandatory)
1. Typecheck with `npx tsc --noEmit` (0 errors).
2. Render half-scale stills across every set and hero beat:
   ```bash
   COMP_ID=<CompId> node scripts/bridge-stills.mjs out/<slug>/stills/f_ <frames> 0.5
   ```
3. Stitch a contact sheet and visually inspect **every shot** for:
   - Out-of-frame character crops in 9:16
   - Wall/prop clipping or floating props
   - Clean lighting, readable faces/props, unobstructed sightlines

### 8. Final 2K Render, Zero-Flicker Caption Burn & QA
**Never burn final captions in Chrome/HTML** — headless Chrome drops HTML overlay frames randomly during Remotion video renders. Always render video with captions off and burn them frame-exact with `scripts/burn_captions.py`:

```bash
# 1. Render 2K (1440x2560, 30 fps) without HTML captions
mkdir -p out/<slug> .remotion-tmp
TMPDIR="$PWD/.remotion-tmp" REMOTION_TMP="$PWD/.remotion-tmp" \
  npx remotion render src/index.ts <CompId> out/<slug>/video_nocap.mp4 \
  --props '{"captions":false}' \
  --codec h264 --crf 16 --scale 1.3333333333333333 --gl angle --concurrency 2

# 2. Burn frame-exact captions + mux mastered audio
python3 scripts/burn_captions.py \
  out/<slug>/video_nocap.mp4 out/<slug>/captions.json \
  projects/<slug>/audio/mix.wav out/<slug>/final.mp4

# 3. Run automated video/audio QA
python3 scripts/short_qa.py out/<slug>/final.mp4 out/<slug>/qa out/<slug>/shots.json
```

Verify QA reports: `0` black frames, `0` unplanned white frames, `0` frozen spans (`>= 12 f`), `0` silences, loudness `~−14 LUFS`, and `0` blank frames in the caption band.
