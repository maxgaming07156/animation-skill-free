---
name: history-shorts
description: Make a finished 60-second vertical history short (9:16) from just a topic. Covers the fact-checked script, voices, animated 3D characters, camera, sound, on-screen captions, final video, and the titles, captions and hashtags for YouTube Shorts, TikTok and Instagram Reels. Use when someone asks for a history short, reel or TikTok, an animated true story, or post captions for one. Not for long videos, adverts or live-action editing.
---

# History Shorts

Turn a strange true story into a funny, good-looking vertical short, ready to post.

**You deliver:** `final.mp4` (1440x2560, 30 fps, 55-70 s) and `social.md` with the text for each platform.

## Set up once

The `starter/` folder next to this file is a complete project with a small example short in it.

1. Copy `starter/` to where the person keeps their work. Work in the copy, never inside the skill.
2. Run `npm install` and `python3 -m pip install -r requirements.txt` (a virtual environment is fine).
3. Check that `ffmpeg`, Node 20+ and Python 3.10+ are available.
4. For AI voices, ask the person to put their own Gemini key in `.env` (see `.env.example`). Never ask for it in chat and never print it. Their own recording works too.
5. Run `node tools/stills.mjs rabbits` and look at the pictures. If they look right, everything works.

## Make a short

Do the steps in order. Show the script before recording and the contact sheet before the full render.

### 1. Find the story
Pick a true event with one absurd image at its heart. Check every claim against at least two sources. Where sources disagree or a tale comes from one witness, say so in the narration.

### 2. Write the script
Run `python3 tools/new.py <name>`, then fill in `src/shorts/<name>/script.json`. Read [script.md](references/script.md).

### 3. Record and time it
```bash
python3 tools/voice.py <name>
python3 tools/timeline.py <name>
```
The second command finds every word, sets the cuts and writes `timeline.json`. Never edit that file by hand: change the script or the gaps and run it again.

### 4. Build the scenes
Write `World.ts` with one `case` per shot. Copy the way `src/shorts/rabbits/World.ts` does it. Read [camera.md](references/camera.md) and [world.md](references/world.md) first.

### 5. Look before you render
```bash
npm run typecheck
node tools/stills.mjs <name>
python3 tools/sheet.py <name>
```
Open `out/<name>/sheet.jpg` and fix every problem you see. Use `node tools/stills.mjs <name> 120,121,122 0.6` to look closer. For movement, run `node tools/render.mjs <name> --draft` and watch it.

### 6. Add the sound
Set a mood per shot and a few effects in `script.json`, then run `python3 tools/mix.py <name>`. Read [sound.md](references/sound.md).

### 7. Finish the video
```bash
node tools/render.mjs <name>
python3 tools/burn.py <name>
python3 tools/check.py <name>
```
The first command makes the picture without captions, the second paints the captions on and adds the sound. Open any frame `check.py` lists before you call the video done.

### 8. Write the posts
Save `out/<name>/social.md`. Read [captions.md](references/captions.md). Show the text to the person and never publish anything without their yes.

## Rules that make it look good

- **Characters lead.** Someone is on screen in at least three of every four shots, with a readable face.
- **One idea per shot.** The picture shows exactly what the narrator is saying.
- **Hard cuts only.** No fades, shakes, spins or whip pans.
- **No empty space.** Every shot has something close, something in the middle and something far away.
- **Every place looks real.** Textured ground, real props, one strong sun, soft haze. Never plain boxes.
- **The voice is king.** Music and effects stay quiet underneath it.
- **Captions never blink.** One stays on screen until the next arrives.
- **Same frame, same picture.** Never use `Math.random()` or the clock in a scene. Use `rnd(i)` and the frame number.
