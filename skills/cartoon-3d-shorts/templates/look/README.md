# Shared look: colour and light for new shorts

The v2 PBR rules (procedural textures, ink on characters only, one warm sun at 2.8–3.4 with a 2048 soft shadow map that follows the subject, low fill), plus the Vasa colour ideas:
- true-hue sunsets
- coloured shadows
- reflections that match the sky
- physical water
- a light grade

There is no fixed brightness or saturation target. v3 characters and captions are unchanged.

The test bench is `src/videos/look-lab/` (composition `LookLab`). It renders the same scene with the old v2 look and with this one. `projects/look-lab-measure.py` measures shadow hue and sky hue on those stills.

## Wiring (per short)

```tsx
import { LookRig, LookPost, LookWater, faceFillMaterial } from "../../look";

// build once
const rig = new LookRig();
const world = buildWorld();               // your sets
// per frame, inside the ThreeCanvas component
rig.update({ scene, gl, cam, mode: shot.mode, focus, shotKey: shot.id, shotFwd, tint: [world] });
return (<>
  <primitive object={world} /><primitive object={rig.root} />
  <LookPost mode={shot.mode} />          {/* bloom -> Neutral tone map -> grade */}
</>);
```

- **`tint: [world]` is required.** On the first render R3F has not attached `<primitive>` children to the scene yet, so patching only the scene misses them, and you get no coloured shadows.
- **`shotFwd`:** the shot's base camera forward, `normalize(l0 - p0)` with y = 0. The sunset and dawn sun is placed relative to it and stays frozen for the shot.
- **`ThreeCanvas`:** use `shadows="percentage"` and `antialias: false` (the composer does MSAA 4). `LookPost` sets the renderer to `NoToneMapping`, because `ToneMappingEffect` does the tone mapping.
- **Camera:** set `cam.far` to at least 1500 (the sky dome is at 1000 m, the sun disc at 900 m).

## What each part does

| Part | File | Rule |
|---|---|---|
| Tone map | `LookPost.tsx` | **Neutral** (not ACES: ACES turns sunset orange yellow and washes out highlights), exposure 1.0 |
| `untone(hex)` | `untone.ts` | Inverts the Neutral tone map, so sky, fog, halo and face colours land on screen as authored |
| Coloured shadows | `shadeTint.ts` | Faces in shadow or turned away get a cool tint, and the warm sky fill is pulled part-way to the tint hue (`shadeMix`). Lit faces are unchanged. Shadows read **hue 200–260°**, never grey or brown |
| Sky, sun, fog | `rig.ts`, `modes.ts` | 5 stops by elevation. Sunset/dawn sun is 6° off the camera's forward axis and 7° up, a disc of about 1.7° (HDR, blooms) plus a 24° halo. Fog colour = horizon stop |
| Reflections | `rig.ts` | PMREM of the same sky plus disc becomes `scene.environment`, intensity 0.45–0.52 |
| Water | `water.ts` | `MeshPhysicalMaterial` (roughness 0.1, metalness 0), off-axis scrolling ripple normals, sparse smoothly fading glints. Reflections inside shadow are cooled too |
| Grade | `grade.ts`, `modes.ts` | Curve, zone saturation, cool-shadow/warm-highlight split, vignette (day 12% from r 0.45; sunset 20% from r 0.40) |
| v3 face | `faceFillMaterial()` | Unshaded cream `#f4ecdc` passed through `untone()`, never tinted |

Modes: `day`, `sunset`, `dawn`, `interior`, `night`. Values are in `modes.ts`.

## Measured on the look-lab stills (half scale)

| Shot | Shadow hue before (v2) | Shadow hue after |
|---|---|---|
| Day | 168° (saturation 0.10, near grey) | **227°** |
| Sunset | 39° (brown) | **257°** (88% of shadow pixels in 200–260°) |
| Water | 272° | **258°** |

Sunset sky on screen matches the authored stops within about 2°: horizon 35° (authored 33°), 20° band 353° (authored 351°). It stays orange, not yellow.

## Deviations from the brief, and why

- **`shadeMix` per mode** (day 0.3, sunset 0.5, dawn 0.45, interior 0.15, night 0.45), plus the tint applied to a 60% desaturated albedo. The tint formula alone, `albedo × tint`, cannot add blue to yellow-green grass under a bright orange sunset sky: shadows measured hue 50°. Lowering sunset `shadeMix` to 0.4 tips the shadows purple (262°).
- **Water:** inside cast shadow the sky reflection is cooled as well (`LOOK_TINT_SPEC`), otherwise shadows on water show the mauve upper sky (hue 270–290°). `specularColor` can't do this, because grazing reflections ignore it.
- **Using ACES for a story:** that story renders without `LookPost`'s Neutral tone map and with the renderer's `ACESFilmicToneMapping`. Raise the sunset sun and sky saturation by about 20% to compensate, and note it in that story's notes.
