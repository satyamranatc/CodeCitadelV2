import {
  BufferAttribute, BufferGeometry, Color, CustomBlending, DataTexture, DataUtils, EquirectangularReflectionMapping, ExtrudeGeometry, Group, HalfFloatType, LinearFilter, MathUtils, Mesh, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor,
  PlaneGeometry, PMREMGenerator, Points, RedFormat, RepeatWrapping, RGBAFormat, ShaderMaterial, TorusGeometry, Vector3, VideoTexture, type Scene, type Texture, type WebGLRenderer, type WebGLRenderTarget,
} from "three";
import { clamp } from "@/lib/aethria-shape";
import { manShader, starShape, type Far } from "./aethria-body";

/** Somebody's head on the screen, in pixels: the nose, the top of the forehead, how wide the face is, and how far it leans. */
export interface HeadSpot { x: number; y: number; top: { x: number; y: number }; wide: number; roll: number }
const DUST = 300, W = 128, H = 64;

/**
 * What makes Aethria belong to the room it stands in. The glass bends the camera's own picture, its polish reflects it, light hangs in the air
 * around it, and it can pass behind the person. All of it is worked out here on the device, from the picture that is already on the screen.
 */
export function makeMagic({ scene, renderer, far, video, studio }: { scene: Scene; renderer: WebGLRenderer; far: Far; video: HTMLVideoElement; studio: Texture }) {
  const owned: { dispose(): void }[] = [], keep = <X extends { dispose(): void }>(x: X) => { owned.push(x); return x; };

  /* ---- What is seen through the glass. It is drawn only for the glass: the page itself already shows the picture, sharp and at full size. ---- */
  const film = keep(new VideoTexture(video)); film.generateMipmaps = false;
  const wallMat = keep(new ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uFilm: { value: film }, uOn: { value: 0 }, uAt: { value: far.uManAt.value.clone() }, uPage: { value: new Color("#f7f8fc") } },
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy + 0.5; gl_Position = vec4(position.xy * 2.0, 0.999, 1.0); }",
    fragmentShader: "uniform sampler2D uFilm; uniform float uOn; uniform vec4 uAt; uniform vec3 uPage; varying vec2 vAt; void main() { vec3 c = texture2D(uFilm, vAt * uAt.xy + uAt.zw).rgb; c = mix(c * 0.0773993808, pow(c * 0.9478672986 + 0.0521327014, vec3(2.4)), step(0.04045, c)); vec3 page = uPage * (0.82 + 0.24 * vAt.y); gl_FragColor = vec4(mix(page, c, uOn), 1.0); }",
  })), wall = new Mesh(keep(new PlaneGeometry(1, 1)), wallMat);
  wall.renderOrder = -100; wall.frustumCulled = false; wall.onBeforeRender = (r) => { wallMat.colorWrite = r.getRenderTarget() !== null; }; scene.add(wall);

  /* ---- What the polish reflects: the room in the picture all around, with two soft lamps so that it still sparkles. ---- */
  const maker = new PMREMGenerator(renderer), small = document.createElement("canvas"); small.width = W / 2; small.height = H; const brush = small.getContext("2d", { willReadFrequently: true });
  const light = new Float32Array(W * H * 3), half = new Uint16Array(W * H * 4).fill(DataUtils.toHalfFloat(1)), round = keep(new DataTexture(half, W, H, RGBAFormat, HalfFloatType)); round.mapping = EquirectangularReflectionMapping; round.minFilter = round.magFilter = LinearFilter; round.wrapS = RepeatWrapping;
  const lamp = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const up = (y / H - 0.5) * 180, a = (x / W) * 360, box = (a0: number, u0: number, wide: number, tall: number) => clamp(1.6 - Math.hypot((((a - a0 + 540) % 360) - 180) / wide, (up - u0) / tall), 0, 1); lamp[y * W + x] = 13 * box(130, 48, 24, 13) + 8 * box(40, 34, 12, 22) + 1.5 * clamp((up - 60) / 20, 0, 1); }
  const decode = Array.from({ length: 256 }, (_, i) => ((i / 255 + 0.055) / 1.055) ** 2.4);
  let around: WebGLRenderTarget | null = null, wait = 0, first = true;
  function reflect(dt: number) {
    if ((wait -= dt) > 0 || !brush || video.readyState < 2) return; wait = 0.8;
    try {
      brush.drawImage(video, 0, 0, W / 2, H); const d = brush.getImageData(0, 0, W / 2, H).data, soft = first ? 1 : 0.45; first = false;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        // The picture once for the half in front, and once more turned round for the half nobody sees.
        const u = x < W / 2 ? x : W - 1 - x, p = ((H - 1 - y) * (W / 2) + u) * 4, i = y * W + x;
        for (let c = 0; c < 3; c++) { const now = decode[d[p + c]!]! * 1.15 + lamp[i]!, k = i * 3 + c; light[k]! += (now - light[k]!) * soft; half[i * 4 + c] = DataUtils.toHalfFloat(light[k]!); }
      }
      round.needsUpdate = true; around = maker.fromEquirectangular(round, around as never); scene.environment = around.texture;
    } catch { /* The studio's light will do. */ }
  }

  /* ---- Who stands in front of it. ---- */
  let man: DataTexture | null = null, hide = 0;
  /** Which part of the picture is on the screen, as a scale and a start for places from the bottom left. `up` is for a picture whose first line is at the bottom. */
  function fit(w: number, h: number, mirrored: boolean) {
    const pw = video.videoWidth || w, ph = video.videoHeight || h, k = Math.max(w / pw, h / ph), x = w / (pw * k), y = h / (ph * k), m = mirrored ? -1 : 1;
    wallMat.uniforms.uAt!.value.set(m * x, y, 0.5 - (m * x) / 2, 0.5 - y / 2); far.uManAt.value.set(m * x, -y, 0.5 - (m * x) / 2, 0.5 + y / 2); renderer.getDrawingBufferSize(far.uPix.value);
  }

  /* ---- Light in the air. Added on top of the camera's picture, and laid over the page's own light background. ---- */
  const at = new Float32Array(DUST * 3), hue = new Float32Array(DUST * 3), look = new Float32Array(DUST * 2), grains = Array.from({ length: DUST }, () => ({ v: new Vector3(), age: 9, long: 1, size: 0, pull: 0 })); let next = 0;
  const cloud = keep(new BufferGeometry()); cloud.setAttribute("position", new BufferAttribute(at, 3)); cloud.setAttribute("aHue", new BufferAttribute(hue, 3)); cloud.setAttribute("aLook", new BufferAttribute(look, 2));
  const dustMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor, uniforms: { ...far, uSolid: { value: 1 } },
    vertexShader: "attribute vec3 aHue; attribute vec2 aLook; uniform vec2 uPix; varying vec3 vHue; varying float vLife; void main() { vHue = aHue; vLife = aLook.y; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = min(90.0, aLook.x * uPix.y * projectionMatrix[1][1] / max(0.05, -p.z)); }",
    fragmentShader: `${manShader.head} uniform float uSolid; varying vec3 vHue; varying float vLife; void main() { vec2 p = (gl_PointCoord - 0.5) * 2.0; float d = dot(p, p); if (d > 1.0 || vLife <= 0.0) discard; float ray = max(0.0, 1.0 - abs(p.x * p.y) * 60.0) * (1.0 - d) * 0.35, a = (exp(-d * 9.0) + ray) * vLife; ${manShader.part} a *= 1.0 - man; gl_FragColor = vec4(mix(vHue, vec3(1.0), exp(-d * 26.0) * 0.8) * a, a * uSolid); }`,
  })), dust = new Points(cloud, dustMat); dust.frustumCulled = false; dust.renderOrder = 20; scene.add(dust);
  const HUES = ["#ffd76a", "#8fdcff", "#c9b6ff", "#ffffff", "#f5b8ff"].map((c) => new Color(c)), DEEP = ["#e0a21c", "#2fa8e6", "#6d5ef0", "#8b7bff", "#cf6fe6"].map((c) => new Color(c)); let solid = true;
  function grain(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, long: number, colour = Math.floor(Math.random() * 5), pull = 1.6) {
    const i = next++ % DUST, g = grains[i]!, c = (solid ? DEEP : HUES)[colour % 5]!; at.set([x, y, z], i * 3); hue.set([c.r, c.g, c.b], i * 3); g.v.set(vx, vy, vz); g.age = 0; g.long = long; g.size = size; g.pull = pull;
  }
  const any = (n: number) => (Math.random() - 0.5) * 2 * n;

  /* ---- The halo you may wear. ---- */
  const metal = keep(new MeshStandardMaterial({ color: "#f3bd3a", metalness: 1, roughness: 0.16, emissive: "#a86a10", emissiveIntensity: 0.3 })), mine = new Group(), hoop = new Mesh(keep(new TorusGeometry(0.62, 0.045, 18, 96)), metal), top = new Mesh(keep(starShape(0.26) as ExtrudeGeometry), metal); hoop.rotation.x = Math.PI / 2 - 0.24; top.position.y = 0.24; mine.add(hoop, top); mine.visible = false; scene.add(mine);
  let worn = 0, wearing = false, turn = 0;

  return {
    fit, grain, any, film,
    /** The colour of the page, for the glass to look through when there is no camera. */
    page(css: string) { try { (wallMat.uniforms.uPage!.value as Color).setStyle(css); } catch { /* The usual one. */ } },
    /** The person's outline, 0 to 255, first line at the top. */
    man(data: Uint8Array, w: number, h: number) {
      if (!man || man.image.width !== w || man.image.height !== h) { man?.dispose(); man = new DataTexture(new Uint8Array(w * h), w, h, RedFormat); man.minFilter = man.magFilter = LinearFilter; man.unpackAlignment = 1; far.uMan.value = man; }
      const kept = man.image.data as Uint8Array; for (let i = 0; i < kept.length; i++) kept[i] = (kept[i]! * 2 + data[i]! * 5) / 7; man.needsUpdate = true;
    },
    /** True while the person covers it. */
    behind(on: boolean) { hide = on && man ? 1 : 0; },
    /** Wear the halo, or take it off. */
    wear(on: boolean) { wearing = on; if (on) turn = 9; },
    /** Puts the halo on a head: where its middle is, how large one face is there, and how far it leans. */
    crown(p: Vector3 | null, wide: number, roll: number, dt: number) {
      worn = MathUtils.damp(worn, wearing && p ? 1 : 0, 9, dt); turn = MathUtils.damp(turn, 0.7, 1.6, dt); mine.visible = worn > 0.02; if (!mine.visible) return;
      if (p) { mine.position.lerp(p, worn < 0.1 ? 1 : 1 - Math.exp(-26 * dt)); mine.scale.setScalar(wide * worn * (1 + 0.25 * Math.sin(worn * Math.PI))); mine.rotation.z = MathUtils.damp(mine.rotation.z, roll, 18, dt); } top.rotation.y += turn * dt * 2.2;
      if (Math.random() < 0.25) grain(mine.position.x + any(wide * 0.6), mine.position.y + any(wide * 0.15), mine.position.z, any(0.04), 0.08, 0, 0.014, 0.9, 0, 0.3);
    },
    tick(dt: number, way: "film" | "page" | "none") {
      const on = way === "film" && video.readyState >= 2; wallMat.uniforms.uOn!.value = on ? 1 : 0; wall.visible = way !== "none"; solid = way === "page"; dustMat.uniforms.uSolid!.value = solid ? 1 : 0;
      if (on) reflect(dt); else if (!first) { first = true; wait = 0; scene.environment = studio; }
      far.uManOn.value = MathUtils.damp(far.uManOn.value, hide, 10, dt); if (far.uManOn.value < 0.004) far.uManOn.value = 0;
      grains.forEach((g, i) => { g.age += dt; const f = g.age / g.long; if (f >= 1) { look[i * 2 + 1] = 0; return; } const slow = Math.exp(-g.pull * dt); g.v.multiplyScalar(slow); for (let c = 0; c < 3; c++) at[i * 3 + c]! += g.v.getComponent(c) * dt; look[i * 2] = g.size * (1 - f * 0.5); look[i * 2 + 1] = Math.min(1, f * 8) * (1 - f) ** 1.4 * (0.75 + 0.25 * Math.sin(g.age * 23 + i)); });
      for (const n of ["position", "aHue", "aLook"]) cloud.getAttribute(n).needsUpdate = true;
    },
    dispose() { man?.dispose(); around?.dispose(); maker.dispose(); owned.forEach((x) => x.dispose()); },
  };
}
export type Magic = ReturnType<typeof makeMagic>;
