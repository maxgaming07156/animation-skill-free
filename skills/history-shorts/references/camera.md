# Camera and acting

## Moving the camera

- Each shot gets **one** move on one axis, or none. Never travel, turn and zoom together.
- Moves start fast, settle in 15-45 frames and then hold: `const e = burst(lf, 36)`.
- Lock the camera for spoken lines, jokes and reactions. The acting carries the shot.
- Keep `fov` constant inside a shot. A new framing is a new shot.
- Open the video on a big move or a big action. End on a settled shot, so it loops well.

| Move | Good for |
|---|---|
| Push in | A realisation, a proud pose |
| Crane up or down | Revealing a place in the tall frame |
| Side-on track | Rows of things, a chase from the side |
| Pull back | The payoff: showing the whole mess |
| Close slide | The hero prop, at least once per video |
| Straight down | Battles, maps, crowds |

## Framing for a phone

- Heads and hats stay fully in frame, in the upper half.
- Captions sit at 70 % of the height. Keep faces and key props out of the band from 62 % to 78 %.
- The top 12 % and bottom 20 % are covered by app buttons. Put nothing important there.
- A tall frame is narrow. Keep people within about one metre of the centre at a medium distance.
- Change size and angle from shot to shot: wide, medium, close, low, high.

Useful starting points, with the character at the origin and `y` as the ground height:

| Shot | `pos` | `look` | `fov` |
|---|---|---|---|
| Full body | `[0, y + 1.1, 6.6]` | `[0, y + 1.25, 0]` | 34 |
| Medium | `[0.15, y + 1.66, 3.9]` | `[0, y + 1.55, 0]` | 38 |
| Close-up | `[0.2, y + 1.85, 2.7]` | `[0, y + 1.8, 0]` | 36 |

## Acting

- **Body:** `act(who, position, turn, pose, face, t)`. Hands are `l` and `r` targets in metres. Start from `STAND`, `HANDS_BACK`, `HAND_IN_COAT` or `run(phase)`.
- **Face:** `face({ smile, open, lid, wideEye, lookX })`. Raise `brow` and tilt `browTilt` in the pose for attitude.
- **Alive when still:** add breathing with `bob`, blinks with `blink(f, seed)` and a small head turn. Give each character a different seed.
- **Speaking:** build keys once with `lipKeys(timeline, line)`, then spread `talk(keys, f)` into the face. A quoted line is always spoken on screen by that character.
- **Reactions:** next to every prop shot, show someone reacting to it.
- **Props:** `inHand(prop, who, 1)` puts one in the right hand. Call it after `act`.
