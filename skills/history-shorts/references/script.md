# Script

Aim for **190-225 words** and 55-70 seconds. Write the way a funny friend talks.

## Shape

| Part | Time | Job |
|---|---|---|
| Hook | 0-4 s | The absurd fact in one or two short lines |
| Setup | 4-14 s | Year, place, who, what they wanted |
| Escalation | 14-45 s | Three or four beats, each worse than the last |
| Turn | 45-55 s | The moment it collapses, or why it really happened |
| Last line | 55-65 s | A dry payoff that makes people watch again |

A hook that works: *"Napoleon beat half of Europe. Then he lost to rabbits."*

## Writing rules

- Short sentences. One fact in each.
- Name real people, places and years, but only the ones the viewer needs.
- Let characters speak two to four short lines, right when the joke lands.
- Leave out "imagine this", "little did he know" and "you won't believe".
- If a detail is doubtful, use the doubt: *"If he's right, ..."*
- Keep the sources and the disputed parts in a note for the person.

## script.json

```json
{
  "title": "Napoleon vs the Rabbits",
  "narrator": { "voice": "Charon", "style": "A casual, slightly cheeky storyteller..." },
  "cast": { "napoleon": { "voice": "Alnilam", "style": "A proud, short-tempered emperor..." } },
  "segments": [
    { "shot": "proud", "who": "narrator", "text": "Napoleon beat half of Europe." },
    { "shot": "chase", "who": "narrator", "text": "Then he lost to rabbits.", "gap": 0.35 },
    { "shot": "line", "who": "napoleon", "text": "Why are they not afraid?", "gap": 0.4 }
  ]
}
```

- **shot:** a short unique name. Segments that share a name and follow each other share one shot.
- **gap:** silence before the segment, in seconds. Use 0.25-0.35 inside a thought, 0.4-0.6 before a new one.
- **voices:** match age and character. Never give a character the narrator's voice.
- Write names the way they should appear in captions. If the voice says one wrong, record that line yourself or reword it.

## Shot length

| Shot | Length |
|---|---|
| Quick list or detail | 1-1.5 s, never more than three in a row |
| Normal beat | 2-3 s |
| Spoken line, joke or reaction | 2.5-5 s, never cut in the middle |
| First look at a new place | at least 1.5 s |

`timeline.py` prints every length. If one is wrong, move words between shots and run it again.
