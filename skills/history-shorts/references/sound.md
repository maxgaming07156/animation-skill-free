# Sound

The voice carries the video. If someone notices the music, it is too loud.

## Music

Give each shot a mood in `script.json`:

| Mood | Feels like |
|---|---|
| `march` | Proud, official, a little silly |
| `tiptoe` | Sneaking, planning, waiting |
| `scurry` | Chases and panic |
| `warm` | Setup, friendly places, endings |
| `tense` | Something is about to go wrong |
| `still` | A held breath before a joke |
| `none` | Real silence, for one short moment at most |

Change mood on a cut, not in the middle of a line. There is never a tune under the voice, only plucks, soft pads and a light pulse.

## Effects

```json
"effects": [{ "at": "chase", "offset": 0.4, "name": "thud", "db": -3, "pan": -0.3 }]
```

- `at` is the shot name and `offset` is seconds after its cut.
- Run `python3 tools/mix.py --list` to see every name.
- Use one or two per beat, only for things people can see. No whoosh on every cut.

## Levels

`mix.py` sets these for you: -14 LUFS overall, peaks below -1.5 dB, music about 14 LU under the voice and lower still while someone speaks.

Listen once on phone speakers. Every word should be clear at low volume.
