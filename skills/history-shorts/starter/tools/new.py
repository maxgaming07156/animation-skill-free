"""Start a new short.   python3 tools/new.py <name>      (lowercase, for example emu-war)"""
import re
import sys

from common import ROOT, save

INDEX = '''import React from "react";
import { Short } from "../../engine/Short";
import type { Timeline } from "../../engine/types";
import data from "./timeline.json";
import { %(cls)sWorld } from "./World";

const timeline = data as unknown as Timeline;
const world = () => new %(cls)sWorld(timeline);

export const %(var)s = { id: "%(name)s", frames: timeline.total, component: () => <Short timeline={timeline} world={world} /> };
'''
WORLD = '''// %(name)s: one case per shot. Everything must depend on the frame number only.
import * as THREE from "three";
import { CAST, Officer } from "../../characters/officer";
import { act, blink, burst, face } from "../../engine/acting";
import type { Frame, ShotInfo, Timeline, World } from "../../engine/types";
import { Clouds } from "../../world/clouds";
import { Meadow, groundY } from "../../world/meadow";

const DAY: Pick<Frame, "mode" | "sun" | "fog" | "air"> = {
  mode: "day",
  sun: [-0.55, 0.6, 0.58],
  fog: { color: "#c2d8ea", near: 40, far: 330 },
  air: { den: 0.01, top: 2, soft: 2.5, far: 80, sun: 1.1, amb: "#a8bccc", lit: "#ffe8c0" },
};

export class %(cls)sWorld implements World {
  root = new THREE.Group();
  clouds = new Clouds(15);
  private meadow = new Meadow();
  private hero = new Officer(CAST.napoleon);

  constructor(_timeline: Timeline) {
    this.root.add(this.meadow.root, this.clouds.root, this.hero.root);
  }

  frame({ id, a }: ShotInfo, f: number): Frame {
    const lf = f - a, t = f / 30;
    switch (id) {
      default: {
        const e = burst(lf, 36), y = groundY(0, 0);
        act(this.hero, [0, y, 0], 0.1, {}, face({ smile: 0.4, lid: 0.2 + blink(f) * 0.8 }), t);
        return { ...DAY, pos: [0, y + 1.1, 6.6 - 1.2 * e], look: [0, y + 1.25, 0], fov: 34, shadow: 9 };
      }
    }
  }
}
'''


def main():
    if len(sys.argv) != 2 or not re.fullmatch(r"[a-z][a-z0-9]*(-[a-z0-9]+)*", sys.argv[1]):
        sys.exit(__doc__)
    name = sys.argv[1]
    folder = ROOT / "src" / "shorts" / name
    if folder.exists():
        sys.exit(f"{folder.relative_to(ROOT)} already exists")
    cls = "".join(p.capitalize() for p in name.split("-"))
    v = {"name": name, "cls": cls, "var": cls[0].lower() + cls[1:]}
    folder.mkdir(parents=True)
    (folder / "index.tsx").write_text(INDEX % v)
    (folder / "World.ts").write_text(WORLD % v)
    save(folder / "timeline.json", {"total": 90, "words": [["Hello", 0, 30]], "shots": [["hook", 0, 90]], "lines": []})
    save(folder / "script.json", {
        "title": name.replace("-", " ").title(),
        "narrator": {"voice": "Charon", "style": "A casual, slightly cheeky storyteller telling a friend an absurd true history story. Brisk, natural pace, dry comic timing."},
        "cast": {},
        "segments": [{"shot": "hook", "who": "narrator", "text": "Write the hook here."}],
        "sound": {"music": {"hook": "march"}, "effects": []},
    })
    root = ROOT / "src" / "Root.tsx"
    s = root.read_text()
    line = f'import {{ {v["var"]} }} from "./shorts/{name}";\n'
    s = s.replace("\n/** Add each", line + "\n/** Add each", 1)
    s = re.sub(r"const SHORTS = \[(.*?)\];", lambda m: f"const SHORTS = [{m.group(1)}, {v['var']}];", s, count=1)
    root.write_text(s)
    print(f"Created src/shorts/{name}. Write script.json first.")


if __name__ == "__main__":
    main()
