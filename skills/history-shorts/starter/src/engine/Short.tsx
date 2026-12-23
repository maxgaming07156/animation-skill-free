// Renders one short: the world's frame, light, fog and post effects, plus preview captions.
import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { AbsoluteFill, getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
// @ts-expect-error n8ao ships no types
import { N8AOPostPass } from "n8ao";
import { GradeEffect, LOOK_MODES, LookRig, untone, useLookRenderer } from "../look";
import { SKIN } from "../characters/parts";
import { AtmosEffect, cleanPass } from "../world/air";
import { WIND } from "../world/materials";
import { buildCaptions } from "./captions";
import type { Timeline, World } from "./types";

type Props = { timeline: Timeline; world: () => World };

const buildEffects = (scene: THREE.Scene, camera: THREE.Camera, w: number, h: number, sun: THREE.DirectionalLight) => {
  const ao = new N8AOPostPass(scene, camera, w, h);
  ao.setQualityMode("High");
  Object.assign(ao.configuration, { distanceFalloff: 1, intensity: 4, color: new THREE.Color("#0c1030"), transparencyAware: true });
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  // same bloom size at every render scale, so previews match the final
  const mip = bloom.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (a: number, b: number) => setSize(Math.round((1920 * a) / Math.max(b, 1)), 1920);
  return { ao, clean: cleanPass(), air: new AtmosEffect(sun), bloom, tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(LOOK_MODES.day.grade, 1) };
};

const Scene: React.FC<Props & { f: number }> = ({ f, timeline, world }) => {
  useLookRenderer();
  const { scene, camera, gl, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const { W, rig, fx } = useMemo(() => {
    const rig = new LookRig();
    return { W: world(), rig, fx: buildEffects(scene, camera, size.width, size.height, rig.sun) };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [id, a, b] = timeline.shots.find((s) => f >= s[1] && f < s[2]) ?? timeline.shots[timeline.shots.length - 1];
  WIND.value = f / 30;
  const c = W.frame({ id, a, b }, f);

  cam.position.set(...c.pos);
  cam.fov = c.fov;
  cam.near = 0.08;
  cam.far = 2200;
  cam.lookAt(...c.look);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  const forward = new THREE.Vector3(c.look[0] - c.pos[0], 0, c.look[2] - c.pos[2]).normalize();
  forward.set(Math.round(forward.x * 50) / 50, 0, Math.round(forward.z * 50) / 50);
  const focus = new THREE.Vector3(...(c.focus ?? c.look));
  rig.update({ scene, gl, cam, mode: c.mode, focus, shotKey: id, shotFwd: forward, tint: [W.root] });

  const sunDir = new THREE.Vector3(...c.sun).normalize(), R = c.shadow ?? 14, far = Math.max(150, R * 1.6);
  rig.sun.position.copy(focus).addScaledVector(sunDir, far);
  if (c.sunI) rig.sun.intensity = c.sunI;
  Object.assign(rig.sun.shadow.camera, { left: -R, bottom: -R, right: R, top: R, near: 1, far: far * 2 + 60 });
  rig.sun.shadow.camera.updateProjectionMatrix();
  rig.sun.shadow.normalBias = 0.01 + R * 0.0012;
  SKIN.uSun.value.copy(sunDir);
  if (c.fog) {
    rig.fog.near = c.fog.near;
    rig.fog.far = c.fog.far;
    untone(c.fog.color, rig.fog.color);
    scene.fog = rig.fog;
  }
  W.clouds.update(cam, f, c.mode);
  fx.ao.configuration.aoRadius = c.ao ?? 0.8;
  fx.air.cfg(c.air, cam, sunDir, f / 30);
  fx.grade.set(LOOK_MODES[c.mode].grade);

  const composer = useMemo(() => (
    <EffectComposer multisampling={4}>
      {[fx.ao, fx.clean, fx.air, fx.bloom, fx.tone, fx.grade].map((e, i) => <primitive key={i} object={e} dispose={null} />)}
    </EffectComposer>
  ), [fx]);
  return <><primitive object={W.root} /><primitive object={rig.root} />{composer}</>;
};

const PreviewCaption: React.FC<{ f: number; timeline: Timeline }> = ({ f, timeline }) => {
  const { height } = useVideoConfig();
  const cues = useMemo(() => buildCaptions(timeline), [timeline]);
  const cue = cues.find((c) => f >= c.a && f < c.b);
  if (!cue) return null;
  const scale = cue.pop ? 1.13 - 0.13 * Math.min(1, (f - cue.a) / 4) : 1;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: "70%", transform: "translateY(-50%)", textAlign: "center" }}>
      <span style={{ display: "inline-block", fontFamily: "Montserrat, 'Avenir Next', sans-serif", fontWeight: 800, fontSize: height * 0.045, lineHeight: 1, color: "#fff", WebkitTextStroke: `${height * 0.0052}px #000`, paintOrder: "stroke fill", transform: `scale(${scale})` }}>
        {cue.text}
      </span>
    </div>
  );
};

/** Captions here are for previews. The final video gets them from tools/burn.py. */
export const Short: React.FC<Props> = (props) => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig();
  const captions = (getInputProps() as { captions?: boolean }).captions !== false;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} shadows="percentage" gl={{ antialias: false, stencil: false }} camera={{ fov: 40, near: 0.08, far: 2200 }}>
        <Scene f={f} {...props} />
      </ThreeCanvas>
      {captions && <PreviewCaption f={f} timeline={props.timeline} />}
    </AbsoluteFill>
  );
};
