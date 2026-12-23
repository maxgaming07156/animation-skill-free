// Volumetric fog + volumetric light: marches the view ray through a noisy height fog and samples the sun's real shadow map,
// so trees, people and cave mouths carve true light shafts. Runs before bloom and tone mapping.
import * as THREE from "three";
import { Effect, EffectAttribute, BlendFunction, ShaderPass } from "postprocessing";
import { NOISE } from "./materials";
export type Atmos = {
  den: number;
  top: number;
  soft: number;
  far: number;
  sun: number;
  amb: string;
  lit: string;
  aniso?: number;
  drift?: number;
  flat?: number;
};
export class AtmosEffect extends Effect {
  constructor(private light: THREE.DirectionalLight) {
    super(
      "Atmos",
      /* glsl */ `
      uniform mat4 uInv, uShM; uniform vec3 uCam, uDir, uAmb, uLit; uniform sampler2D uSh; uniform float uDen,uTop,uSoft,uFar,uSun,uTime,uG,uHas,uDrift,uFlat; ${NOISE}
      float unpk(vec4 v){ return dot(v, vec4(255.0/256.0, 255.0/65536.0, 255.0/16777216.0, 1.0/16777216.0)); }
      float vis(vec3 p){ if (uHas < 0.5) return 1.0; vec4 q = uShM*vec4(p,1.0); q.xyz /= q.w; if (any(lessThan(q.xyz,vec3(0.0))) || any(greaterThan(q.xyz,vec3(1.0)))) return 1.0; return step(q.z-0.0008, unpk(texture2D(uSh,q.xy))); }
      void mainImage(const in vec4 ic, const in vec2 uv, const in float depth, out vec4 oc){
        if (uDen <= 0.0) { oc = ic; return; }
        vec4 w = uInv*vec4(vec3(uv,depth)*2.0-1.0,1.0); vec3 e = w.xyz/w.w - uCam; float L = min(length(e), uFar); vec3 d = normalize(e);
        float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715)))); const int N = 34; float st = L/float(N); float T = 1.0; vec3 S = vec3(0.0);
        float c = dot(d,uDir), g = uG, ph = (1.0-g*g)/pow(1.0+g*g-2.0*g*c,1.5)*0.35;
        for (int i=0;i<N;i++){ vec3 p = uCam + d*(float(i)+j)*st; float h = 1.0-smoothstep(uTop-uSoft,uTop+uSoft,p.y);
          float n = mix(smoothstep(0.30,0.72, fbm3(vec3(p.x*0.09-uTime*0.10*uDrift, p.y*0.22, p.z*0.09+uTime*0.05*uDrift))), 0.5, uFlat);
          float a = 1.0-exp(-uDen*h*n*2.0*st); if (a > 0.0005) { S += T*a*(uAmb + uLit*uSun*ph*vis(p)); T *= 1.0-a; } }
        oc = vec4(ic.rgb*T + S, ic.a); }`,
      {
        blendFunction: BlendFunction.SRC,
        attributes: EffectAttribute.DEPTH,
        uniforms: new Map<string, THREE.Uniform>(
          Object.entries({
            uInv: new THREE.Matrix4(),
            uShM: new THREE.Matrix4(),
            uCam: new THREE.Vector3(),
            uDir: new THREE.Vector3(),
            uAmb: new THREE.Color(),
            uLit: new THREE.Color(),
            uSh: null,
            uDen: 0,
            uTop: 0,
            uSoft: 1,
            uFar: 60,
            uSun: 1,
            uTime: 0,
            uG: 0.5,
            uHas: 0,
            uDrift: 1,
            uFlat: 0,
          }).map(([k, v]) => [k, new THREE.Uniform(v)]),
        ),
      },
    );
  }
  cfg(a: Atmos | null, cam: THREE.PerspectiveCamera, dir: THREE.Vector3, t: number) {
    const u = this.uniforms,
      S = (k: string, v: unknown) => {
        u.get(k)!.value = v;
      };
    if (!a) {
      S("uDen", 0);
      return;
    }
    (u.get("uInv")!.value as THREE.Matrix4)
      .multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      .invert();
    (u.get("uCam")!.value as THREE.Vector3).copy(cam.position);
    (u.get("uDir")!.value as THREE.Vector3).copy(dir);
    (u.get("uAmb")!.value as THREE.Color).set(a.amb);
    (u.get("uLit")!.value as THREE.Color).set(a.lit);
    S("uDen", a.den * 0.42);
    (u.get("uAmb")!.value as THREE.Color).multiplyScalar(0.55);
    S("uTop", a.top);
    S("uSoft", a.soft);
    S("uFar", a.far);
    S("uSun", a.sun);
    S("uTime", t);
    S("uG", a.aniso ?? 0.55);
    S("uDrift", a.drift ?? 1);
    S("uFlat", a.flat ?? 0);
  }
  update() {
    const s = this.light.shadow;
    if (s.map) {
      this.uniforms.get("uSh")!.value = s.map.texture;
      (this.uniforms.get("uShM")!.value as THREE.Matrix4).copy(s.matrix);
      this.uniforms.get("uHas")!.value = 1;
    }
  }
}

/** Guard before bloom: one NaN/Inf pixel would be spread into a black square by the blur. Bit test, because GPUs may optimise x != x away. */
export const cleanPass = () =>
  new ShaderPass(
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: { inputBuffer: { value: null } },
      depthTest: false,
      depthWrite: false,
      vertexShader:
        "out vec2 vUv; void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy,1.0,1.0); }",
      fragmentShader: `
  uniform highp sampler2D inputBuffer; in vec2 vUv; out highp vec4 oc;
  bool bad(vec4 c){ uvec4 b = floatBitsToUint(c) & uvec4(0x7f800000u); return any(equal(b, uvec4(0x7f800000u))); }
  void main(){ vec4 c = texture(inputBuffer, vUv); if (bad(c)) { vec2 px = 1.0/vec2(textureSize(inputBuffer,0)); vec4 s = vec4(0.0); float n = 0.0; for (int y=-2;y<=2;y++) for (int x=-2;x<=2;x++){ vec4 q = texelFetch(inputBuffer, ivec2(gl_FragCoord.xy)+ivec2(x,y), 0); if (!bad(q)) { s += q; n += 1.0; } } c = n > 0.0 ? s/n : vec4(0.0,0.0,0.0,1.0); } oc = c; }`,
    }),
    "inputBuffer",
  );
