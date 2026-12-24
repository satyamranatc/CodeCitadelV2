import {
  BufferGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, Plane, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, Vector4, CatmullRomCurve3, OctahedronGeometry, type Material, type Object3D, type Texture,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Lips, Look, Pose } from "@/lib/aethria-acts";
import { around, clamp, front, halfWidth, OUTLINE, reach, DEEP, type V3 } from "@/lib/aethria-shape";

/**
 * What the phone knows about how far away things are. Every material is taught to look here first, so a chair in front of Aethria
 * really covers it. The picture is in metres, and `uTurn` takes a place on the screen to a place in it.
 */
export const makeFar = () => ({ uFar: { value: null as Texture | null }, uFarOn: { value: 0 }, uTurn: { value: new Matrix4() }, uView: { value: new Vector4(0, 0, 1, 1) },
  // The outline of the person, for when Aethria is behind them: the picture, how much it counts, how the screen lies on it, and the screen's size.
  uMan: { value: null as Texture | null }, uManOn: { value: 0 }, uManAt: { value: new Vector4(1, 1, 0, 0) }, uPix: { value: new Vector2(1, 1) } });
export type Far = ReturnType<typeof makeFar>;
const FAR_HEAD = "uniform sampler2D uFar; uniform float uFarOn, uSlack; uniform mat4 uTurn; uniform vec4 uView;\n";
// gl_FragCoord.w is one over the distance. The edge is broken up by a fine grain, which looks soft and costs nothing.
const FAR_BODY = `if (uFarOn > 0.5) { vec2 s = (gl_FragCoord.xy - uView.xy) / uView.zw, d = (uTurn * vec4(s.x, 1.0 - s.y, 0.0, 1.0)).xy; float real = texture2D(uFar, d).r, mine = 1.0 / gl_FragCoord.w;
  if (real > 0.05 && real + uSlack + mine * 0.02 < mine + 0.07 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard; }\n`;
/** `man` is how much of the person is in front at this place. Their edge is soft, so hair and shoulders are too. */
export const manShader = { head: "uniform sampler2D uMan; uniform float uManOn; uniform vec4 uManAt; uniform vec2 uPix;\n", part: "float man = uManOn > 0.0 ? uManOn * smoothstep(0.3, 0.72, texture2D(uMan, gl_FragCoord.xy / uPix * uManAt.xy + uManAt.zw).r) : 0.0;" };
/** `slack` is how many metres a thing may be behind the room before it is hidden: what lies on the floor needs more. */
export function roomy<M extends Material>(m: M, far: Far, slack = 0.04, more?: (s: { fragmentShader: string }) => void): M {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, far, { uSlack: { value: slack } }); s.fragmentShader = FAR_HEAD + manShader.head + s.fragmentShader.replace("void main() {", `void main() {\n${FAR_BODY}`).replace(/\}\s*$/, `${manShader.part} gl_FragColor${m.transparent ? ".a" : ""} *= 1.0 - man;\n}`); more?.(s); };
  m.customProgramCacheKey = () => `far${more ? "+" : ""}${m.transparent ? "~" : ""}`;
  return m;
}
export const farShader = { head: FAR_HEAD, body: FAR_BODY };

const INK = "#1e1b4b", SHOULDER = { left: around(-1.5, 0.3, -0.03), right: around(1.5, 0.3, -0.03) };
const mix = (stops: [number, string][], t: number) => { const i = Math.max(1, stops.findIndex(([a]) => a >= t)), [a, from] = stops[i - 1]!, [b, to] = stops[i]!; return new Color(from).lerp(new Color(to), clamp((t - a) / (b - a), 0, 1)); };
const RIBBON: [number, string][] = [[0, "#4f46e5"], [0.45, "#5cc9f5"], [1, "#e3a6f5"]];

/** The cut crystal, coloured from violet at one shoulder to sky blue at the other foot, a little different on every side. */
function crystal() {
  const N = 96, pos: number[] = [], col: number[] = [], index: number[] = [], from = new Color("#8a78ff"), mid = new Color("#5a46ea"), to = new Color("#36b4f2"), c = new Color();
  OUTLINE.forEach(([w, y], row) => { for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, r = reach(a), x = Math.sin(a) * r * w, z = Math.cos(a) * r * w * DEEP; pos.push(x, y, z);
    const t = clamp(0.5 + x * 0.95 + (0.55 - y) * 0.62, 0, 1), side = Math.round((a / (Math.PI * 2)) * 8) % 8;
    c.copy(t < 0.5 ? from : mid).lerp(t < 0.5 ? mid : to, t < 0.5 ? t * 2 : t * 2 - 1).multiplyScalar([1, 0.9, 1.12, 0.84, 0.96, 0.86, 1.1, 1.06][side]!); col.push(c.r, c.g, c.b);
    if (row && i < N) { const p = row * (N + 1) + i, q = p - N - 1; index.push(q, p, q + 1, q + 1, p, p + 1); }
  } });
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("color", new Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals();
  // The seam at the back is one line of points twice, so both get the same normal.
  const n = g.getAttribute("normal"); for (let r = 0; r < OUTLINE.length; r++) { const a = r * (N + 1), b = a + N, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const i of [a, b]) n.setXYZ(i, x / l, y / l, z / l); }
  return g;
}

/** A soft tube whose path changes every moment: the arms, and the ribbon across the belly. */
function softTube(long: number, thick: number, colour: (t: number) => Color) {
  const g = new BufferGeometry(), n = (long + 1) * (thick + 1), pos = new Float32BufferAttribute(new Float32Array(n * 3), 3), nor = new Float32BufferAttribute(new Float32Array(n * 3), 3), col: number[] = [], index: number[] = [];
  for (let i = 0; i <= long; i++) { const c = colour(i / long); for (let j = 0; j <= thick; j++) { col.push(c.r, c.g, c.b); if (i && j < thick) { const p = i * (thick + 1) + j, q = p - thick - 1; index.push(q, p, q + 1, q + 1, p, p + 1); } } }
  g.setAttribute("position", pos); g.setAttribute("normal", nor); g.setAttribute("color", new Float32BufferAttribute(col, 3)); g.setIndex(index);
  const at = new Vector3(), next = new Vector3(), along = new Vector3(), out = new Vector3(), side = new Vector3(), v = new Vector3();
  /** `path` gives the middle of the tube, `up` which way is out, and `wide` its half width and half thickness there. */
  return { g, lay(path: (t: number, to: Vector3) => void, up: (t: number, to: Vector3) => void, wide: (t: number) => [number, number]) {
    for (let i = 0; i <= long; i++) {
      const t = i / long, e = 0.01; path(Math.min(1, t + e), next); path(Math.max(0, t - e), along); along.subVectors(next, along).normalize(); path(t, at); up(t, out);
      side.crossVectors(along, out).normalize(); out.crossVectors(side, along).normalize(); const [w, h] = wide(t);
      for (let j = 0; j <= thick; j++) { const a = (j / thick) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), k = i * (thick + 1) + j; v.copy(at).addScaledVector(side, x * w).addScaledVector(out, y * h); pos.setXYZ(k, v.x, v.y, v.z); v.set(0, 0, 0).addScaledVector(side, x / w).addScaledVector(out, y / h).normalize(); nor.setXYZ(k, v.x, v.y, v.z); }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  } };
}
/** A drawn line with round ends, like the pen strokes in the drawing. */
const line = (points: V3[], r: number) => { const ends = [points[0]!, points.at(-1)!].map(([x, y, z]) => new SphereGeometry(r, 10, 8).translate(x, y, z)), tube = new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 20, r, 10), all = mergeGeometries([tube, ...ends]); [tube, ...ends].forEach((g) => g.dispose()); return all; };
function heart(r: number) { const s = new Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.7, r * 0.1, -r * 0.95, r * 1.25, 0, r * 0.5); s.bezierCurveTo(r * 0.95, r * 1.25, r * 1.7, r * 0.1, 0, -r); return new ExtrudeGeometry(s, { depth: r * 0.3, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 4, curveSegments: 18 }); }
export function starShape(r: number) { const s = new Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, k = i % 2 ? r * 0.48 : r; s[i ? "lineTo" : "moveTo"](Math.sin(a) * k, Math.cos(a) * k); } s.closePath(); const g = new ExtrudeGeometry(s, { depth: r * 0.28, bevelSize: r * 0.16, bevelThickness: r * 0.16, bevelSegments: 5 }); g.center(); return g; }
/** A soft round spot, for cheeks and for the shade under its feet. */
export function spot() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,255,255,${(Math.cos((i / 8) * Math.PI) + 1) / 2})`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

/** An eye you can look into: dark in the middle, violet and blue where light falls through it. */
function iris() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!; x.fillStyle = "#120e33"; x.fillRect(0, 0, 256, 256);
  const g = x.createRadialGradient(128, 158, 30, 128, 128, 126); g.addColorStop(0, "#0b0824"); g.addColorStop(0.42, "#1a1450"); g.addColorStop(0.72, "#4b3fe0"); g.addColorStop(0.9, "#58c4f7"); g.addColorStop(1, "#1b1560"); x.globalAlpha = 0.95; x.fillStyle = g; x.beginPath(); x.arc(128, 128, 126, 0, Math.PI * 2); x.fill();
  x.globalAlpha = 0.22; x.lineWidth = 1.5; for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2 + Math.sin(i * 7) * 0.03, r = 62 + 14 * Math.abs(Math.sin(i * 3.7)); x.strokeStyle = i % 3 ? "#a9c8ff" : "#0b0824"; x.beginPath(); x.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); x.stroke(); }
  x.globalAlpha = 1; const p = x.createRadialGradient(128, 122, 40, 128, 122, 82); p.addColorStop(0, "#08061c"); p.addColorStop(0.7, "#08061cee"); p.addColorStop(1, "#08061c00"); x.fillStyle = p; x.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
/** What the face is made of lies on the glass, so it must not be seen a second time through it. */
const onlyOutside = (x: Mesh) => { const m = x.material as Material, deep = m.depthWrite; x.onBeforeRender = (r) => { const glass = !r.xr.isPresenting && r.getRenderTarget() !== null; m.colorWrite = !glass; m.depthWrite = deep && !glass; }; };

/** Aethria itself. `root` stands on the floor. Give it a pose and it takes it. */
export function makeBody(far: Far, floor: Plane) {
  const root = new Group(), rig = new Group(), body = new Group(), face = new Group(), crown = new Group(), owned: { dispose(): void }[] = [];
  root.add(rig); rig.add(body); body.add(face, crown);
  const keep = <X extends { dispose(): void }>(x: X) => { owned.push(x); return x; };
  const skin = <M extends Material>(m: M, more?: (s: { fragmentShader: string }) => void) => { m.clippingPlanes = [floor]; m.clipShadows = true; return keep(roomy(m, far, 0.04, more)); };
  const add = (to: Object3D, g: BufferGeometry, m: Material, shade = true) => { const x = new Mesh(keep(g), m); if (!shade) onlyOutside(x); x.castShadow = shade; x.receiveShadow = shade; to.add(x); return x; };

  // Real glass, tinted: it bends whatever is behind it, splits white light a little, and has a light of its own that swells with its voice.
  const beat = { value: 0 }, clock = { value: 0 };
  const gem = skin(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.09, clearcoat: 1, clearcoatRoughness: 0.03, transmission: 0.62, thickness: 0.5, ior: 1.32, dispersion: 2.5, attenuationColor: new Color("#7f74ff"), attenuationDistance: 1.6, iridescence: 0.6, iridescenceIOR: 1.4, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420, envMapIntensity: 1 }), (s) => {
    Object.assign((s as unknown as { uniforms: object }).uniforms, { uBeat: beat, uClock: clock }); s.fragmentShader = `uniform float uBeat, uClock;\n${s.fragmentShader}`;
    // A deep tint would swallow the room behind it, so what comes through is only half coloured.
    s.fragmentShader = s.fragmentShader.replace("#include <transmission_fragment>", "material.diffuseContribution = mix(material.diffuseContribution, vec3(1.0), 0.34);\n#include <transmission_fragment>");
    s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6); totalEmissiveRadiance += vec3(0.42, 0.5, 1.0) * rim * (0.42 + uBeat * 0.5) + diffuseColor.rgb * (0.1 + uBeat * 0.3) + vec3(0.25, 0.55, 1.0) * uBeat * 0.16 * (0.5 + 0.5 * sin(vViewPosition.y * 22.0 + uClock * 9.0));");
  });
  const silk = skin(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.12, sheen: 0.5, sheenColor: new Color("#ffffff") }));
  const gold = skin(new MeshStandardMaterial({ color: "#f3bd3a", metalness: 0.92, roughness: 0.24, emissive: "#a86a10", emissiveIntensity: 0.28 }));
  const boot = skin(new MeshPhysicalMaterial({ color: "#4338ca", roughness: 0.3, clearcoat: 0.7 }));
  const white = skin(new MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.12, clearcoat: 1 })), ink = skin(new MeshPhysicalMaterial({ color: INK, roughness: 0.18, clearcoat: 1 }));
  const shine = skin(new MeshBasicMaterial({ color: "#ffffff" })), pink = skin(new MeshPhysicalMaterial({ color: "#f0447c", roughness: 0.25, clearcoat: 1 })), tongue = skin(new MeshStandardMaterial({ color: "#ff8fb5", roughness: 0.6 }));
  const blush = skin(new MeshBasicMaterial({ color: "#ff8fbf", map: keep(spot()), transparent: true, opacity: 0.7, depthWrite: false }));

  add(body, crystal(), gem);
  // Splinters of light deep inside. They are only ever seen bent through the glass, which is what gives it depth.
  const heartOf = new Group(); body.add(heartOf); const shard = keep(new OctahedronGeometry(1)), shards = (["#6fe0ff", "#ffffff", "#b9a4ff", "#ff9fe0", "#7f8cff", "#ffe08a"] as const).map((c, i) => { const m = skin(new MeshBasicMaterial({ color: c, toneMapped: false })), x = new Mesh(shard, m); x.scale.set(0.022 + (i % 3) * 0.012, 0.07 + (i % 2) * 0.045, 0.02 + (i % 3) * 0.01); x.rotation.set(i, i * 1.7, i * 0.6); heartOf.add(x); return { x, base: new Color(c), m }; });
  const band = softTube(64, 12, (t) => mix(RIBBON, t)); add(body, band.g, silk).frustumCulled = false;
  const arm = { left: softTube(18, 10, () => new Color("#6d6cf0")), right: softTube(18, 10, () => new Color("#dda0f3")) };
  for (const s of ["left", "right"] as const) add(body, arm[s].g, silk).frustumCulled = false;
  const pupil = new SphereGeometry(1, 40, 28); { const p = pupil.getAttribute("position"), uv = pupil.getAttribute("uv"); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5 + 0.5, p.getY(i) * 0.5 + 0.5); }
  const lens = skin(new MeshPhysicalMaterial({ map: keep(iris()), roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.2, emissive: "#2a1fa8", emissiveIntensity: 0.12 }));
  const ball = new SphereGeometry(1, 40, 28), mitt = (c: string) => skin(new MeshPhysicalMaterial({ color: c, roughness: 0.28, clearcoat: 0.8 })), hand = { left: add(body, ball, mitt("#6d6cf0")), right: add(body, ball, mitt("#dda0f3")) };
  hand.left.scale.setScalar(0.052); hand.right.scale.setScalar(0.052);
  const feet = [-1, 1].map((s) => { const f = add(root, ball, boot); f.scale.set(0.098, 0.062, 0.135); f.position.set(s * 0.17, 0.05, 0.05); f.rotation.y = s * 0.2; return f; });

  // The face lies on the front of the crystal, whichever way that slopes.
  const seat = (o: Object3D, x: number, y: number, out: number) => { const e = 0.004, z = front(x, y), n = new Vector3((front(x - e, y) - front(x + e, y)) / (2 * e), (front(x, y - e) - front(x, y + e)) / (2 * e), 1).normalize(); o.position.set(x, y, z).addScaledVector(n, out); o.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), n); face.add(o); return o; };
  const EYE = [0.079, 0.092, 0.036] as const, loop = line([[-0.06, -0.012, 0], [-0.03, 0.026, 0], [0, 0.038, 0], [0.03, 0.026, 0], [0.06, -0.012, 0]], 0.0145), heartShape = heart(0.062), bar = new CapsuleGeometry(0.0135, 0.1, 4, 10);
  const eyes = [-1, 1].map((s) => {
    const all = seat(new Group(), s * 0.115, 0.57, 0.004), open = new Group(), dot = new Group(); all.add(open);
    add(open, ball, white, false).scale.set(...EYE); open.add(dot);
    add(dot, pupil, lens, false).scale.set(0.049, 0.054, 0.016);
    const big = add(dot, ball, shine, false), small = add(dot, ball, shine, false); big.scale.set(0.0165, 0.0175, 0.006); big.position.set(0.017, 0.021, 0.014); small.scale.set(0.0085, 0.0085, 0.004); small.position.set(-0.017, -0.019, 0.0145);
    const shut = add(all, loop, ink, false), love = add(all, heartShape, pink, false), cross = new Group(); all.add(cross); shut.position.z = 0.012; love.position.z = 0.002;
    for (const a of [0.8, -0.8]) { const b = add(cross, bar, ink, false); b.rotation.z = a; b.position.z = 0.014; }
    return { s, open, dot, shut, love, cross };
  });
  for (const s of [-1, 1]) seat(add(face, new CircleGeometry(0.075, 24), blush, false), s * 0.225, 0.445, 0.006).scale.y = 0.62;
  const mouth = seat(new Group(), 0, 0.43, 0.006), lips = {} as Record<Lips, Object3D>;
  lips.smile = add(mouth, line([[-0.062, 0.014, 0], [-0.034, -0.017, 0], [0, -0.028, 0], [0.034, -0.017, 0], [0.062, 0.014, 0]], 0.0135), ink, false);
  lips.small = add(mouth, ball, ink, false); lips.small.scale.set(0.022, 0.018, 0.01);
  lips.o = add(mouth, ball, ink, false); lips.o.scale.set(0.036, 0.045, 0.014);
  lips.open = new Group(); mouth.add(lips.open);
  const grin = new Shape(); grin.moveTo(-0.078, 0.026); grin.quadraticCurveTo(0, 0.012, 0.078, 0.026); grin.bezierCurveTo(0.074, -0.085, -0.074, -0.085, -0.078, 0.026);
  add(lips.open, new ExtrudeGeometry(grin, { depth: 0.004, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 4, curveSegments: 20 }), ink, false); const tip = add(lips.open, ball, tongue, false); tip.scale.set(0.038, 0.02, 0.008); tip.position.set(0, -0.034, 0.008);

  const halo = add(crown, new TorusGeometry(0.17, 0.0125, 14, 72), gold), star = add(crown, starShape(0.082), gold); halo.rotation.x = Math.PI / 2 - 0.16; halo.position.y = 1.045; star.position.y = 1.105;

  let blink = 0, nextBlink = 1.5, eyeNow: Look = "open", lipsNow: Lips = "smile", since = 1, sinceLips = 1; const gaze = { x: 0, y: 0 }, a = new Vector3(), b = new Vector3(), c = new Vector3();
  const limb = (side: "left" | "right", to: V3) => {
    const s = side === "left" ? -1 : 1; a.set(...SHOULDER[side]); c.set(...to);
    // The elbow hangs out and down, less so when the arm is long.
    b.addVectors(a, c).multiplyScalar(0.5); const far = a.distanceTo(c), loose = Math.max(0.02, 0.2 - far * 0.22); b.x += s * loose; b.y -= loose * 0.7; b.z += loose * 0.3;
    arm[side].lay((t, v) => { const u = 1 - t; v.set(u * u * a.x + 2 * u * t * b.x + t * t * c.x, u * u * a.y + 2 * u * t * b.y + t * t * c.y, u * u * a.z + 2 * u * t * b.z + t * t * c.z); }, (_, v) => v.set(0.12, 0.2, 1), (t) => { const r = 0.046 - 0.008 * Math.sin(t * Math.PI); return [r, r]; });
    hand[side].position.copy(c);
  };
  return {
    root,
    /** Real glass costs a second look at the scene. Without it the crystal is polished stone, as it is in real AR and on slow devices. */
    glass(on: boolean) { gem.transmission = on ? 0.62 : 0; gem.roughness = on ? 0.09 : 0.17; heartOf.visible = on; },
    /** `lookX` and `lookY` in the pose are where the eyes should be by now. They get there in their own time. */
    take(p: Pose, s: number, dt: number, feel: { /** How loud its voice is. */ loud: number; /** How bright the light inside is. */ beat: number; /** How far the star has stayed behind. */ sway: Vector3 }) {
      beat.value = MathUtils.damp(beat.value, feel.beat, 14, dt); clock.value = s; gold.emissiveIntensity = 0.28 + beat.value * 1.1;
      shards.forEach(({ x, m, base }, i) => { const a = s * (0.35 + i * 0.06) + i * 1.05, y = 0.34 + 0.24 * Math.sin(s * 0.4 + i * 2.1), w = Math.max(0.03, halfWidth(y) * 0.45); x.position.set(Math.cos(a) * w, y, Math.sin(a) * w * 0.7); x.rotation.y += dt * (0.7 + i * 0.12); m.color.copy(base).multiplyScalar(1.1 + beat.value * 2.6); });

      const wide = 1 + p.squash * 0.5, tall = 1 - p.squash;
      rig.position.y = p.y; rig.rotation.set(0, p.twist, 0); body.rotation.set(p.pitch, 0, -p.roll); body.scale.set(wide, tall, wide);
      feet.forEach((f, i) => { const side = i ? 1 : -1, lift = i ? p.stepR : p.stepL, cy = Math.cos(p.twist), sy = Math.sin(p.twist), x = side * 0.17 * wide, z = 0.05; f.position.set(x * cy + z * sy, 0.05 + p.y + lift, z * cy - x * sy); f.rotation.set(lift * -2.4, p.twist + side * 0.2, 0); });
      limb("left", p.left); limb("right", p.right);
      band.lay((t, v) => { const w = (t - 0.5) * 3.04, y = 0.292 + 0.042 * Math.sin(w * 2.5 - s * 1.5) * Math.cos(w * 0.9); v.set(...around(w, y, 0.012)); }, (t, v) => { const w = (t - 0.5) * 3.04; v.set(Math.sin(w), 0.25, Math.cos(w)); }, (t) => [0.05 + 0.006 * Math.sin(t * 9 + s * 1.5), 0.021]);
      crown.position.set(feel.sway.x * 0.45, p.star * 0.15 + feel.sway.y * 0.4, feel.sway.z * 0.45); crown.rotation.z = -feel.sway.x * 1.6; star.position.x = feel.sway.x * 0.75; star.position.z = feel.sway.z * 0.75; star.position.y = 1.105 + p.star; star.rotation.y = p.starTurn; halo.rotation.z = s * 0.3; halo.position.y = 1.045;

      if (p.eyes !== eyeNow) { eyeNow = p.eyes; since = 0; } if (p.mouth !== lipsNow) { lipsNow = p.mouth; sinceLips = 0; } since += dt; sinceLips += dt;
      nextBlink -= dt; if (nextBlink < 0) { blink = 0.17; nextBlink = Math.random() < 0.2 ? 0.28 : 2 + Math.random() * 3.6; } blink = Math.max(0, blink - dt);
      gaze.x = MathUtils.damp(gaze.x, clamp(p.lookX, -1, 1), 16, dt); gaze.y = MathUtils.damp(gaze.y, clamp(p.lookY, -1, 1), 16, dt);
      const pop = 0.72 + 0.28 * Math.min(1, since / 0.12), lid = blink ? 1 - 0.94 * Math.sin((blink / 0.17) * Math.PI) : 1;
      for (const e of eyes) {
        const look: Look = eyeNow === "wink" ? (e.s > 0 ? "happy" : "open") : eyeNow, open = look === "open" || look === "wide";
        e.open.visible = open; e.shut.visible = look === "happy" || look === "shut"; e.love.visible = look === "heart"; e.cross.visible = look === "cross";
        e.open.scale.set(pop, pop * lid * (look === "wide" ? 1.14 : 1), 1); e.shut.scale.set(pop, look === "shut" ? -pop : pop, 1); e.love.scale.setScalar(pop * (1 + 0.1 * Math.sin(s * 10)));
        const x = gaze.x * 0.03, y = gaze.y * 0.032; e.dot.position.set(x, y, EYE[2] * Math.sqrt(1 - (x / EYE[0]) ** 2 - (y / EYE[1]) ** 2) - 0.004); e.dot.rotation.set(-y * 9, x * 9, 0); e.dot.scale.setScalar(look === "wide" ? 0.8 : 1);
      }
      for (const k in lips) lips[k as Lips].visible = k === lipsNow; if (feel.loud > 0) { lips.open.scale.set(0.86 + feel.loud * 0.2, 0.5 + feel.loud * 0.75, 1); lips.o.scale.set(0.03 + feel.loud * 0.02, 0.026 + feel.loud * 0.05, 0.014); } else { lips.open.scale.setScalar(1); lips.o.scale.set(0.036, 0.045, 0.014); } mouth.scale.setScalar(0.7 + 0.3 * Math.min(1, sinceLips / 0.12));
    },
    width: () => halfWidth(0.2) * 2,
    dispose() { owned.forEach((x) => x.dispose()); },
  };
}
export type Body = ReturnType<typeof makeBody>;
