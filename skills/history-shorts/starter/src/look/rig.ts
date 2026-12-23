// LookRig: the whole light + sky + reflection setup of the shared look, driven per frame.
//  - one warm sun (2048 PCF soft shadow, +/-22 frustum that follows the shot's subject), low hued ambient + hemisphere
//  - sky dome: 5 stops by elevation through untone(); sun disc (HDR, blooms) + additive halo in sunset/dawn
//  - linear fog in the horizon colour
//  - scene.environment = PMREM of the same sky (+ sun disc), so metal / glass / water reflect the real sky
//  - coloured shadows: every PBR material in the scene is patched (shadeTint.ts), uShadeTint set per mode
// Usage per frame: rig.update({ scene, gl, cam, mode, focus, shotKey, shotFwd }) and render <primitive object={rig.root}/>.
import * as THREE from "three";
import { LOOK_MODES, type LookModeId, type LookMode } from "./modes";
import { SHADE, tintTree } from "./shadeTint";
import { untone } from "./untone";

const D2R = THREE.MathUtils.degToRad;

const radialTex = (stops: [number, string][], size = 256) => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d")!;
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
// disc: hard-ish edge with a little limb softening; halo: long soft falloff (24 deg radius)
const DISC = () =>
  radialTex([
    [0, "rgba(255,255,255,1)"],
    [0.78, "rgba(255,255,255,1)"],
    [0.92, "rgba(255,255,255,0.35)"],
    [1, "rgba(255,255,255,0)"],
  ]);
const HALO = () =>
  radialTex([
    [0, "rgba(255,255,255,0.55)"],
    [0.08, "rgba(255,255,255,0.32)"],
    [0.25, "rgba(255,255,255,0.12)"],
    [0.55, "rgba(255,255,255,0.03)"],
    [1, "rgba(255,255,255,0)"],
  ]);

const skyMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: {
      c0: { value: new THREE.Color() },
      c1: { value: new THREE.Color() },
      c2: { value: new THREE.Color() },
      c3: { value: new THREE.Color() },
      c4: { value: new THREE.Color() },
      e: { value: new THREE.Vector4(0.07, 0.17, 0.35, 0.7) },
    },
    vertexShader:
      "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
    void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
      vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
      c = mix(c, c2, smoothstep(e.x, e.y, el));
      c = mix(c, c3, smoothstep(e.y, e.z, el));
      c = mix(c, c4, smoothstep(e.z, e.w, el));
      gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

export type LookUpdate = {
  scene: THREE.Scene;
  gl: THREE.WebGLRenderer;
  cam: THREE.PerspectiveCamera;
  mode: LookModeId;
  focus: THREE.Vector3; // shot subject: sun target + shadow frustum centre
  shotKey: string; // changes per shot: freezes the camera-relative sun
  shotFwd: THREE.Vector3; // the shot's base camera forward (e.g. p0 -> l0), used for camera-relative suns
  shadows?: boolean; // default true (false only for test masks)
  /** roots to patch for coloured shadows. Pass your world group: on the first render R3F has not attached
   *  <primitive> children to the scene yet, so patching only the scene would miss them. */
  tint?: THREE.Object3D[];
};

export class LookRig {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 3);
  ambient = new THREE.AmbientLight("#ffffff", 0.2);
  hemi = new THREE.HemisphereLight("#ffffff", "#000000", 0.3);
  fog = new THREE.Fog("#ffffff", 50, 380);
  private skyMat = skyMaterial();
  private sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), this.skyMat);
  private disc: THREE.Sprite;
  private halo: THREE.Sprite;
  // reflection capture: its own tiny scene with the same sky material + a disc
  private envScene = new THREE.Scene();
  private envDisc: THREE.Sprite;
  private envCache = new Map<string, THREE.Texture>();
  private pmrem: THREE.PMREMGenerator | null = null;
  private sunDirs = new Map<string, THREE.Vector3>();

  constructor() {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -22;
    sc.right = 22;
    sc.top = 22;
    sc.bottom = -22;
    sc.near = 1;
    sc.far = 400;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sky.scale.setScalar(1000);
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    const discTex = DISC(),
      haloTex = HALO();
    this.disc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: discTex, fog: false, depthWrite: false, transparent: true }),
    );
    this.halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        fog: false,
        depthWrite: false,
        transparent: true,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.disc.renderOrder = -9;
    this.halo.renderOrder = -8;
    for (const s of [this.disc, this.halo]) s.frustumCulled = false;
    this.root.add(this.sun, this.sun.target, this.ambient, this.hemi, this.sky, this.disc, this.halo);
    // env scene (cube camera at origin, radius inside PMREM's near/far 0.1..100)
    const envSky = new THREE.Mesh(this.sky.geometry, this.skyMat);
    envSky.scale.setScalar(50);
    this.envDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: discTex, fog: false, depthWrite: false, transparent: true }),
    );
    this.envScene.add(envSky, this.envDisc);
  }

  /** world-space unit vector towards the sun for this shot (frozen per shot for camera-relative modes) */
  sunDir(M: LookMode, shotKey: string, shotFwd: THREE.Vector3) {
    const key = shotKey + "|" + M.sun.frame + M.sun.az + "/" + M.sun.el;
    const hit = this.sunDirs.get(key);
    if (hit) return hit;
    let az = D2R(M.sun.az);
    if (M.sun.frame === "camera") az += Math.atan2(shotFwd.x, shotFwd.z); // 0 = along the camera's forward axis
    const el = D2R(M.sun.el);
    const d = new THREE.Vector3(
      Math.sin(az) * Math.cos(el),
      Math.sin(el),
      Math.cos(az) * Math.cos(el),
    ).normalize();
    this.sunDirs.set(key, d);
    return d;
  }

  update(o: LookUpdate) {
    const M = LOOK_MODES[o.mode];
    const dir = this.sunDir(M, o.shotKey, o.shotFwd);
    // ---- lights ----
    this.sun.color.set(M.sun.color);
    this.sun.intensity = M.sun.intensity;
    this.sun.castShadow = o.shadows !== false;
    this.sun.target.position.copy(o.focus);
    this.sun.position.copy(o.focus).addScaledVector(dir, 150);
    this.sun.target.updateMatrixWorld();
    this.ambient.color.set(M.ambient.color);
    this.ambient.intensity = M.ambient.intensity;
    this.hemi.color.set(M.hemi.sky);
    this.hemi.groundColor.set(M.hemi.ground);
    this.hemi.intensity = M.hemi.intensity;
    SHADE.uShadeTint.value.set(...M.shadeTint);
    SHADE.uShadeMix.value = M.shadeMix;
    tintTree(o.scene);
    for (const r of o.tint ?? []) tintTree(r);
    // ---- sky dome, fog ----
    const su = this.skyMat.uniforms;
    if (M.sky) {
      M.sky.c.forEach((h, i) => untone(h, su["c" + i].value as THREE.Color));
      const e = M.sky.e.map(D2R);
      (su.e.value as THREE.Vector4).set(e[1], e[2], e[3], e[4]);
    }
    this.sky.visible = !!M.sky;
    this.sky.position.copy(o.cam.position);
    if (M.fog) {
      untone(M.fog.color, this.fog.color);
      this.fog.near = M.fog.near;
      this.fog.far = M.fog.far;
      o.scene.fog = this.fog;
    } else o.scene.fog = null;
    o.scene.background = null;
    // ---- sun disc + halo (sprites sized by angular diameter at 900 m) ----
    const show = M.sunDisc && !!M.sky;
    this.disc.visible = this.halo.visible = show;
    if (show) {
      const R = 900;
      this.disc.position.copy(o.cam.position).addScaledVector(dir, R);
      this.disc.scale.setScalar(2 * R * Math.tan(D2R(1.7 / 2)) * 1.0);
      (this.disc.material as THREE.SpriteMaterial).color.setRGB(...M.discColor);
      this.halo.position.copy(this.disc.position);
      this.halo.scale.setScalar(2 * R * Math.tan(D2R(24)));
      untone(M.haloColor, (this.halo.material as THREE.SpriteMaterial).color).multiplyScalar(1.3);
    }
    // ---- reflections: PMREM of the sky (+ disc), cached per mode + sun direction ----
    o.scene.environment = M.sky ? this.envFor(o.gl, M, o.mode, dir) : this.interiorEnv(o.gl, M);
    o.scene.environmentIntensity = M.envIntensity;
  }

  private envFor(gl: THREE.WebGLRenderer, M: LookMode, mode: string, dir: THREE.Vector3) {
    const key = `${mode}|${dir.x.toFixed(3)},${dir.y.toFixed(3)},${dir.z.toFixed(3)}`;
    const hit = this.envCache.get(key);
    if (hit) return hit;
    this.envDisc.visible = M.sunDisc;
    this.envDisc.position.copy(dir).multiplyScalar(45);
    this.envDisc.scale.setScalar(2 * 45 * Math.tan(D2R(2.5)));
    (this.envDisc.material as THREE.SpriteMaterial).color.setRGB(...M.discColor);
    this.pmrem ??= new THREE.PMREMGenerator(gl);
    const rt = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 100);
    this.envCache.set(key, rt.texture);
    return rt.texture;
  }

  /** interiors: a warm-ceiling / dark-floor gradient so metals still read (no sky dome is shown) */
  private interiorEnv(gl: THREE.WebGLRenderer, M: LookMode) {
    const key = "interior|" + M.hemi.sky;
    const hit = this.envCache.get(key);
    if (hit) return hit;
    const su = this.skyMat.uniforms;
    const c = [M.hemi.ground, M.hemi.ground, M.ambient.color, M.hemi.sky, M.hemi.sky];
    c.forEach((h, i) => untone(h, su["c" + i].value as THREE.Color));
    (su.e.value as THREE.Vector4).set(D2R(4), D2R(12), D2R(30), D2R(60));
    this.envDisc.visible = false;
    this.pmrem ??= new THREE.PMREMGenerator(gl);
    const tex = this.pmrem.fromScene(this.envScene, 0.04, 0.1, 100).texture;
    this.envCache.set(key, tex);
    return tex;
  }
}

/** Character face fill: unshaded cream that lands on screen as #f4ecdc under the Neutral tone map
 *  (no sun, no sky reflection, no shadow tint). Use it for the head sphere. */
export const faceFillMaterial = (hex = "#f4ecdc") => {
  const m = new THREE.MeshBasicMaterial({ color: untone(hex), fog: false });
  m.userData.noTint = true;
  return m;
};
