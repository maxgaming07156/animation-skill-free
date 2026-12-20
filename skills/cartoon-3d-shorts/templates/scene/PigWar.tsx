// "The Pig War (1859)" — v3 vertical 3D cartoon short (2007 frames @ 30 fps, 66.90 s).
// Shared look (src/look): LookRig sun/sky/fog/PMREM + coloured shadows, LookPost (bloom -> Neutral -> grade).
// Captions are burned in post-render via scripts/burn_captions.py (render with --props '{"captions":false}').
import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { LookRig, LookPost } from "../../look";
import { TOTAL, shotAt, cueAt, type Shot } from "./story";
import { buildWorld } from "./world";
import { reset, runStage } from "./stages";
import { clamp01, lerp } from "./kit";

export const PIG_WAR_FRAMES = TOTAL;

const SceneInner: React.FC<{ frame: number; shot: Shot }> = ({ frame, shot }) => {
  const { scene, camera, gl } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const built = useMemo(() => ({ W: buildWorld(), rig: new LookRig() }), []);
  const { W, rig } = built;

  const lf = frame - shot.a;
  const u = clamp01(lf / Math.max(1, shot.b - shot.a - 1));

  W.island.visible = shot.set === "island";
  W.deck.visible = shot.set === "deck";

  reset(W, shot, shot.a);
  const c0 = runStage({ f: shot.a, lf: 0, u: 0, shot, W });
  reset(W, shot, frame);
  const c = runStage({ f: frame, lf, u, shot, W });

  cam.position.set(...c.pos);
  cam.fov = c.fov;
  cam.near = 0.06;
  cam.far = 2000;
  cam.lookAt(c.look[0], c.look[1], c.look[2]);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  const dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2];
  const dl = Math.hypot(dx, dz) || 1;
  const reach = Math.min(dl * 0.7, 18);
  const focus = new THREE.Vector3(
    c.pos[0] + (dx / dl) * reach,
    Math.min(c.look[1], 4) * 0.3,
    c.pos[2] + (dz / dl) * reach,
  );
  const shotFwd = new THREE.Vector3(c0.look[0] - c0.pos[0], 0, c0.look[2] - c0.pos[2]).normalize();
  rig.update({ scene, gl, cam, mode: shot.mode, focus, shotKey: shot.id, shotFwd, tint: [W.root] });

  // Stretch fog slightly on wide harbor shots so all 5 Royal Navy warships read crisply through coastal haze
  if (scene.fog instanceof THREE.Fog && (shot.id === "hook_war" || shot.id === "warships_sail" || shot.id === "island_wide")) {
    scene.fog.near = 90;
    scene.fog.far = 650;
  }

  W.tick(frame, shot.mode, cam);

  return (
    <>
      <primitive object={W.root} />
      <primitive object={rig.root} />
      <LookPost mode={shot.mode} />
    </>
  );
};

export const PigWarShort: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cue = cueAt(frame);
  const shot = shotAt(frame);
  const showCaptions = (getInputProps() as { captions?: boolean }).captions !== false;
  const pop = cue.pop ? lerp(1.13, 1.0, clamp01((frame - cue.a) / 4)) : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{ antialias: false, stencil: false }}
        camera={{ fov: 40, near: 0.06, far: 2000 }}
      >
        <SceneInner frame={frame} shot={shot} />
      </ThreeCanvas>
      {showCaptions && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "70%",
            transform: "translateY(-50%)",
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              fontFamily: "'Avenir Next', 'Montserrat', system-ui, sans-serif",
              fontWeight: 800,
              fontSize: Math.round(height * 0.047),
              lineHeight: 1,
              color: "#ffffff",
              WebkitTextStroke: `${(height * 0.0052).toFixed(1)}px #000000`,
              paintOrder: "stroke fill",
              textShadow: "0 6px 16px rgba(0,0,0,0.55)",
              transform: `scale(${pop})`,
              whiteSpace: "nowrap",
            }}
          >
            {cue.text}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
