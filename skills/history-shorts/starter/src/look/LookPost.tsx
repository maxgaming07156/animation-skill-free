// Post stack of the shared look: bloom (threshold 1.0, intensity 0.5; only HDR sources such as the sun disc and
// glints) -> Neutral tone mapping -> grade (curve, zone saturation, split tone, vignette).
// Put <LookPost mode=... /> inside the ThreeCanvas. Keep the renderer's own toneMapping at NoToneMapping
// (the ToneMappingEffect does it; useLookRenderer() below sets that).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { GradeEffect } from "./grade";
import { LOOK_MODES, type LookModeId } from "./modes";

/** Bloom whose MIP chain always starts at a 1920-high buffer, so the glow keeps its size relative to the frame. */
const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.5,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.6,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

export const useLookRenderer = () => {
  const { gl } = useThree();
  gl.toneMapping = THREE.NoToneMapping;
  gl.toneMappingExposure = 1.0;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
};

export const LookPost: React.FC<{ mode: LookModeId; grade?: number }> = ({ mode, grade = 1 }) => {
  useLookRenderer();
  const fx = useMemo(
    () => ({
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(LOOK_MODES[mode].grade, grade),
    }),
    [],
  ); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      fx.bloom.dispose();
      fx.tone.dispose();
      fx.grade.dispose();
    },
    [fx],
  );
  const tag = fx.grade as unknown as { _mode?: string };
  if (tag._mode !== mode) {
    fx.grade.set(LOOK_MODES[mode].grade);
    tag._mode = mode;
  }
  fx.grade.amount = grade;
  return useMemo(
    () => (
      <EffectComposer multisampling={4}>
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    ),
    [fx],
  );
};
