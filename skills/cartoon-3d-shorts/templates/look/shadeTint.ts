// Coloured shadows for PBR materials (MeshStandardMaterial / MeshPhysicalMaterial), keeping three's own lighting.
// The sun's shadow visibility (sunVis) is captured inside three's light loop (same trick as Vasa shade.ts), then after
// lights_fragment_end a cool tint is ADDED to the indirect diffuse of shadowed and turned-away faces:
//   indirectDiffuse += albedo * uShadeTint * (1 - sunVis * smoothstep(0, 0.2, N.L))   (+ sky-fill hue shift, see TINT)
// Lit faces are unchanged; shadows read cool (hue 200-260 deg) instead of grey/brown, and stay deep.
// Directional light 0 must be the sun (three sorts shadow-casting lights first; LookRig only has the one).
import * as THREE from "three";

/** shared uniform: every patched material reads the same object, LookRig sets it per mode */
export const SHADE = { uShadeTint: { value: new THREE.Vector3(0.1, 0.11, 0.2) }, uShadeMix: { value: 0.25 } };

const LFB = THREE.ShaderChunk.lights_fragment_begin
  .replace(
    "directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]",
    "sunVis = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]",
  )
  .replace("vDirectionalShadowCoord[ i ] ) : 1.0;", "vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= sunVis;");
if (!LFB.includes("directLight.color *= sunVis")) throw new Error("look/shadeTint: three lights_fragment_begin changed");

// material.diffuseColor = albedo * (1 - metalness): bare metal takes its colour from the (sky) environment instead.
// shade = 1 in cast shadow / on faces turned from the sun, 0 where fully sunlit. In shade:
//  1. the sky fill (hemisphere + ambient + PMREM irradiance) is pulled part-way (uShadeMix) towards the tint's hue,
//     keeping its brightness: a sunset sky is orange near the sun, but shadows are lit by the violet sky overhead;
//  2. the tint is added on a 60 % desaturated albedo, so it can still bring blue onto yellow/green/orange surfaces.
// Lit faces are untouched (shade = 0).
const TINT = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  const vec3 LUMA = vec3( 0.2126, 0.7152, 0.0722 );
  float ndlSoft = smoothstep( 0.0, 0.2, dot( geometryNormal, directionalLights[ 0 ].direction ) );
  float shade = 1.0 - sunVis * ndlSoft;
  vec3 tintDir = uShadeTint / max( dot( uShadeTint, LUMA ), 1e-4 );
  float iL = dot( reflectedLight.indirectDiffuse, LUMA );
  reflectedLight.indirectDiffuse = mix( reflectedLight.indirectDiffuse, iL * tintDir, uShadeMix * shade );
  vec3 alb = mix( material.diffuseColor, vec3( dot( material.diffuseColor, LUMA ) ), 0.6 );
  reflectedLight.indirectDiffuse += alb * uShadeTint * shade;
  #ifdef LOOK_TINT_SPEC
  float sL = dot( reflectedLight.indirectSpecular, LUMA );
  reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, sL * tintDir, uShadeMix * ( 1.0 - sunVis ) );
  #endif
}
#endif
`;

const PATCHED = "__lookTint";

/** Patch one material (idempotent; chains any onBeforeCompile already on it). */
export function tintMaterial(m: THREE.Material) {
  const mm = m as THREE.MeshStandardMaterial & { [PATCHED]?: boolean };
  if (mm[PATCHED] || !(mm instanceof THREE.MeshStandardMaterial)) return;
  if (mm.userData.noTint) return;
  mm[PATCHED] = true;
  const prev = mm.onBeforeCompile;
  const prevKey = mm.customProgramCacheKey.bind(mm);
  mm.onBeforeCompile = (sh, r) => {
    prev.call(mm, sh, r);
    sh.uniforms.uShadeTint = SHADE.uShadeTint;
    sh.uniforms.uShadeMix = SHADE.uShadeMix;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uShadeTint;\nuniform float uShadeMix;")
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + TINT);
  };
  mm.customProgramCacheKey = () => prevKey() + "|lookTint3";
  mm.needsUpdate = true;
}

/** Patch every PBR material under a root (cheap to call each frame: already-patched materials are skipped). */
export function tintTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const mat = (o as THREE.Mesh).material;
    if (!mat) return;
    if (Array.isArray(mat)) mat.forEach(tintMaterial);
    else tintMaterial(mat);
  });
}
