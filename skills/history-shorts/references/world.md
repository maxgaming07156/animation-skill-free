# Places, light and characters

## Three depths in every shot

- **Close:** two or three things at the edges, such as grass, a barrel, a fence or a table corner.
- **Middle:** the action, with real props: crates, lanterns, tools, food, flags.
- **Far:** a skyline of its own, such as hills, a palace, trees or ships, softened by haze.

Aim for eight details you can name in each shot. Show a returning place from a new side.

## What is in the box

| File | Use it for |
|---|---|
| `world/meadow.ts` | Lawn, flowers, stones, trees and distant hills. `groundY(x, z)` gives the height for feet and props |
| `world/plants.ts` | `poisson` spacing, `forest`, `ferns`, `tufts`, `rocks` and fast instanced `scatter` |
| `world/props.ts` | Barrel, crate, basket, lantern, candle, coins, shovel, pick, pocket watch, rafts, a steam pump and more |
| `world/hunt.ts` | Flintlock, riding crop, cabbage, carrot, snail, rabbit hutch |
| `world/textures.ts` | Painted stone, brick, planks, marble, plaster and parchment, plus `Fire` and `Puffs` for smoke |
| `world/materials.ts` | Blended ground, leaves that sway, lake and flood water |

Build missing things from `box`, `cyl`, `tube`, `sheet` and `canvasTex`. Study real photos or paintings of the era first. Give every surface a texture, and add trim, handles, seams and wear.

## Characters

- `Officer` with `CAST`: napoleon, berthier, marshals, coachmen, a farmer and a general. Add your own entry with coat colours, hat, hair and build.
- `Person`: worker, attendant, ruler, clerk, digger, labourer.
- `Merchant`: a rich Renaissance trader.
- `Herd`: hundreds of rabbits. Use `new Herd(n, true)` for the detailed ones near the camera.

New people should differ in outline, not only in colour: another hat, belly, beard or posture. Keep the black outlines on characters and animals only, never on buildings or land. Noses are drawn, not modelled.

## Light

Every shot returns a `Frame`. These fields set the mood:

- **mode:** `day`, `sunset`, `dawn`, `interior` or `night`.
- **sun:** direction towards the sun, constant within the shot. Light from the front side shows faces best.
- **shadow:** half-size of the shadowed area. Use 7-10 for people, 15-25 for crowds.
- **fog:** match its colour to the horizon, or far things will look cut out.
- **air:** haze that catches the light. Keep `den` near 0.01 outdoors and lower it if the picture turns milky.

Write sky and glow colours through `untone("#hex")` so they appear as chosen. Shadows should look cool blue, never grey or brown.

## Before moving on

Look for floating feet, objects cutting through each other, flickering surfaces that share the same plane, cropped heads, bare ground and black patches (usually inside-out geometry).
