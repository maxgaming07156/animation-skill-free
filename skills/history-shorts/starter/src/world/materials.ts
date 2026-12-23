// Procedural materials: triplanar texture-splatted ground (soil / grass / rock / mud, wet-dry roughness, cracks, caustics),
// planar-reflection lake water, backlit alpha-masked leaves, flow-mapped flood water.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { normalFrom, rnd } from "../characters/parts";
import { untone } from "../look";

export const NOISE = /* glsl */ `
float h13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ return vn(p)*0.5 + vn(p*2.03+7.1)*0.27 + vn(p*4.1+3.7)*0.15 + vn(p*8.3)*0.08; }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float crackD(vec2 p){ vec2 n = floor(p), f = fract(p), mg, mr; float md = 8.0;
  for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){ vec2 g=vec2(i,j), r=g+h22(n+g)-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;} }
  md = 8.0; for (int j=-2;j<=2;j++) for (int i=-2;i<=2;i++){ vec2 g=mg+vec2(i,j), r=g+h22(n+g)-f; if(dot(mr-r,mr-r)>0.00001) md=min(md,dot(0.5*(mr+r),normalize(r-mr))); } return md; }
float caustic(vec2 uv, float t){ vec2 p = mod(uv*6.28318, 6.28318) - 250.0, i = p; float c = 1.0;
  for (int n=0;n<5;n++){ float q = t*(1.0-(3.5/float(n+1))); i = p + vec2(cos(q-i.x)+sin(q+i.y), sin(q-i.y)+cos(q+i.x)); c += 1.0/length(vec2(p.x/(sin(i.x+q)/0.005), p.y/(cos(i.y+q)/0.005))); }
  c /= 5.0; c = 1.17 - pow(c, 1.4); return clamp(pow(abs(c), 8.0), 0.0, 1.6); }`;

// ---------------------------------------------------------------- tileable canvases
const wrapDots = (
  g: CanvasRenderingContext2D,
  S: number,
  n: number,
  seed: number,
  f: (x: number, y: number, i: number) => void,
) => {
  for (let i = 0; i < n; i++) {
    const x = rnd(seed + i) * S,
      y = rnd(seed + i + 5000) * S;
    for (const dx of [-S, 0, S])
      for (const dy of [-S, 0, S])
        if (x + dx > -90 && x + dx < S + 90 && y + dy > -90 && y + dy < S + 90) f(x + dx, y + dy, i);
  }
};
const canvas = (S: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  draw(c.getContext("2d", { willReadFrequently: true })!);
  return c;
};
const T = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 12;
  return t;
};
const blot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, c);
  q.addColorStop(1, c.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
type Layer = { c: THREE.Texture; n: THREE.Texture };
let layers: Record<"grass" | "rock" | "mud", Layer> | null = null;
const getLayers = () => {
  if (layers) return layers;
  const S = 512;
  const grassD = (g: CanvasRenderingContext2D, height: boolean) => {
    g.fillStyle = height ? "#404040" : "#4a5a26";
    g.fillRect(0, 0, S, S);
    if (!height)
      wrapDots(g, S, 70, 1, (x, y, i) =>
        blot(g, x, y, 40 + rnd(i) * 40, i % 3 ? "rgba(104,116,44,.35)" : "rgba(92,66,38,.45)"),
      );
    wrapDots(g, S, 2600, 40, (x, y, i) => {
      const a = rnd(i + 3) * 6.3,
        l = 10 + rnd(i + 9) * 16,
        k = i / 2600;
      g.strokeStyle = height
        ? `rgb(${70 + k * 160},${70 + k * 160},${70 + k * 160})`
        : `hsl(${64 + rnd(i) * 34},${36 + rnd(i + 2) * 22}%,${17 + k * 24}%)`;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(
        x + Math.cos(a) * l * 0.5,
        y + Math.sin(a) * l * 0.5 - 3,
        x + Math.cos(a + 0.5) * l,
        y + Math.sin(a + 0.5) * l,
      );
      g.stroke();
    });
  };
  const rockD = (g: CanvasRenderingContext2D, height: boolean) => {
    g.fillStyle = height ? "#808080" : "#8a7c68";
    g.fillRect(0, 0, S, S);
    wrapDots(g, S, 150, 3, (x, y, i) =>
      blot(
        g,
        x,
        y,
        22 + rnd(i) * 66,
        height
          ? i % 2
            ? "rgba(235,235,235,.35)"
            : "rgba(20,20,20,.38)"
          : i % 3 === 0
            ? "rgba(176,150,116,.45)"
            : i % 3 === 1
              ? "rgba(74,66,62,.42)"
              : "rgba(120,124,84,.3)",
      ),
    );
    wrapDots(g, S, 46, 90, (x, y, i) => {
      g.strokeStyle = height ? "rgba(0,0,0,.75)" : "rgba(46,36,32,.6)";
      g.lineWidth = 1.5 + rnd(i) * 3;
      g.beginPath();
      g.moveTo(x, y);
      let a = rnd(i + 8) * 6.3,
        px = x,
        py = y;
      for (let k = 0; k < 5; k++) {
        a += (rnd(i * 9 + k) - 0.5) * 1.5;
        px += Math.cos(a) * 17;
        py += Math.sin(a) * 17;
        g.lineTo(px, py);
      }
      g.stroke();
    });
  };
  const mudD = (g: CanvasRenderingContext2D, height: boolean) => {
    g.fillStyle = height ? "#707070" : "#5e4630";
    g.fillRect(0, 0, S, S);
    wrapDots(g, S, 130, 5, (x, y, i) =>
      blot(
        g,
        x,
        y,
        24 + rnd(i) * 60,
        height
          ? i % 2
            ? "rgba(240,240,240,.4)"
            : "rgba(10,10,10,.4)"
          : i % 2
            ? "rgba(122,92,60,.45)"
            : "rgba(52,36,24,.45)",
      ),
    );
    wrapDots(g, S, 420, 60, (x, y, i) => {
      const r = 1.5 + rnd(i) * 5;
      g.fillStyle = height
        ? `rgba(${rnd(i) > 0.4 ? "230,230,230" : "20,20,20"},.6)`
        : `rgba(${i % 2 ? "140,112,80" : "40,28,18"},.5)`;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.7, rnd(i) * 3, 0, 7);
      g.fill();
    });
  };
  const mk = (d: typeof grassD, k: number): Layer => ({
    c: T(canvas(S, (g) => d(g, false))),
    n: normalFrom(
      canvas(S, (g) => d(g, true)),
      k,
      [1, 1],
    ),
  });
  return (layers = { grass: mk(grassD, 2.6), rock: mk(rockD, 5), mud: mk(mudD, 3.4) });
};

export type GroundU = Record<
  "uMudTop" | "uWet" | "uCrack" | "uCaus" | "uT" | "uGrass" | "uWaterY" | "uScale",
  { value: number }
>;
export const groundU = (o: Partial<Record<keyof GroundU, number>> = {}): GroundU =>
  Object.fromEntries(
    Object.entries({
      uMudTop: -99,
      uWet: 0.5,
      uCrack: 0,
      uCaus: 0,
      uT: 0,
      uGrass: 1,
      uWaterY: -99,
      uScale: 0.42,
      ...o,
    }).map(([k, v]) => [k, { value: v }]),
  ) as GroundU;
/** texture splatting: soil/grass, rock on slopes, mud below a level; all triplanar (no stretching on cliffs) */
export const groundMat = (u: GroundU, base = "#ffffff") => {
  const L = getLayers(),
    m = new THREE.MeshStandardMaterial({ color: base, roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, {
      gC: { value: L.grass.c },
      gN: { value: L.grass.n },
      rC: { value: L.rock.c },
      rN: { value: L.rock.n },
      mC: { value: L.mud.c },
      mN: { value: L.mud.n },
    });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 wP; varying vec3 wN;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nwP = (modelMatrix * vec4(position,1.0)).xyz; wN = normalize(mat3(modelMatrix) * normal);",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
      varying vec3 wP; varying vec3 wN; uniform float uMudTop,uWet,uCrack,uCaus,uT,uGrass,uWaterY,uScale; uniform sampler2D gC,gN,rC,rN,mC,mN; ${NOISE}
      vec3 gW; float gRough = 0.95; vec3 gNrm;
      vec3 tri(sampler2D t, vec3 p){ return texture2D(t,p.zy).rgb*gW.x + texture2D(t,p.xz).rgb*gW.y + texture2D(t,p.xy).rgb*gW.z; }
      vec3 triN(sampler2D t, vec3 p, vec3 n, float k){ vec2 a=(texture2D(t,p.zy).xy*2.0-1.0)*k, b=(texture2D(t,p.xz).xy*2.0-1.0)*k, c=(texture2D(t,p.xy).xy*2.0-1.0)*k; return normalize(n + vec3(0.0,a.y,a.x)*gW.x + vec3(b.x,0.0,-b.y)*gW.y + vec3(c.x,c.y,0.0)*gW.z); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      { vec3 N = normalize(wN); gW = pow(abs(N), vec3(5.0)); gW /= gW.x+gW.y+gW.z; vec3 p = wP*uScale; float n1 = fbm3(wP*0.22), n2 = fbm3(wP*1.7);
        float rock = smoothstep(0.24, 0.42, 1.0-N.y + (n1-0.5)*0.34 + (n2-0.5)*0.12);
        float mud = 1.0 - smoothstep(-0.5, 0.35, wP.y - uMudTop + (n1-0.5)*2.2 + (n2-0.5)*0.7);
        float bare = clamp(1.0-uGrass + smoothstep(0.54,0.66,n1+(n2-0.5)*0.3)*0.65, 0.0, 1.0);
        vec3 far = vec3(0.82 + 0.36*n1);                                                     // breaks up tiling
        float df = smoothstep(8.0,45.0,distance(cameraPosition,wP)); vec3 mu = mix(tri(mC,p*0.8), tri(mC,p.zyx*0.17+0.3), df*0.8)*1.35, gr = mix(mix(tri(gC,p),tri(gC,p.zyx*0.23+0.4),df*0.7), mu*1.05, bare), ro = mix(tri(rC,p*0.55), tri(rC,p.zyx*0.14+0.2), df*0.6);
        vec3 c = mix(gr, ro, rock); vec3 nn = normalize(mix(mix(triN(gN,p,N,0.75), triN(mN,p*0.8,N,0.9), bare), triN(rN,p*0.55,N,1.15), rock));
        gRough = mix(mix(0.95, 0.9, bare), 0.86, rock);
        float wetN = smoothstep(0.38, 0.62, fbm3(wP*0.55+4.0)*0.75+n2*0.25);
        vec3 dry = mu*vec3(1.75,1.62,1.45), wet = mu*vec3(0.62,0.56,0.52);
        float w = clamp(uWet*1.6 - (1.0-wetN)*0.75, 0.0, 1.0); vec3 mc = mix(dry, wet, w); vec3 mn = triN(mN,p*0.8,N, mix(1.0,0.35,w));
        if (uCrack > 0.0 && mud > 0.0) { float d = min(crackD(wP.xz*1.15 + (n2-0.5)*0.35), crackD(wP.xz*3.1 + 5.0)*0.42 + 0.02); float k = (1.0 - smoothstep(0.012, 0.055, d))*uCrack; mc *= 1.0 - 0.82*k; mc *= 1.0 + 0.16*smoothstep(0.02,0.18,d)*uCrack; }
        c = mix(c, mc, mud); nn = normalize(mix(nn, mn, mud)); gRough = mix(gRough, mix(0.93, 0.17, w), mud);      // roughness map: puddle-wet vs baked dry
        float edge = smoothstep(0.55, 0.0, abs(wP.y-uWaterY-0.12)); c *= 1.0 - 0.42*edge; gRough = mix(gRough, 0.32, edge*0.8);
        gNrm = nn; diffuseColor.rgb *= c * far; }`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
      .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(gNrm, 0.0)).xyz);")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        if (uCaus > 0.0) { float under = smoothstep(0.02, 0.35, uWaterY - wP.y); float ca = caustic(wP.xz*0.16 + wP.y*0.05, uT*0.6)*0.65 + caustic(wP.xz*0.10+3.0, uT*0.42)*0.5; totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0,0.96,0.78) * ca * uCaus * under * clamp(gNrm.y,0.0,1.0); }`,
      );
  };
  m.customProgramCacheKey = () => "ground4";
  return m;
};
/** adds the caustic net to any standard material (sunken gold, stones) */
export const causticOn = (m: THREE.MeshStandardMaterial, u: GroundU, k = 1) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCaus: u.uCaus, uT: u.uT });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 cP;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n#ifdef USE_INSTANCING\n cP = (modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;\n#else\n cP = (modelMatrix*vec4(transformed,1.0)).xyz;\n#endif",
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 cP; uniform float uCaus,uT; ${NOISE}`)
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*(caustic(cP.xz*0.16+cP.y*0.05,uT*0.6)*0.65+caustic(cP.xz*0.10+3.0,uT*0.42)*0.5)*uCaus*${k.toFixed(2)};`,
      );
  };
  m.customProgramCacheKey = () => "caus" + k;
  return m;
};

// ---------------------------------------------------------------- lake: planar reflection + Fresnel + depth colour + soft shore
export class Lake {
  mesh: Reflector;
  u: Record<string, { value: unknown }>;
  constructor(geo: THREE.BufferGeometry, y: number) {
    this.mesh = new Reflector(geo, {
      textureWidth: 900,
      textureHeight: 1600,
      clipBias: 0.002,
      multisample: 4,
      shader: {
        name: "LakeShader",
        uniforms: {
          color: { value: null },
          tDiffuse: { value: null },
          textureMatrix: { value: null },
          uT: { value: 0 },
          uSun: { value: new THREE.Vector3(0, 1, 0) },
          uSunC: { value: new THREE.Color("#ffd9a0") },
          uDeep: { value: new THREE.Color("#0b3a34") },
          uShal: { value: new THREE.Color("#4f8a6a") },
          uRip: { value: 1 },
          uFogC: { value: new THREE.Color() },
          uFog: { value: new THREE.Vector2(25, 300) },
          uDist: { value: new THREE.Vector4(0, 0, 0, 0) },
          uRise: { value: 0 },
        },
        vertexShader:
          "attribute float aDepth; uniform float uRise; uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; varying float vD; varying float vZ; void main(){ vU = textureMatrix*vec4(position,1.0); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vD = aDepth + uRise; vec4 mv = viewMatrix*w; vZ = -mv.z; gl_Position = projectionMatrix*mv; }",
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uT,uRip; uniform vec3 uSun,uSunC,uDeep,uShal,uFogC; uniform vec2 uFog; uniform vec4 uDist; varying vec4 vU; varying vec3 vW; varying float vD; varying float vZ; ${NOISE}
        float hgt(vec2 p){ return vn(vec3(p*0.9, uT*0.35))*0.55 + vn(vec3(p*2.3+4.0, uT*0.6))*0.28 + vn(vec3(p*6.1, uT*0.9))*0.10; }
        void main(){ float lod = clamp(1.0 - vZ/90.0, 0.08, 1.0); vec2 q = vW.xz; float e = 0.06; float h0 = hgt(q), hx = hgt(q+vec2(e,0.0)), hz = hgt(q+vec2(0.0,e));
          vec2 g = vec2(hx-h0, hz-h0)/e*0.10*uRip; float r = length(q-uDist.xy); g += (r>0.01 ? normalize(q-uDist.xy) : vec2(0.0))*cos(r*5.0-uT*7.0)*0.22*uDist.z*exp(-r*0.42);   // rings round the raft / boots
          vec3 N = normalize(vec3(-g.x*lod, 1.0, -g.y*lod)); vec3 V = normalize(cameraPosition - vW); float nv = clamp(dot(N,V),0.0,1.0);
          float F = 0.03 + 0.97*pow(1.0-nv, 5.0); F = clamp(F*0.95 + 0.10, 0.0, 0.96);
          vec4 uv = vU; uv.xy += N.xz*uv.w*0.16; vec3 refl = texture2DProj(tDiffuse, uv).rgb;
          vec3 body = mix(uShal, uDeep, smoothstep(0.1, 2.6, vD)); vec3 c = mix(body, refl, F);
          vec3 H = normalize(V+normalize(uSun)); c += uSunC*pow(max(dot(N,H),0.0), 900.0)*5.0*lod;
          float shore = 1.0-smoothstep(0.0, 0.07, vD + (vn(vec3(q*3.0,uT*0.4))-0.5)*0.12); shore *= 1.0-uDist.w; c = mix(c, vec3(0.8,0.86,0.82), shore*0.30);
          float a = clamp(mix(0.30, 1.0, smoothstep(0.0, 1.5, vD)) + F*0.6 + shore*0.3, 0.0, 1.0);
          c = mix(c, uFogC, smoothstep(uFog.x, uFog.y, vZ)); gl_FragColor = vec4(c, a); }`,
      },
    });
    const m = this.mesh.material as THREE.ShaderMaterial;
    m.transparent = true;
    m.depthWrite = true;
    this.u = m.uniforms as never;
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = y;
    this.mesh.userData.cannotReceiveAO = true;
  }
}

// ---------------------------------------------------------------- leaves: alpha mask + light shining through (subsurface)
export const leafMat = (map: THREE.Texture, color = "#ffffff", back = 1) => {
  const m = new THREE.MeshStandardMaterial({
    map,
    color,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = WIND;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uWind; attribute float aSway;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x*0.7 + instanceMatrix[3].z*0.9; transformed.x += sin(uWind*1.6+ph+position.y)*0.05*aSway; transformed.z += cos(uWind*1.25+ph+position.x)*0.04*aSway;
      #endif`,
      );
    s.fragmentShader = s.fragmentShader.replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
      { vec3 Ls = directionalLights[0].direction; float th = pow(clamp(dot(normalize(vViewPosition), -Ls),0.0,1.0), 2.0)*0.8 + 0.28*clamp(-dot(geometryNormal,Ls),0.0,1.0);
        reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.25,1.15,0.45) * th * sunVis * ${(0.55 * back).toFixed(2)}; }`,
    );
  };
  m.customProgramCacheKey = () => "leaf2" + back;
  return m;
};
export const WIND = { value: 0 };

// ---------------------------------------------------------------- flood: flow map (direction painted in a texture) + turbulence foam, two-phase blended
export const flowTex = () => {
  const S = 256,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!,
    im = g.createImageData(S, S);
  const rocks = [
    [0.3, 0.3, 0.09],
    [0.72, 0.45, 0.08],
    [0.4, 0.68, 0.1],
    [0.66, 0.85, 0.07],
  ];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = x / S,
        v = y / S;
      let fx = (0.5 - u) * 0.25,
        fy = 1,
        foam = Math.pow(Math.abs(u - 0.5) * 2, 4);
      for (const [a, b, r] of rocks) {
        const dx = u - a,
          dy = v - b,
          d = Math.hypot(dx, dy) + 1e-4,
          k = Math.exp(-(d * d) / (r * r * 1.6));
        fx += (dx / d) * k * 1.4;
        fy *= 1 - 0.7 * k;
        foam +=
          Math.exp(-(d * d) / (r * r)) * 0.9 +
          (dy > 0 ? Math.exp(-Math.pow(dx / (r * 0.8), 2) - dy * 5) * 0.6 : 0);
      }
      const l = Math.hypot(fx, fy),
        i = (y * S + x) * 4;
      im.data[i] = ((fx / l) * 0.5 + 0.5) * 255;
      im.data[i + 1] = ((fy / l) * 0.5 + 0.5) * 255;
      im.data[i + 2] = Math.min(1, foam) * 255;
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
export const floodMat = () => {
  const u = { uT: { value: 0 }, uFlow: { value: flowTex() }, uFront: { value: 1 }, uCalm: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color: "#c3cfd0", roughness: 0.3, transparent: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec2 fU; varying vec3 fP; uniform float uT,uCalm; ${NOISE}`,
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfU = uv; { float n = fbm3(vec3(position.x*0.8, position.z*0.6 - uT*5.0, uT*1.2)); transformed.y += (n-0.45)*mix(1.5,0.06,uCalm); } fP = transformed;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec2 fU; varying vec3 fP; uniform float uT,uFront,uCalm; uniform sampler2D uFlow; ${NOISE}
      float turb(vec2 p){ float a = 0.0, k = 0.5; for (int i=0;i<4;i++){ a += abs(vn(vec3(p, uT*0.8))*2.0-1.0)*k; p *= 2.1; k *= 0.5; } return a; }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      { vec4 fl = texture2D(uFlow, fU); vec2 dir = fl.xy*2.0-1.0; float sp = mix(1.9, 0.2, uCalm); float p0 = fract(uT*sp), p1 = fract(uT*sp+0.5); vec2 q = vec2(fP.x*1.0, (fP.z - fP.y*1.6)*0.42);
        float a = turb(q - dir*p0*2.6), b = turb(q - dir*p1*2.6 + 7.0); float tb = mix(a, b, abs(p0-0.5)*2.0);
        float front = smoothstep(uFront+0.02, uFront-0.06, fU.y + (tb-0.5)*0.12); float lace = smoothstep(0.50, 0.16, tb); float foam = clamp(lace*(0.65 + smoothstep(uFront-0.25, uFront, fU.y)*0.6) + fl.z*0.22 + smoothstep(1.5,2.9,fP.y)*0.45, 0.0, 1.0)*(1.0-uCalm*0.85);
        diffuseColor.rgb = mix(mix(vec3(0.20,0.15,0.09), vec3(0.10,0.27,0.24), 0.45), mix(vec3(0.42,0.58,0.58), vec3(0.80,0.84,0.82), lace), foam); diffuseColor.a = front*mix(1.0,0.72,uCalm); if (diffuseColor.a < 0.02) discard; }`,
      );
  };
  m.customProgramCacheKey = () => "flood2";
  return { m, u };
};
export const U = (h: string) => untone(h);
