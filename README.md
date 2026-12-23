# History Shorts

**Give your AI agent a strange true story. Get back a finished animated short and the posts to go with it.**

![Frames from finished shorts](preview.webp)

You get a vertical 2K video of about a minute, with a fact-checked script, voices, animated characters, real sunlight, music, effects and word-by-word captions. You also get a title, caption and hashtags written for YouTube Shorts, TikTok and Instagram Reels.

## Install

```bash
npx skills add maxgaming07156/animation-skill-free
```

Or copy the `skills/history-shorts` folder into your agent's skills folder. For Claude Code that is `~/.claude/skills/`.

## Use it

Ask in plain words:

> Make a history short about the day Napoleon lost to rabbits.

> Write the YouTube, TikTok and Instagram captions for this history short.

Your agent shows you the script and test pictures first, then makes the video. Nothing gets posted without your yes.

## What you need

- Node.js 20 or newer
- Python 3.10 or newer
- FFmpeg
- Google Chrome (recommended)
- A [Gemini API key](https://aistudio.google.com/apikey) for the voices, or your own recording

## What's inside

| | |
|---|---|
| `SKILL.md` | The steps, from topic to finished video |
| `references/` | Short guides for script, camera, places, sound and captions |
| `starter/` | A ready-to-run project with characters, places, tools and an example short |

## License

The code is [MIT](LICENSE). The caption font, Montserrat, uses the [SIL Open Font License](skills/history-shorts/starter/assets/OFL.txt). Videos are made with [Remotion](https://www.remotion.dev/license), which is free for individuals and small teams. Larger companies need its license.
