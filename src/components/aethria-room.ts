import {
  CircleGeometry, Color, DataTexture, DataUtils, DirectionalLight, Euler, Group, HalfFloatType, HemisphereLight, InstancedMesh, LinearFilter, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NeutralToneMapping, NormalBlending, OctahedronGeometry, PerspectiveCamera, Plane, PlaneGeometry, PMREMGenerator, Quaternion, RedFormat, RingGeometry, Scene, ShaderMaterial, ShadowMaterial,
  Vector3, Vector4, WebGLRenderer, type Material,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { XREstimatedLight } from "three/addons/webxr/XREstimatedLight.js";
import { ACTS, ALONE, hop, manner, mouthFor, resting, ROOM_SAYS, type ActName, type Manner, type Pose } from "@/lib/aethria-acts";
import { REACTS, SAYS } from "@/lib/aethria-fun";
import type { Hand, HandEvent } from "@/lib/hands";
import type { Classroom } from "@/lib/classroom";
import { makeBlend, moodOf, MOODS, type Mood } from "@/lib/moods";
import { onScreen, type Dot } from "@/lib/sight";
import { clamp, floorHit, partAt, pinch, SIZE, sized, smooth, TALL, tallWords, touched, walk, wrap, type Finger, type V3, type Way } from "@/lib/aethria-shape";
import { farShader, makeBody, makeFar, roomy, spot } from "./aethria-body";
import { makeMagic, type HeadSpot } from "./aethria-magic";
import { makePerson } from "./aethria-person";
import { makeReach, type Me, type Ride, type Stage } from "./aethria-reach";
import { chime } from "./chime";

/** What the page needs to know. It is told only when something in here changes. */
export interface Seen {
  way: Way;
  /** On the page, looking for the floor, ready to be let in, or standing in the room. */
  phase: "stage" | "search" | "aim" | "here";
  line: string; tall: string; /** Out of sight to the left (-1) or right (1). */ away: -1 | 0 | 1; /** The phone doesn't know where it is. */ lost: boolean;
}
interface Parts { canvas: HTMLCanvasElement; video: HTMLVideoElement; /** Stays on the screen in AR. */ overlay: HTMLElement; /** Fingers land here. */ pad: HTMLElement; bubble: HTMLElement; /** Two marks that show what the hands would do. */ rings?: HTMLElement | null; /** A phone where words cover the lower half, so it stands higher. */ high?: boolean; /** Nothing by itself, for people who asked for less motion. */ gentle: boolean; tell: (s: Seen) => void; onLost: () => void; /** The browser gives the drawing back. The room has to be made again. */ onBack?: () => void }

const pick = <X,>(list: readonly X[]) => list[Math.floor(Math.random() * list.length)]!, UP = new Vector3(0, 1, 0), EYES = 0.57;
const HEIGHT = 1.35, BITS = 40, PORTAL = 0.6;
/** How far the page's own camera stands from it, and how far away a palm is held in front of a phone. */
const STAGE = 2.05, PALM = 0.62;
/** A spot on the screen for it to stand on, and how tall it is there, in pixels. */
export interface Perch { x: number; y: number; tall: number }

/** Aethria's room. It starts on the page's own stage, and the same Aethria can then walk into the real one. */
export function openRoom({ canvas, video, overlay, pad, bubble, rings = null, gentle, tell, onLost, onBack, high = false }: Parts) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0); renderer.toneMapping = NeutralToneMapping; renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType("local");
  const scene = new Scene(), camera = new PerspectiveCamera(38, 1, 0.05, 40), far = makeFar(), floor = new Plane(new Vector3(0, 1, 0), 0), owned: { dispose(): void }[] = [], keep = <X extends { dispose(): void }>(x: X) => { owned.push(x); return x; };

  // Light. A soft studio is what the crystal reflects. In AR the sun and the shade take their direction, colour and strength from the real room.
  const maker = new PMREMGenerator(renderer), studio = new RoomEnvironment(), env = maker.fromScene(studio, 0.03); studio.dispose(); maker.dispose(); owned.push(env); scene.environment = env.texture;
  const sky = new HemisphereLight("#ffffff", "#c9c4f5", 0.7), sun = new DirectionalLight("#fff6ea", 2.6), back = new DirectionalLight("#b9b4ff", 1.1), sunWay = new Vector3(-0.5, 1, 0.62).normalize(), sunTo = sunWay.clone();
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; back.position.set(1.5, 1.4, -2);
  scene.add(sky, sun, sun.target, back, back.target);
  const guess = new XREstimatedLight(renderer, false); guess.directionalLight.visible = false; scene.add(guess); let lit = false, dim = 1; const WARM = new Color("#fff3e2");
  guess.addEventListener("estimationstart", () => { lit = true; }); guess.addEventListener("estimationend", () => { lit = false; });

  const body = makeBody(far, floor), me = body.root; me.rotation.order = "YXZ"; scene.add(me);
  const magic = makeMagic({ scene, renderer, far, video, studio: env.texture }); renderer.transmissionResolutionScale = 0.6;
  // Smooth comes first. When frames take too long, the picture gets a little coarser, and then the glass turns to polished stone.
  const TIERS = [{ sharp: 1, glass: false }, { sharp: 1.25, glass: false }, { sharp: 1.25, glass: true }, { sharp: 1.6, glass: true }, { sharp: 2, glass: true }]; let tier = TIERS.length - 1, pace = 16, paced = 0;
  const setTier = () => { const t = TIERS[tier]!; body.glass(t.glass && !renderer.xr.isPresenting); if (renderer.xr.isPresenting) return; renderer.setPixelRatio(Math.min(devicePixelRatio, t.sharp)); renderer.transmissionResolutionScale = tier > 3 ? 0.6 : 0.45; resize(); };
  // Opening a camera and its models is slow only once, so it may climb back. A step that proved too much is not tried again.
  let roof = tier, climbed = false, slow = 23, from0: { tier: number; pace: number } | null = null;
  const step = (to: number) => { climbed = to > tier; tier = to; pace = slow * 0.7; paced = 0; setTier(); };
  const govern = (ms: number) => {
    if (ms > 120 || renderer.xr.isPresenting) return; pace += (ms - pace) * 0.04; paced += ms;
    if (paced > 2500 && pace > slow && tier > 0) {
      // A phone that saves its battery shows 30 pictures a second whatever we draw. If less work changes nothing, the good picture comes back.
      if (from0 && from0.tier - tier > 1 && pace < 40 && pace > from0.pace * 0.85) { slow = 44; roof = from0.tier; step(from0.tier); from0 = null; return; }
      if (climbed) roof = tier - 1; else from0 ??= { tier, pace }; step(tier - 1);
    } else if (paced > 5000 && pace < slow * 0.8) { from0 = null; if (tier < roof) step(tier + 1); }
  };

  // Everything that lies on the floor under it: the shade from the light, the dark where it touches, and a little of its own colour.
  const ground = new Group(), dot = keep(spot()), flat = keep(new PlaneGeometry(1, 1)); scene.add(ground);
  const lay = (m: Material, wide: number, y: number, order: number) => { const x = new Mesh(flat, keep(roomy(m, far, 0.14))); x.rotation.x = -Math.PI / 2; x.scale.setScalar(wide); x.position.y = y; x.renderOrder = order; ground.add(x); return x; };
  const shadeMat = new ShadowMaterial({ color: "#0d0a26", opacity: 0.3, depthWrite: false }), shade = lay(shadeMat, 5, 0.001, 1); shade.receiveShadow = true;
  const touchMat = new MeshBasicMaterial({ color: "#0d0a26", map: dot, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }), touch = lay(touchMat, 1, 0.002, 2);
  const glowMat = new MeshBasicMaterial({ color: "#6d5ef0", map: dot, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }), glow = lay(glowMat, 1, 0.003, 3);

  // The way in: a well of light in the floor. Its rings lie at different depths, so it is deep from wherever you look.
  const gateMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: NormalBlending, uniforms: { ...far, uSlack: { value: 0.14 }, uOpen: { value: 0 }, uTime: { value: 0 } },
    vertexShader: "varying vec2 vAt; varying vec3 vWay; void main() { vAt = position.xy; vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; vWay = position - eye; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `${farShader.head} uniform float uOpen, uTime; varying vec2 vAt; varying vec3 vWay;
      void main() { ${farShader.body}
        float r = length(vAt) * 2.0 / max(uOpen, 0.001), edge = 1.0 - smoothstep(0.93, 1.0, r); if (r > 1.12) discard;
        vec2 slope = vWay.xy / max(0.12, -vWay.z); vec3 c = vec3(0.045, 0.03, 0.16);
        for (int i = 1; i < 8; i++) { float d = float(i) * 0.11; vec2 p = (vAt + slope * d) * 2.0 / max(uOpen, 0.001); float a = atan(p.y, p.x), q = length(p);
          float ring = smoothstep(0.075, 0.0, abs(q - 0.94)) * (0.6 + 0.4 * sin(a * 3.0 + uTime * (3.0 - d * 2.0) + d * 9.0)); c += mix(vec3(0.42, 0.36, 1.0), vec3(0.3, 0.8, 1.0), d) * ring * (1.0 - d) * 0.75; }
        float lip = smoothstep(0.09, 0.0, abs(r - 0.96)), halo = smoothstep(1.12, 0.96, r) * step(0.96, r);
        gl_FragColor = vec4(mix(c, vec3(0.86, 0.9, 1.0), lip), max(edge, halo * 0.6)) ; gl_FragColor.a *= smoothstep(0.0, 0.15, uOpen);
        #include <colorspace_fragment>
      }`,
  })), gate = new Mesh(keep(new CircleGeometry(0.58, 72)), gateMat); gate.rotation.x = -Math.PI / 2; gate.renderOrder = 4; gate.visible = false; scene.add(gate);

  // Where it would stand. White on dark floors, with a violet line for light ones.
  const ring = new Group(), ringMat = keep(new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, toneMapped: false })), ringEdge = keep(new MeshBasicMaterial({ color: "#4f46e5", transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, toneMapped: false })), ringFill = keep(new MeshBasicMaterial({ color: "#6d5ef0", map: dot, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false, toneMapped: false }));
  const arcs = new Group(); for (let i = 0; i < 3; i++) for (const [a, b, m] of [[0.47, 0.5, ringMat], [0.5, 0.515, ringEdge]] as const) arcs.add(new Mesh(keep(new RingGeometry(a, b, 40, 1, (i * Math.PI * 2) / 3, 1.75)), m));
  ring.add(new Mesh(flat, ringFill), arcs, new Mesh(keep(new CircleGeometry(0.022, 24)), ringMat)); ring.children.forEach((x) => { x.rotation.x = -Math.PI / 2; }); ring.visible = false; scene.add(ring);

  // Splinters of crystal, for landings and surprises.
  const bits = new InstancedMesh(keep(new OctahedronGeometry(1)), keep(roomy(new MeshStandardMaterial({ roughness: 0.2, metalness: 0.1, emissive: "#ffffff", emissiveIntensity: 0.12 }), far)), BITS), flying = Array.from({ length: BITS }, () => ({ at: new Vector3(), v: new Vector3(), age: 9, long: 1, r: 0 })); let nextBit = 0;
  bits.frustumCulled = false; const HUES = ["#f3bd3a", "#5cc9f5", "#e3a6f5", "#8b7bff", "#ffffff"].map((c) => new Color(c)); flying.forEach((_, i) => bits.setColorAt(i, HUES[i % 5]!)); scene.add(bits);
  const burst = (n: number, y: number, fast: number, up: number) => { for (let i = 0; i < n; i++) { const b = flying[nextBit++ % BITS]!, a = Math.random() * Math.PI * 2, k = size / TALL; b.at.set(at.x + Math.cos(a) * 0.32 * k, at.y + lift + y * k, at.z + Math.sin(a) * 0.32 * k); b.v.set(Math.cos(a) * fast * k * (0.5 + Math.random()), up * k * (0.5 + Math.random()), Math.sin(a) * fast * k * (0.5 + Math.random())); b.age = 0; b.long = 0.6 + Math.random() * 0.5; b.r = (0.012 + Math.random() * 0.016) * k; } };

  // Where it is and what it is doing.
  const seen: Seen = { way: "studio", phase: "stage", line: "", tall: "", away: 0, lost: false }, at = new Vector3(), home = new Vector3(), aim = new Vector3(), pull = new Vector3(), speed = new Vector3();
  let size: number = SIZE.usual, sizeTo: number = SIZE.usual, yaw = 0, yawTo = 0, turning = false, keepYaw = 0, lift = 0, fall = 0, neck = 0, time = 0, gone = false, disposed = false;
  let act: { name: ActName; t: number; told?: boolean } | null = null, stroll: { from: Vector3; to: Vector3; t: number; hops: number; long: number } | null = null, held = false, bag: ActName[] = [], idle = 4, quiet = 0, asked = false, hush = 0, tallHush = 0, unseen = 0, shy = 0, lowest = Infinity, missing = 0;
  const hand = { left: new Vector3(-0.52, 0.18, 0.1), right: new Vector3(0.52, 0.18, 0.1) };
  const set = (s: Partial<Seen>) => { if ((Object.keys(s) as (keyof Seen)[]).every((k) => seen[k] === s[k])) return; Object.assign(seen, s); if (s.line) bubble.textContent = s.line; tell({ ...seen }); };
  // While somebody talks with it: how it stands, how loud its voice is, where their face is, their arms, and the palm it stands on.
  let poise: Manner = "rest", poised = 0, loud = 0, copied: { left: V3 | null; right: V3 | null; lean: number } | null = null, sizeWas: number = SIZE.usual, flew = false; const face = { x: 0, y: 0, toX: 0, toY: 0, roll: 0 };
  let spot2: HeadSpot | null = null, smiling = 0, alone = 0, tour: { name: "peek" | "circle"; t: number; step: number; done: () => void } | null = null; const sway = new Vector3(), swing = new Vector3(), tail = new Vector3(), tailAt = new Vector3(), crownAt = new Vector3();
  // Carried by a hand, on a tour, or beside the board: whoever has it says where, and the body follows. Then what it does when nothing has it any more.
  let ride: Ride | null = null, anchor2: Perch | null = null, tourAt: Perch | null = null, loose: Vector3 | null = null, back2 = 0, rideHow = "", rideT = 0, acts = 0, mood: Mood = "idle", showing: { x: number; y: number } | null = null, shown = 0; const spare: Ride = { to: new Vector3(), tall: 0.4, how: "board", tilt: 0, yaw: null, stiff: 11, steps: 0 }, gaze = new Vector3(), arm = new Vector3(), blend = makeBlend(), LOOP: Record<Ride["how"], ActName | null> = { fly: "fly", palm: "ride", finger: "walk", leap: "leap", hang: "held", board: null }; let watching = 0, watchTo = 0, tilt = 0;
  /** In front of our own camera, and not in a room that was measured. */
  const near = () => seen.way === "studio" || seen.way === "mirror";
  const say = (list: readonly string[]) => { if (poise !== "rest") return; const others = list.filter((l) => l !== seen.line); set({ line: pick(others.length ? others : list) }); hush = 4.6; };
  const play = (name: ActName) => { act = { name, t: 0 }; acts++; };
  /** Somebody did something to it, so it may be heard, and it is awake for a while. */
  const answer = (name: ActName, words?: readonly string[], sound: string = name) => { play(name); chime(sound); if (words) say(words); quiet = 0; idle = 5 + Math.random() * 5; };
  const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* Not every phone may. */ } };

  // The eye that looks at the room: ours on the page, the phone's in AR.
  const from = new Vector3(), way = new Vector3(), v = new Vector3(), q = new Quaternion(), m4 = new Matrix4();
  const lens = () => (renderer.xr.isPresenting ? (renderer.xr.getCamera().cameras[0] ?? camera) : camera), screenSize = () => (renderer.xr.isPresenting ? [innerWidth, innerHeight] : [canvas.clientWidth, canvas.clientHeight]) as [number, number];
  const rayAt = (x: number, y: number) => { const [w, h] = screenSize(), c = lens(); from.setFromMatrixPosition(c.matrixWorld); way.set((x / w) * 2 - 1, 1 - (y / h) * 2, 0.5).applyMatrix4(c.projectionMatrixInverse).applyMatrix4(c.matrixWorld).sub(from).normalize(); };
  const onIt = (x: number, y: number) => { if (gone) return null; rayAt(x, y); m4.copy(me.matrixWorld).invert(); const o = from.clone().applyMatrix4(m4), d = way.clone().transformDirection(m4); return touched(o.toArray(), d.toArray(), size < 0.35 ? 1.35 : 1.08); };
  const onFloor = (x: number, y: number, most = 8) => { rayAt(x, y); return floorHit(from.toArray(), way.toArray(), at.y, most); };

  // What fingers do. One on Aethria carries it, one beside it turns it, two resize and turn, a tap talks to it or calls it over.
  const fingers = new Map<number, Finger & { x0: number; y0: number; t: number; moved: boolean }>(), off = new Vector3(); let under: { at: V3 | null; t: number } | null = null; let grab: "it" | "air" | null = null, two: { a: Finger; b: Finger; size: number; yaw: number; free: number } | null = null, pressed = 0, orbit = { yaw: 0, pitch: 0.16 }; const orbitTo = { yaw: 0, pitch: 0.16 };
  const spots = (): [Finger, Finger] => { const [a, b] = fingers.values(); return [a!, b!]; }, pinched = () => { const [a, b] = spots(); two = { a: { ...a }, b: { ...b }, size: sizeTo, yaw: yawTo, free: 0 }; };
  const drop = () => { if (!held) return; held = false; fall = 0; act = null; quiet = 0; };
  const point = (e: PointerEvent): Finger => { const r = pad.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e: PointerEvent) => {
    if (e.button) return; try { pad.setPointerCapture(e.pointerId); } catch { /* A made-up pointer. */ }
    const p = point(e); if (!fingers.size && reach.down(e.pointerId, p.x, p.y)) { quiet = 0; return; } fingers.set(e.pointerId, { ...p, x0: p.x, y0: p.y, t: performance.now(), moved: false }); quiet = 0; clearTimeout(pressed);
    if (fingers.size === 2) { drop(); grab = null; fingers.forEach((f) => { f.moved = true; }); pinched(); return; } if (fingers.size > 2) return;
    grab = !gone && onIt(p.x, p.y) ? "it" : "air";
    if (grab === "it") { const f = onFloor(p.x, p.y); if (f) off.copy(at).sub(v.set(...f)); else off.set(0, 0, 0); pressed = window.setTimeout(() => { const only = fingers.get(e.pointerId); if (only && !only.moved && fingers.size === 1) { only.moved = true; grab = null; answer("hug", REACTS.love, "love"); } }, 620); }
  };
  const move = (e: PointerEvent) => {
    const p = point(e); if (reach.move(e.pointerId, p.x, p.y)) return; const f = fingers.get(e.pointerId); if (!f) return; const dx = p.x - f.x, dy = p.y - f.y; f.x = p.x; f.y = p.y; quiet = 0;
    if (two && fingers.size === 2 && seen.phase !== "search" && !gone) {
      const [a, b] = spots(), { grow, turn } = pinch(two.a, two.b, a, b); const next = sized(two.size, grow);
      if ((next === SIZE.most || next === SIZE.least) && sizeTo !== next) buzz(8); sizeTo = next; set({ tall: tallWords(next) }); tallHush = 1.1;
      // Fingers always twist a little while they pinch. Only a clear turn counts, and from there it follows exactly.
      if (!two.free && Math.abs(turn) > 0.14) two.free = turn; if (two.free) { yawTo = two.yaw + turn - Math.sign(two.free) * 0.14; keepYaw = 20; } return;
    }
    if (fingers.size !== 1) return;
    if (!f.moved && Math.hypot(p.x - f.x0, p.y - f.y0) < 9) return;
    if (!f.moved) { f.moved = true; clearTimeout(pressed); if (grab === "it" && act?.name !== "arrive" && !ride) { held = true; stroll = null; play("held"); chime("held"); say(REACTS.held); buzz(10); pull.copy(at); } }
    if (held) { const to = onFloor(p.x, p.y, 6); if (to) pull.set(...to).add(off); if (near()) pull.clampLength(0, 0.8); }
    else if (seen.way === "studio") { orbitTo.yaw -= dx * 0.008; orbitTo.pitch = clamp(orbitTo.pitch + dy * 0.005, 0.02, 1.1); }
    else if (seen.phase === "here") { yawTo += dx * 0.011; keepYaw = 20; }
  };
  const up = (e: PointerEvent) => {
    if (reach.up(e.pointerId)) return; const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); clearTimeout(pressed);
    if (two) { if (fingers.size < 2) { two = null; if (sizeTo > 1.5 && size < sizeTo * 1.02 && Math.random() < 0.5) say(ROOM_SAYS.big); else if (sizeTo < 0.25) say(ROOM_SAYS.small); } else pinched(); return; }
    if (held) { drop(); return; }
    if (e.type !== "pointerup" || f.moved || performance.now() - f.t > 600) return;
    if (seen.phase === "aim") { letIn(); return; } if (seen.phase === "search" || act?.name === "arrive") return;
    const hit = onIt(f.x, f.y); if (hit) { poke(partAt(hit)); return; }
    // The surface that is really under the finger: another floor, a table, or a wall it can't walk to.
    const real = under && performance.now() - under.t < 500 ? under : null; if (real && !real.at) return;
    const to = real?.at ?? onFloor(f.x, f.y, 6); if (to) { v.set(...to); if (near()) v.clampLength(0, 0.8); go(v); chime("mend"); if (Math.random() < 0.4) say(ROOM_SAYS.walk); }
  };
  const wheel = (e: WheelEvent) => { if (!near()) return; e.preventDefault(); { const p = point(e as unknown as PointerEvent); if (reach.wheel(p.x, p.y, e.deltaY) || anchor2) return; } sizeTo = clamp(sizeTo * Math.exp(-e.deltaY * 0.0012), 0.35, 1.1); set({ tall: tallWords(sizeTo) }); tallHush = 1.1; };
  let taps: number[] = [];
  const poke = (part: "star" | "eye" | "belly") => {
    const now = performance.now(); taps = [...taps.filter((t) => now - t < 2500), now]; buzz(6);
    if (taps.length >= 6) { taps = []; answer("dizzy", REACTS.dizzy); return; }
    if (act?.name === "sleep") { answer("startled", REACTS.woke); return; }
    if (part === "star") { answer("star", REACTS.star); burst(8, 1, 0.5, 1.2); } else if (part === "eye") answer("wink", REACTS.eye); else { const n = pick(["jump", "spin", "wave", "curious", "hug"] as const); answer(n, SAYS, { jump: "hop", hug: "love", wave: "arrive", curious: "wink", spin: "spin" }[n]); }
  };
  const go = (to: Vector3) => { const d = Math.hypot(to.x - at.x, to.z - at.z); if (d < 0.06 * size || held || ride || loose) return; act = null; const w = walk(d, size); stroll = { from: at.clone(), to: new Vector3(to.x, to.y, to.z), t: 0, ...w }; quiet = 0; };
  pad.addEventListener("pointerdown", down); pad.addEventListener("pointermove", move); pad.addEventListener("pointerup", up); pad.addEventListener("pointercancel", up); pad.addEventListener("wheel", wheel, { passive: false });

  /** Through the floor and into the room. */
  function letIn() {
    at.copy(aim); home.copy(at); lowest = Math.min(lowest, at.y); gone = false; stroll = null; held = false; lift = 0; ring.visible = false; size = sizeTo;
    from.setFromMatrixPosition(lens().matrixWorld); yaw = yawTo = Math.atan2(from.x - at.x, from.z - at.z); neck = 0; keepYaw = 0; play("arrive"); chime("poof"); buzz(18); set({ phase: "here", line: "" }); pin = true;
  }
  const lookForFloor = () => { gone = true; act = null; stroll = null; held = false; set({ phase: "search", line: "", away: 0 }); };

  // Real AR: the phone finds floors and tables, holds the spot with an anchor, and measures the light and the distance to things.
  let session: XRSession | null = null, looking: XRHitTestSource | null = null, touching: XRTransientInputHitTestSource | null = null, anchor: XRAnchor | null = null, pin = false; const wasAt = new Vector3();
  let farMap: DataTexture | null = null;
  interface Depth { data: ArrayBuffer; width: number; height: number; rawValueToMeters: number; normDepthBufferFromNormView: XRRigidTransform }
  function measure(frame: XRFrame, view: XRView) {
    const f = frame as XRFrame & { getDepthInformation?: (v: XRView) => Depth | null }, s = frame.session as XRSession & { depthUsage?: string; depthDataFormat?: string }; let d: Depth | null = null;
    try { if (s.enabledFeatures?.includes("depth-sensing") && s.depthUsage === "cpu-optimized") d = f.getDepthInformation?.(view) ?? null; } catch { /* Not measured yet. */ }
    far.uFarOn.value = d ? 1 : 0; if (!d) return;
    if (!farMap || farMap.image.width !== d.width || farMap.image.height !== d.height) { farMap?.dispose(); farMap = new DataTexture(new Uint16Array(d.width * d.height), d.width, d.height, RedFormat, HalfFloatType); farMap.minFilter = farMap.magFilter = LinearFilter; far.uFar.value = farMap; }
    const raw = s.depthDataFormat === "float32" ? new Float32Array(d.data) : new Uint16Array(d.data), out = farMap.image.data as Uint16Array, k = d.rawValueToMeters;
    for (let i = 0; i < out.length; i++) out[i] = DataUtils.toHalfFloat(Math.min(60, raw[i]! * k));
    farMap.needsUpdate = true; far.uTurn.value.fromArray(d.normDepthBufferFromNormView.matrix); const port = lens().viewport; if (port) far.uView.value.copy(port as Vector4);
  }
  const level = (pose?: XRPose | null) => (pose && pose.transform.matrix[5]! > 0.85 ? pose.transform.position : null);
  function sense(frame: XRFrame, dt: number) {
    const space = renderer.xr.getReferenceSpace(); if (!space) return; const pose = frame.getViewerPose(space);
    missing = pose && !pose.emulatedPosition ? 0 : missing + dt; set({ lost: missing > 0.8 }); if (pose) measure(frame, pose.views[0]!);
    if (gone && looking) { const p = level(frame.getHitTestResults(looking)[0]?.getPose(space)); found(p ? v.set(p.x, p.y, p.z) : null, dt); }
    if (looking && !gone) { const p = level(frame.getHitTestResults(looking)[0]?.getPose(space)); if (p) lowest = Math.min(lowest, p.y); }
    if (touching) for (const r of frame.getHitTestResultsForTransientInput(touching)) { if (!r.results[0]) continue; const p = level(r.results[0].getPose(space)); under = { at: p ? [p.x, p.y, p.z] : null, t: performance.now() }; if (held && p) { pull.set(p.x, p.y, p.z).add(off); pull.y = p.y; } }
    if (pin && !held && !stroll) { pin = false; anchor?.delete(); anchor = null; frame.createAnchor?.(new XRRigidTransform({ x: at.x, y: at.y, z: at.z }), space)?.then((a) => { if (session) { anchor?.delete(); anchor = a; wasAt.copy(at); } }).catch(() => { /* It stands where the phone thinks it does. */ }); }
    // As the phone learns the room better, the spot moves a little. Aethria stays on the spot.
    if (anchor) { const p = frame.getPose(anchor.anchorSpace, space)?.transform.position; if (p) { v.set(p.x, p.y, p.z); if (v.distanceTo(wasAt) < 1.5) { const d = v.clone().sub(wasAt); at.add(d); home.add(d); stroll?.from.add(d); stroll?.to.add(d); } wasAt.copy(v); } }
  }
  let without = 0;
  function found(p: Vector3 | null, dt: number) {
    if (!p) { without += dt; if (without > 0.6) { ring.visible = false; set({ phase: "search" }); } return; }
    if (without > 0.6 || !ring.visible) aim.copy(p); without = 0; aim.lerp(p, 1 - Math.exp(-14 * dt)); if (!ring.visible) buzz(8); ring.visible = true; set({ phase: "aim" });
  }
  async function enterXR() {
    if (!navigator.xr) throw new Error("no AR");
    const wish: XRSessionInit & { depthSensing: object } = { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay", "anchors", "light-estimation", "depth-sensing"], domOverlay: { root: overlay }, depthSensing: { usagePreference: ["cpu-optimized"], dataFormatPreference: ["luminance-alpha", "float32"] } };
    const s = await navigator.xr.requestSession("immersive-ar", wish);
    if (disposed) { void s.end(); return; }
    session = s; s.addEventListener("end", ended);
    try {
      await renderer.xr.setSession(s); setTier(); const viewer = await s.requestReferenceSpace("viewer");
      looking = (await s.requestHitTestSource?.({ space: viewer })) ?? null; if (!looking) throw new Error("no floors");
      s.requestHitTestSourceForTransientInput?.({ profile: "generic-touchscreen" })?.then((t) => { touching = t; }).catch(() => { /* The floor it stands on will do. */ });
    } catch (e) { await s.end().catch(() => {}); throw e; }
    // Without our own layer over the camera, a tap still arrives this way.
    s.addEventListener("select", () => { if (!(s as XRSession & { domOverlayState?: object }).domOverlayState && seen.phase === "aim") letIn(); });
    without = 1; lowest = Infinity; sizeTo = size = SIZE.usual; set({ way: "xr" }); lookForFloor();
  }
  function ended() { looking = touching = null; under = null; lowest = Infinity; anchor = null; session = null; far.uFarOn.value = 0; lit = false; onStage(); setTimeout(setTier, 0); }

  // Without AR: the camera's picture behind, and the phone's own sense of direction. Aethria stays put while you turn, though not while you walk.
  let stream: MediaStream | null = null, heading: number | null = null; const turned = new Quaternion(), e3 = new Euler(), flatBack = new Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), Z = new Vector3(0, 0, 1);
  const felt = (e: DeviceOrientationEvent) => {
    if (e.alpha === null || e.beta === null || e.gamma === null) return; const r = MathUtils.degToRad;
    turned.setFromEuler(e3.set(r(e.beta), r(e.alpha), -r(e.gamma), "YXZ")).multiply(flatBack).multiply(q.setFromAxisAngle(Z, -r(screen.orientation?.angle ?? Number(window.orientation ?? 0))));
    if (heading === null) { v.set(0, 0, -1).applyQuaternion(turned); if (Math.hypot(v.x, v.z) < 0.25) v.set(0, 1, 0).applyQuaternion(turned); heading = Math.atan2(-v.x, -v.z); } turned.premultiply(q.setFromAxisAngle(UP, -heading));
  };
  const small = document.createElement("canvas"); small.width = small.height = 8; const brush = small.getContext("2d", { willReadFrequently: true }); let nextLight = 0;
  /** How bright the camera's picture is, so that Aethria is not a lamp in a dark room. */
  const readLight = () => { try { brush!.drawImage(video, 0, 0, 8, 8); const d = brush!.getImageData(0, 0, 8, 8).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i]! * 0.3 + d[i + 1]! * 0.6 + d[i + 2]! * 0.1; dim = clamp(0.35 + (sum / 64 / 255) * 1.35, 0.4, 1.2); } catch { /* The usual light. */ } };
  /** Asks for a camera. Thirty pictures a second are enough, and keep a phone cool. */
  let wanted: MediaTrackConstraints | null = null, away = -1e9;
  const cameraFor = (video: MediaTrackConstraints) => { if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("no camera here", "NotSupportedError"); wanted = { ...video, frameRate: { ideal: 30 } }; return navigator.mediaDevices.getUserMedia({ audio: false, video: wanted }); };
  const film = (s: MediaStream) => { stream = s; video.srcObject = s; void video.play().catch(() => { /* It starts by itself once there is a picture. */ }); s.getVideoTracks()[0]?.addEventListener("ended", () => { if (stream !== s) return; if (document.hidden || performance.now() - away < 4000) void refilm(s); else void leave(); }); };
  /** Phones take the camera away while another app is open or the screen is locked. Coming back, the same view goes on. */
  async function refilm(old: MediaStream) {
    if (document.hidden || stream !== old || !wanted) return; old.getTracks().forEach((t) => t.stop());
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: wanted }); if (disposed || stream !== old) { s.getTracks().forEach((t) => t.stop()); return; } film(s); } catch { if (stream === old) void leave(); }
  }
  const seenAgain = () => {
    if (document.hidden) return; away = performance.now(); const s = stream, t = s?.getVideoTracks()[0]; if (!s || !t) return; if (t.readyState === "ended") { void refilm(s); return; }
    void video.play().catch(() => { /* Tried again below. */ }); const at = video.currentTime; setTimeout(() => { if (stream === s && !document.hidden && (t.muted || video.paused || video.currentTime === at)) void refilm(s); }, 1500);
  };
  document.addEventListener("visibilitychange", seenAgain);
  async function enterCamera() {
    const ask = (typeof DeviceOrientationEvent === "undefined" ? undefined : DeviceOrientationEvent) as (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> }) | undefined;
    // iPhones want to be asked about motion in the very moment of the tap, before the camera.
    const motion = ask?.requestPermission?.().catch(() => "denied");
    const s = await cameraFor({ facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }); await motion;
    if (disposed) { s.getTracks().forEach((t) => t.stop()); return; }
    film(s); heading = null; turned.setFromEuler(e3.set(-0.5, 0, 0, "YXZ")); addEventListener("deviceorientation", felt);
    at.set(0, 0, 0); without = 1; sizeTo = size = SIZE.usual; set({ way: "camera" }); resize(); lookForFloor();
  }
  /** The front camera, as a mirror. Aethria comes up beside you and stays there. */
  async function enterMirror() {
    const s = await cameraFor({ facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } });
    if (disposed) { s.getTracks().forEach((t) => t.stop()); return; }
    film(s);
    sizeTo = size = SIZE.usual; orbitTo.yaw = orbit.yaw = 0; orbitTo.pitch = orbit.pitch = 0.1; aim.set(0, 0, 0); at.set(0, 0, 0); set({ way: "mirror" }); resize(); letIn();
  }
  /** Back on the page. */
  function onStage() {
    stream?.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null; removeEventListener("deviceorientation", felt); dim = 1; gone = false; act = null; stroll = null; held = false; lift = 0; loose = null; tourAt = null; reach.clear(); ride = null; rideHow = ""; at.set(0, 0, 0); home.set(0, 0, 0); yaw = yawTo = 0; orbitTo.yaw = 0; orbitTo.pitch = 0.16; sizeTo = size = SIZE.usual;
    ring.visible = gate.visible = false; missing = 0; if (disposed) return; set({ way: "studio", phase: "stage", away: 0, lost: false, tall: "", line: "" }); resize(); play("wave");
  }
  function leave(): Promise<void> | void { if (session) return session.end().catch(() => {}); onStage(); }

  /** On the page it stands beside the words on a wide screen and above them on a phone. */
  const resize = () => {
    if (renderer.xr.isPresenting) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = seen.way === "camera" ? 60 : seen.way === "mirror" ? (w > h ? 38 : 50) : w > h ? 34 : clamp(MathUtils.radToDeg(2 * Math.atan((0.52 * h) / (2.05 * w))), 40, 58) * (high ? 1.18 : 1);
    const beside = w >= 1024 || (h <= 480 && w > h); if (seen.way === "mirror") camera.setViewOffset(w, h, w > h ? -w * 0.24 : -w * 0.16, w > h ? 0 : -h * 0.06, w, h); else if (seen.way === "studio") camera.setViewOffset(w, h, beside ? -w * 0.22 : 0, beside ? 0 : h * (high ? 0.25 : 0.17), w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix();
    magic.fit(w, h, seen.way === "mirror"); magic.page(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#ffffff");
  };
  const watch = new ResizeObserver(resize); watch.observe(canvas);

  function lights(dt: number) {
    const k = 1 - Math.exp(-3 * dt);
    if (lit) {
      const d = guess.directionalLight, sh = guess.lightProbe.sh.coefficients[0]!, soft = clamp((sh.x * 0.3 + sh.y * 0.6 + sh.z * 0.1) * 0.6, 0.2, 1.1);
      // A lamp near the horizon would throw a shadow across the whole room, so it never sinks below about 35 degrees.
      sunTo.copy(d.position); if (sunTo.lengthSq() < 0.01) sunTo.set(-0.3, 1, 0.3); sunTo.normalize(); if (sunTo.y < 0.57) { const r = Math.hypot(sunTo.x, sunTo.z) || 1, s = 0.82 / r; sunTo.set(sunTo.x * s, 0.57, sunTo.z * s); }
      sun.color.lerp(d.color, k); sun.intensity = MathUtils.lerp(sun.intensity, clamp(d.intensity * 1.6, 0.5, 4), k); scene.environmentIntensity = MathUtils.lerp(scene.environmentIntensity, soft * 0.75, k); sky.intensity = MathUtils.lerp(sky.intensity, 0.1, k); back.intensity = MathUtils.lerp(back.intensity, 0.25, k);
    } else { sunTo.set(-0.5, 1, 0.62).normalize(); sun.intensity = MathUtils.lerp(sun.intensity, 2.4 * dim, k); sky.intensity = MathUtils.lerp(sky.intensity, 0.6 * dim, k); scene.environmentIntensity = MathUtils.lerp(scene.environmentIntensity, 0.62 * dim, k); back.intensity = 1.1 * dim; sun.color.lerp(WARM, k); }
    sunWay.lerp(sunTo, k).normalize(); const reachOf = size * 1.5 + lift;
    sun.target.position.copy(at); sun.target.position.y += size * 0.5; sun.position.copy(sun.target.position).addScaledVector(sunWay, 4 + size); back.target.position.copy(at); back.position.copy(at).add(v.set(1.5, 1.4, -2));
    const c = sun.shadow.camera; if (Math.abs(c.right - reachOf) > 0.02) { c.left = c.bottom = -reachOf; c.right = c.top = reachOf; c.near = 0.5; c.far = 10 + size * 3; c.updateProjectionMatrix(); }
  }

  /** What it does when nobody asks. */
  function mind(dt: number, near: number, inView: boolean) {
    if (seen.phase === "search" || seen.phase === "aim" || act || stroll || held || two || lift > 0 || poise !== "rest" || (ride && ride.how !== "board") || copied) return;
    quiet += dt; idle -= dt; shy -= dt;
    if (!inView) { unseen += dt; return; }
    if (unseen > 4 && seen.phase === "here") { unseen = 0; answer("wave", ROOM_SAYS.back, "arrive"); return; } unseen = 0;
    if (seen.phase === "here" && shy < 0) { if (near < size * 0.55 + 0.12) { shy = 25; answer("shy", ROOM_SAYS.near, "wink"); return; } if (near > 3.2 + size) { shy = 40; answer("wave", ROOM_SAYS.far, "arrive"); return; } }
    if (gentle) return;
    if (quiet > 50) { play("sleep"); return; }
    if (idle > 0) return; idle = 5 + Math.random() * 7;
    // On a real floor it also wanders a step or two. Never on a table, where it could walk off the edge.
    if (seen.way === "xr" && Math.random() < 0.28 && from.setFromMatrixPosition(lens().matrixWorld).y - at.y > 0.85 && at.y - lowest < 0.12) { const a = Math.random() * Math.PI * 2, r = size * (0.3 + Math.random() * 0.4); v.set(home.x + Math.cos(a) * r, at.y, home.z + Math.sin(a) * r); go(v); return; }
    if (!bag.length) bag = [...ALONE].sort(() => Math.random() - 0.5); play(bag.pop()!);
  }

  /** Where it is on its way round the person. All of it is measured in heads, so it fits a child near the camera and a class at the back. */
  function travel(dt: number) {
    const go2 = tour!, p = spot2; go2.t += dt; const t = go2.t, w = p?.wide ?? 0, end = () => { tour = null; tourAt = null; magic.behind(false); stand(null); go2.done(); };
    if (!p || seen.way !== "mirror") { end(); return; }
    if (go2.name === "peek") {
      const step = t < 1.1 ? 0 : t < 3.4 ? 1 : t < 4.2 ? 2 : t < 6.4 ? 3 : t < 7 ? 4 : 5; if (step === 5) { end(); return; }
      if (step !== go2.step) { go2.step = step; if (step === 0) magic.behind(true); if (step === 1) { chime("peek"); play("wave"); set({ line: "Up here!" }); hush = 2; } if (step === 3) { chime("wink"); play("wink"); set({ line: "Boo!" }); hush = 2; } }
      const [x, y] = ([[0, 1.15], [0, -0.12], [0.2, 1.15], [1.15, 0.95], [0.4, 1.2]] as const)[step]!; stand({ x: p.x + x * w, y: p.y + y * w, tall: w * 1.84 });
    } else {
      const f = t / 5.6; if (f >= 1) { end(); return; } const a = f * Math.PI * 4, back = Math.sin(a) > 0; magic.behind(back);
      if (go2.step < 0) { go2.step = 0; chime("spin"); } stand({ x: p.x + Math.cos(a) * w * 1.9, y: p.y + w * (0.85 - 0.3 * Math.sin(a)), tall: w * (back ? 1.26 : 1.8) }); yawTo = -a - Math.PI; keepYaw = 0.2;
    }
  }

  const lerp = MathUtils.lerp, damp = MathUtils.damp, eye = new Vector3(), head = new Vector3(), local = new Vector3();
  /* ---- The room for everybody else who lives in it. Hands go through one controller, and everything moves in this one loop. ---- */
  const parts = new Set<(dt: number, now: number) => void>(), v2 = new Vector3();
  const body2: Me = {
    at, home, size: () => size, away: () => gone || act?.name === "arrive" || Boolean(tour) || seen.phase === "search" || seen.phase === "aim", act: (n) => { play(n); quiet = 0; }, say: (w) => say(w === "held" ? REACTS.held : ROOM_SAYS.wave), part: (x, y) => { const h = onIt(x, y); return h && partAt(h); }, poke: (p) => poke(p), burst: () => burst(14, 0.6, 0.8, 1.4),
    toss(to) { lift = Math.max(0, at.y); at.y = 0; loose = new Vector3(clamp(to.x, -2.6, 2.6), clamp(to.y, -1, 3), 0); ride = null; rideHow = ""; act = null; }, step(way2) { if (!stroll && !ride && !loose) { stroll = null; home.x = clamp(home.x, -0.4, 0.4); at.x = clamp(at.x, -0.6, 0.6); loose = new Vector3(way2 * 0.9, 1.15, 0); } }, look(p) { watchTo = p ? 0.85 : 0; if (p) gaze.lerp(p, watching < 0.05 ? 1 : 0.3); },
  };
  const base2: Omit<Stage, "offer" | "on" | "happen" | "grips"> = {
    scene, camera, renderer, far, video, gentle, me: body2, depth: () => (near() ? STAGE : PALM), glass: () => { const [w, h] = screenSize(); return { w, h }; }, mirrored: () => seen.way === "mirror",
    onGlass: (d: Dot) => { const [w, h] = screenSize(); return video.videoWidth ? onScreen(d, { w: video.videoWidth, h: video.videoHeight }, { w, h }, seen.way === "mirror") : { x: 0, y: 0 }; }, film: () => { const [w, h] = screenSize(); return Math.max(h, (w * (video.videoHeight || h)) / (video.videoWidth || w)); },
    // `depth` is measured straight ahead, so things side by side are equally large.
    place(x, y, depth, to) { rayAt(x, y); v2.set(0, 0, -1).transformDirection(lens().matrixWorld); return to.copy(from).addScaledVector(way, depth / Math.max(0.2, way.dot(v2))); },
    seen(p) { const c = lens(), [w, h] = screenSize(); v2.copy(p).applyMatrix4(c.matrixWorldInverse); const depth = -v2.z; v2.applyMatrix4(c.projectionMatrix); return { x: ((v2.x + 1) / 2) * w, y: ((1 - v2.y) / 2) * h, depth }; }, metre: (depth) => screenSize()[1] / (2 * depth * Math.tan(MathUtils.degToRad(camera.fov) / 2)),
    every(f) { parts.add(f); return () => { parts.delete(f); }; }, grain: magic.grain, chime: (n) => chime(n), buzz,
  };
  const reach = makeReach(base2, rings), room3: Stage = { ...base2, offer: reach.offer, on: reach.on, happen: reach.happen, grips: reach.grips };
  // The person as a thing in the room, beside the board. Aethria takes the place that the layout leaves for it.
  let laid: (c: Classroom | null) => void = () => {}; const person = makePerson(room3, magic.film, (c) => { anchor2 = c && c.aethria; quiet = 0; laid(c); });
  /** Along the tour, and home again. */
  function stand(on: Perch | null) { tourAt = on; if (on) { quiet = 0; if (!ride) { stroll = null; held = false; act = null; chime("held"); } } else chime("hop"); }

  let last = 0;
  function frame(now: number, xr?: XRFrame) {
    const dt = clamp((now - last) / 1000, 0.001, 0.05); govern(now - last); last = now; time += dt;
    if (xr && session) sense(xr, dt);
    else if (seen.way === "camera") {
      camera.position.set(0, HEIGHT, 0); camera.quaternion.slerp(turned, 1 - Math.exp(-20 * dt)); camera.updateMatrixWorld();
      if (gone) { const [w, h] = screenSize(); rayAt(w / 2, h / 2); const f = floorHit(from.toArray(), way.toArray(), 0, 4.5); found(f && Math.hypot(f[0], f[2]) > 0.45 ? v.set(...f) : null, dt); }
      if ((nextLight -= dt) < 0) { nextLight = 0.5; readLight(); }
    } else if (near()) {
      if (seen.way === "mirror" && (nextLight -= dt) < 0) { nextLight = 0.5; readLight(); }
      orbit = { yaw: damp(orbit.yaw, orbitTo.yaw, 8, dt), pitch: damp(orbit.pitch, orbitTo.pitch, 8, dt) }; const r = STAGE; camera.position.set(Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * r, 0.36 + Math.sin(orbit.pitch) * r, Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * r); camera.lookAt(0, 0.36, 0); camera.updateMatrixWorld();
    }
    eye.setFromMatrixPosition(lens().matrixWorld); reach.frame(dt, now);
    // It looks at the person, and the camera is only where they are seen from.
    if (seen.way === "mirror") { face.x = damp(face.x, face.toX, 6, dt); face.y = damp(face.y, face.toY, 6, dt); eye.x += face.x * 1.1; eye.y += face.y * 0.6; }
    // Hands and what they hold are more interesting than anything else. It turns its head to them, but never its back to the person.
    watching = damp(watching, watchTo, 7, dt); if (watching > 0.01) eye.lerp(v.set(gaze.x, gaze.y, Math.max(gaze.z, at.z + 0.55)), watching);
    size = damp(size, sizeTo, 12, dt); const k = size / TALL;

    if (tour) travel(dt);
    // Being carried, falling, walking, standing.
    const carried = reach.carry(dt, now), spot3 = tourAt ?? anchor2; if (carried) { ride = carried; stroll = null; loose = null; held = false; }
    else if (spot3 && !gone && act?.name !== "arrive") { const away = near() ? STAGE : PALM; ride = spare; room3.place(spot3.x, spot3.y, away, spare.to); spare.tall = spot3.tall / room3.metre(away); spare.stiff = tourAt ? 11 : 6.5; spare.tilt = 0; spare.yaw = null; }
    else if (ride) { ride = null; speed.set(0, 0, 0); sizeTo = sizeWas; if (!loose) { if (at.distanceTo(home) < 0.12) { at.copy(home); sizeTo = sizeWas; }
      // Its place in the room may be metres behind the board. It doesn't walk that far: it is gone here, and there again.
      else if (!near() && at.distanceTo(home) > 0.8) { at.copy(home); size = 0.02; chime("pop"); burst(14, 0.04, 0.8, 0.9); } else { flew = true; go(home); if (!stroll) { at.copy(home); flew = false; } } } }
    if (ride) {
      if (!rideHow) sizeWas = seen.way === "camera" || seen.way === "xr" ? sizeTo : SIZE.usual; if (ride.how !== rideHow) { rideHow = ride.how; rideT = 0; } rideT += dt; const s = ride.stiff; speed.copy(at); at.set(damp(at.x, ride.to.x, s, dt), damp(at.y, ride.to.y, s, dt), damp(at.z, ride.to.z, s, dt)); speed.subVectors(at, speed).divideScalar(dt);
      if (ride.tall > 0) sizeTo = clamp(ride.tall, 0.12, 0.95); else if (ride.tall < 0) sizeTo = sizeWas; lift = fall = 0; quiet = 0; tilt = damp(tilt, ride.tilt, 8, dt);
    } else if (loose) {
      // Let go in the air: it flies on, bounces once if it was fast, and walks home by itself.
      loose.y -= 7 * dt; lift += loose.y * dt; at.x += loose.x * dt; at.z += loose.z * dt; const mid = near() ? 0 : home.x, wall = near() ? Math.max(Math.abs(home.x), room3.glass().w / 2 / room3.metre(STAGE) - size * 0.3) : 3; if (Math.abs(at.x - mid) > wall) { at.x = mid + Math.sign(at.x - mid) * wall; loose.x *= -0.5; } speed.copy(loose); sizeTo = sizeWas; rideHow = ""; tilt = damp(tilt, 0, 8, dt);
      if (lift <= 0) { lift = 0; const hard = -loose.y; burst(8, 0.03, 0.9, 0.6); buzz(14); if (hard > 2.6) { loose.y = hard * 0.36; loose.x *= 0.6; chime("hop"); } else { const from2 = Math.abs(loose.x) > 0.8; loose = null; speed.set(0, 0, 0); if (from2) answer("dizzy", REACTS.dizzy); else answer("land", REACTS.dropped, "hop"); back2 = 1.9; } }
    } else if (held) { speed.copy(at); at.x = damp(at.x, pull.x, 14, dt); at.z = damp(at.z, pull.z, 14, dt); at.y = damp(at.y, pull.y || at.y, 10, dt); speed.subVectors(at, speed).divideScalar(dt); lift = damp(lift, size * 0.2, 10, dt); fall = 0; rideHow = ""; }
    else { rideHow = ""; tilt = damp(tilt, 0, 8, dt); speed.multiplyScalar(Math.exp(-9 * dt)); if (lift > 0) { fall += 9.8 * dt; lift -= fall * dt; if (lift <= 0) { lift = 0; answer("land", REACTS.dropped, "hop"); burst(10, 0.03, 1.1, 0.7); buzz(14); home.copy(at); pin = true; } } if (back2 > 0 && (back2 -= dt) <= 0 && !stroll) go(home); }
    keepYaw -= dt;
    const pose: Pose = resting(time), toEye = Math.atan2(eye.x - at.x, eye.z - at.z);
    if (gentle) { pose.roll *= 0.3; pose.twist *= 0.3; }
    if (stroll) {
      stroll.t += dt; const f = clamp(stroll.t / stroll.long, 0, 1); at.lerpVectors(stroll.from, stroll.to, f); const step = stroll.to.y - stroll.from.y; yawTo = Math.atan2(stroll.to.x - stroll.from.x, stroll.to.z - stroll.from.z); hop(pose, Math.min(f * stroll.hops, stroll.hops - 1e-4));
      // Up to a table or down from one is a leap: high enough to clear the edge on the way.
      if (Math.abs(step) > 0.06) pose.y += ((Math.abs(step) + size * 0.25) * Math.sin(Math.PI * f)) / k;
      if (f >= 1) { stroll = null; flew = false; pin = true; keepYaw = 0; yawTo = toEye; turning = true; quiet = 0; if (asked) { asked = false; play("wave"); } }
    } else if (ride && ride.yaw !== null) { yawTo = ride.yaw; turning = true; } else if (!held && keepYaw <= 0 && act?.name !== "sleep") { const gap = wrap(toEye - yawTo); if (Math.abs(gap) > 0.55) turning = true; if (turning) { yawTo += gap * (1 - Math.exp(-6 * dt)); if (Math.abs(gap) < 0.04) turning = false; } }
    const left = wrap(yawTo - yaw); yaw += left * (1 - Math.exp(-(stroll ? 12 : 7) * dt));
    // It turns on its feet, in small steps, not like something on a plate.
    if (!stroll && !held && Math.abs(left) > 0.05) { const s = Math.sin(time * 17) * Math.min(1, Math.abs(left) * 4); pose.stepL += Math.max(0, s) * 0.045; pose.stepR += Math.max(0, -s) * 0.045; pose.roll += s * 0.03; }

    poised = damp(poised, poise === "rest" ? 0 : 1, 9, dt);
    if (poise !== "rest" && !stroll && !held) { const to: Pose = { ...pose }; manner(poise, time, loud, to); for (const n of ["squash", "pitch", "roll", "own", "lookX", "lookY", "starTurn"] as const) pose[n] = lerp(pose[n], to[n], poised); pose.left = to.left; pose.right = to.right; pose.mouth = to.mouth; }
    const loop = ride && LOOP[ride.how]; if (loop) ACTS[loop].play(ride!.how === "finger" ? ride!.steps : rideT, pose);
    if (copied && !stroll && !held) { pose.left = copied.left ?? pose.left; pose.right = copied.right ?? pose.right; pose.roll += copied.lean * 0.8; }
    if (seen.way === "mirror" && poise !== "talk") { pose.roll += face.roll * 0.7; if (smiling > 0.5 && !act) pose.eyes = "happy"; }
    if (act) {
      const a = act, info = ACTS[a.name], before = a.t; a.t += dt; const w = a.name === "arrive" ? 1 - smooth(a.t, info.long - 0.3, info.long) : smooth(a.t, 0, 0.16) * (Number.isFinite(info.long) ? 1 - smooth(a.t, info.long - 0.22, info.long) : 1), to: Pose = { ...pose, left: [...pose.left], right: [...pose.right] }; info.play(a.t, to);
      for (const n of ["y", "squash", "pitch", "roll", "star", "lookX", "lookY", "own", "stepL", "stepR"] as const) pose[n] = lerp(pose[n], to[n], w);
      // A full turn ends where it began, so it never has to be unwound.
      for (const n of ["twist", "starTurn"] as const) pose[n] += w > 0.999 ? to[n] - pose[n] : wrap(to[n] - pose[n]) * w;
      for (const n of ["left", "right"] as const) pose[n] = pose[n].map((x, i) => lerp(x, to[n][i]!, w)) as V3; if (w > 0.4) { pose.eyes = to.eyes; pose.mouth = to.mouth; }
      if (a.name === "arrive") { gate.visible = a.t < 2.6; gateMat.uniforms.uOpen!.value = smooth(a.t, 0, 0.6) * (1 - smooth(a.t, 1.9, 2.55)); if (before < 0.75 && a.t >= 0.75) { chime("star"); burst(16, 0.05, 0.7, 2.4); } if (before < 1.75 && a.t >= 1.75) { chime("hop"); burst(12, 0.03, 1.3, 0.6); buzz(26); } }
      if (a.t >= info.long) { act = null; gate.visible = false; if (a.name === "arrive") { answer("wave", ROOM_SAYS.hello, "arrive"); idle = 8; } }
    }
    if (poise === "talk" && act?.name !== "arrive") pose.mouth = mouthFor(loud);
    blend(pose, act ? `${act.name}${acts}` : loop ?? (stroll ? "hop" : loose ? "loose" : poise), dt, act?.name === "arrive");
    // It watches whoever holds the phone: first the eyes, then a little of the body, then its feet.
    me.position.copy(at); me.position.y += lift; me.rotation.set(0, yaw, tilt); me.scale.setScalar(k); me.visible = !gone; me.updateMatrixWorld();
    local.copy(eye).applyMatrix4(m4.copy(me.matrixWorld).invert()); local.y -= EYES; const side = Math.atan2(local.x, local.z), rise = Math.atan2(local.y, Math.hypot(local.x, local.z)), awake = act?.name !== "sleep";
    neck = damp(neck, awake && !stroll ? clamp(side, -0.6, 0.6) * (1 - pose.own) : 0, 5, dt); pose.twist += neck * 0.7; if (awake) pose.pitch -= clamp(rise - 0.25, -0.3, 0.7) * 0.24 * (1 - pose.own);
    pose.lookX = lerp(clamp((side - neck * 0.7) * 1.9, -1, 1), pose.lookX, pose.own); pose.lookY = lerp(clamp((rise - 0.32) * 1.7, -1, 1), pose.lookY, pose.own);
    if (!act && !stroll && !gentle) { const wander = Math.sin(time * 0.53) * Math.sin(time * 0.31 + 2); if (wander > 0.78) { pose.lookX = Math.sign(Math.sin(time * 0.2)) * 0.8; pose.lookY = 0.1; } }
    v.copy(speed).applyAxisAngle(UP, -yaw); pose.roll -= clamp(v.x * 0.22, -0.5, 0.5); pose.pitch -= clamp(v.z * 0.22, -0.45, 0.45);
    // Its arm points at what it is talking about, and its eyes go there first.
    shown = damp(shown, showing && !loop && act?.name !== "arrive" ? 1 : 0, 6, dt); if (showing) room3.place(showing.x, showing.y, near() ? STAGE - 0.35 : PALM, arm); if (shown > 0.02) { local.copy(arm).applyMatrix4(m4.copy(me.matrixWorld).invert()); const s = local.x < 0 ? "left" : "right", sx = s === "left" ? -0.36 : 0.36; v.set(local.x - sx, local.y - 0.34, local.z).setLength(0.34 + 0.02 * Math.sin(time * 5)); for (const [i, x] of [sx + v.x, 0.34 + v.y, Math.max(0.12, v.z)].entries()) pose[s][i] = lerp(pose[s][i]!, x, shown); pose.lookX = lerp(pose.lookX, clamp(Math.atan2(local.x, Math.max(0.3, local.z)) * 1.4, -1, 1), shown * 0.8); pose.lookY = lerp(pose.lookY, clamp((local.y - EYES) * 0.9, -1, 1), shown * 0.8); }
    for (const s of ["left", "right"] as const) { const fast = act?.name === "arrive" && act.t < 0.8 ? 1 : 1 - Math.exp(-20 * dt); hand[s].lerp(v.set(...pose[s]), fast); pose[s] = hand[s].toArray(); }
        // The star hangs on nothing, so it comes along a moment later and swings past.
    tailAt.set(at.x, at.y + lift + pose.y * k, at.z); if (tail.distanceTo(tailAt) > 1.2) { tail.copy(tailAt); swing.set(0, 0, 0); } swing.addScaledVector(v.subVectors(tailAt, tail), 130 * dt).multiplyScalar(Math.exp(-9 * dt)); tail.addScaledVector(swing, dt); sway.subVectors(tail, tailAt).divideScalar(k).applyAxisAngle(UP, -yaw).clampLength(0, 0.16); if (gentle) sway.multiplyScalar(0.2);
    pose.squash += clamp(-sway.y * 0.55, -0.06, 0.08);
    // One mood for the light inside, the dust around it and everybody who asks.
    mood = moodOf({ act: act?.name ?? null, manner: poise, riding: ride?.how ?? null, held, falling: Boolean(loose) }); const feel = MOODS[mood], beat = feel.beat + (poise === "talk" ? loud * 0.88 : mood === "thinking" ? 0.3 * Math.sin(time * 5) : mood === "listening" ? 0.08 * Math.sin(time * 2.4) : 0.05 * Math.sin(time * 1.1));
    body.take(pose, time, dt, { loud: poise === "talk" ? loud : 0, beat, sway }); floor.constant = -(at.y - 0.001) + (gate.visible ? 0 : 0.05);

    ground.position.copy(at); ground.visible = !gone && !ride && !flew; const high = Math.max(0, lift / k + pose.y), above = pose.y < -0.25 ? 0 : 1; shade.scale.setScalar(Math.max(3, size * 6));
    touch.scale.set(1.12 * k * (1 + high * 0.5), 0.94 * k * (1 + high * 0.5), 1); touchMat.opacity = 0.55 * above * Math.exp(-high * 5); glow.scale.setScalar(2.1 * k * (1 + high)); glowMat.opacity = 0.17 * above * Math.exp(-high * 1.6) * (lit ? clamp(scene.environmentIntensity * 1.6, 0.4, 1) : 1); shadeMat.opacity = lit ? clamp(0.16 + sun.intensity * 0.07, 0.18, 0.42) : 0.26;
    gate.position.copy(at); gate.position.y += 0.004; gate.scale.setScalar(PORTAL * 2 * k); gateMat.uniforms.uTime!.value = time;
    if (ring.visible) { ring.position.copy(aim); ring.position.y += 0.004; ring.scale.setScalar(damp(ring.scale.x, size * 0.95 * (1 + 0.04 * Math.sin(time * 3)), 12, dt)); arcs.rotation.z = time * 0.6; } else ring.scale.setScalar(0.1);
    flying.forEach((b, i) => { b.age += dt; const f = b.age / b.long; if (f < 1) { b.v.y -= 3.2 * k * dt; b.at.addScaledVector(b.v, dt); if (b.at.y < at.y + b.r) { b.at.y = at.y + b.r; b.v.y *= -0.4; } } m4.makeRotationFromEuler(e3.set(b.age * 7 + i, b.age * 5, 0)).scale(v.setScalar(f < 1 ? b.r * (1 - f * f) : 0)).setPosition(b.at); bits.setMatrixAt(i, m4); }); bits.instanceMatrix.needsUpdate = true;
    lights(dt);
    // Light in the air: a few grains always, a ring of them while it thinks, more with every word.
    if (!gone && !gentle && Math.random() < dt * (tour ? 70 : feel.dust + (poise === "talk" ? loud * 34 : 0))) { const a = poise === "think" ? time * 5 : Math.random() * Math.PI * 2, r = (poise === "think" ? 0.3 : 0.5) * k, y = poise === "think" ? 1.05 : tour ? 0.3 + Math.random() * 0.6 : 0.2 + Math.random() * 0.9; magic.grain(at.x + Math.cos(a) * r, at.y + lift + y * k, at.z + Math.sin(a) * r, magic.any(0.03), 0.05 + Math.random() * 0.07, 0, (0.022 + Math.random() * 0.03) * k * 1.6, 0.9 + Math.random() * 1.1); }
    if (seen.way === "mirror" && spot2) { const p = spot2, tall = 2 * (STAGE - 0.3) * Math.tan(MathUtils.degToRad(camera.fov) / 2), wide = (p.wide / screenSize()[1]) * tall, up = Math.hypot(p.top.x - p.x, p.top.y - p.y) * 0.75; rayAt(p.top.x + Math.sin(p.roll) * up, p.top.y - Math.cos(p.roll) * up); magic.crown(crownAt.copy(from).addScaledVector(way, STAGE - 0.3), wide * 0.95, -p.roll, dt); } else magic.crown(null, 1, 0, dt);
    for (const f of parts) f(dt, now);
    magic.tick(dt, renderer.xr.isPresenting ? "none" : stream && !person.on() ? "film" : "page");

    // The words float above its star, and never leave the screen while it is on it.
    const c = lens(), [w, h] = screenSize(); head.copy(at); head.y += lift + (TALL + 0.14 + Math.max(0, pose.y)) * k; local.copy(head).applyMatrix4(c.matrixWorldInverse); const behind = local.z > 0, ahead = v.copy(head).project(c); v.set(ahead.x, ahead.y, 0);
    const inView = !behind && Math.abs(v.x) < 1.15 && v.y > -1.1 && local.set(at.x, at.y + size * 0.3, at.z).project(c).y < 1.1;
    set({ away: !gone && seen.phase === "here" && !inView && (behind || Math.abs(v.x) > 1.15) ? ((behind ? -v.x : v.x) < 0 ? -1 : 1) : 0 });
    bubble.style.opacity = seen.line && inView && !gone ? "1" : "0"; const half = bubble.offsetWidth / 2 + 12; bubble.style.transform = `translate(-50%, -100%) translate(${clamp(((v.x + 1) / 2) * w, half, w - half).toFixed(1)}px, ${clamp(((1 - v.y) / 2) * h, bubble.offsetHeight + 84, h - 170).toFixed(1)}px)`;
    if (hush > 0 && (hush -= dt) <= 0) set({ line: "" }); if (tallHush > 0 && !two && (tallHush -= dt) <= 0) set({ tall: "" });
    mind(dt, eye.distanceTo(head.set(at.x, at.y + size * 0.5, at.z)), inView);
    renderer.render(scene, camera);
  }
  video.addEventListener("resize", resize); resize(); setTier(); play("wave"); renderer.setAnimationLoop(frame);
  const lostGl = (e: Event) => { e.preventDefault(); renderer.setAnimationLoop(null); onLost(); }, foundGl = () => onBack?.(); canvas.addEventListener("webglcontextlost", lostGl); canvas.addEventListener("webglcontextrestored", foundGl);

  const api = {
    enterXR, enterCamera, enterMirror, leave,
    /** How it stands while it is talked with. */
    poise(m: Manner) { if (m === poise) return; poise = m; loud = 0; quiet = 0; if (m !== "rest") { if (act?.name === "sleep") act = null; set({ line: "" }); } },
    /** How loud its voice is right now, from 0 to 1. */
    voice(n: number) { loud = n; },
    /** Does something without words, along with what it is saying. */
    act(name: ActName) { if (gone || held || act?.name === "arrive" || (stroll && !ride)) return; play(name); quiet = 0; },
    /** Where the person's face is on the screen, -1 to 1 each way, or null when nobody is there. */
    see(p: (HeadSpot & { smile: number }) | null) {
      const [w, h] = screenSize(); if (p) { face.toX = (p.x / w) * 2 - 1; face.toY = 1 - (p.y / h) * 2; } smiling = MathUtils.lerp(smiling, p?.smile ?? 0, 0.2); face.roll = MathUtils.lerp(face.roll, p ? -p.roll : 0, 0.3);
      if (p) { if (alone && performance.now() - alone > 5000 && seen.phase === "here" && poise === "rest" && !act && !tour) answer("wave", ROOM_SAYS.back, "arrive"); alone = 0; spot2 = spot2 ? { ...p, x: MathUtils.lerp(spot2.x, p.x, 0.6), y: MathUtils.lerp(spot2.y, p.y, 0.6), wide: MathUtils.lerp(spot2.wide, p.wide, 0.4) } : p; } else { alone ||= performance.now(); if (performance.now() - alone > 600) spot2 = null; }
    },
    /** The person's outline in the picture. */
    man: magic.man,
    /** Behind the person and up again, or all the way round them. False when nobody can be seen. */
    tour(name: "peek" | "circle", done: () => void) { if (!spot2 || seen.way !== "mirror" || gone || tour || person.on()) return false; tour = { name, t: 0, step: -1, done }; return true; },
    /** Wear its halo, or give it back. */
    wear(on: boolean) { magic.wear(on); chime(on ? "gold" : "poof"); },
    /** Their arms, so that its own do the same. */
    copy(arms: typeof copied) { copied = arms; if (arms) quiet = 0; },
    /** For toys, models, ink and the board. */
    stage: room3, reach,
    /** What the camera saw of the hands. */
    hands(list: Hand[], events: HandEvent[], when: number) { reach.hands(list, events, when); },
    /** The classroom: the person small and movable, Aethria beside them, and room for a board. `f` hears where everything is, each time that changes. */
    teach(f: ((c: Classroom | null) => void) | null) { laid = f ?? (() => {}); person.show(Boolean(f)); if (!f) showing = null; }, person,
    /** Where a place in the camera's picture is on the screen. */
    onPerson: (d: Dot) => (person.on() ? person.spot(d) : base2.onGlass(d)),
    /** Somewhere on the screen, floating, or back to its own place. */
    anchor(p: Perch | null) { anchor2 = p; quiet = 0; },
    /** Points at a place on the screen with one arm. */
    show(p: { x: number; y: number } | null) { showing = p; },
    mood: () => mood,
    burst() { burst(18, 0.7, 0.8, 1.6); },
    /** Draws the camera's picture and Aethria together, for a photo that stays on this device. Not in real AR, where the page never gets the picture. */
    photo(): HTMLCanvasElement | null {
      if (!stream || !video.videoWidth) return null; renderer.render(scene, camera);
      const out = document.createElement("canvas"), c = out.getContext("2d")!, w = (out.width = canvas.width), h = (out.height = canvas.height), k = Math.max(w / video.videoWidth, h / video.videoHeight), pw = video.videoWidth * k, ph = video.videoHeight * k;
      if (person.on()) { c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#ffffff"; c.fillRect(0, 0, w, h); c.drawImage(canvas, 0, 0, w, h); return out; }
      c.save(); if (seen.way === "mirror") { c.translate(w, 0); c.scale(-1, 1); } c.drawImage(video, (w - pw) / 2, (h - ph) / 2, pw, ph); c.restore(); c.drawImage(canvas, 0, 0, w, h); return out;
    },
    /** Asked for with a button. */
    ask(name: ActName) { if (gone || held || act?.name === "arrive") return; if (stroll) { stroll = null; pin = true; at.copy(ride ? at : home); } const words = (ROOM_SAYS as Partial<Record<ActName, readonly string[]>>)[name]; answer(name, words, { jump: "hop", hug: "love", wave: "arrive", dance: "juggle" }[name as string] ?? name); if (name !== "sing") keepYaw = Math.min(keepYaw, 0); if (name === "dance") burst(12, 0.6, 0.6, 1.4); },
    /** Somewhere else: it goes, and the ring comes back. */
    again() { if (seen.way === "studio" || gone) return; burst(24, 0.5, 1.2, 1.4); chime("poof"); without = 1; lookForFloor(); },
    comeHere() { if (gone || held || seen.phase !== "here" || act?.name === "arrive") return; v.copy(eye).sub(at); v.y = 0; const d = v.length(), to = eye.clone(); way.set(0, 0, -1).transformDirection(lens().matrixWorld); way.y = 0; if (way.lengthSq() < 0.01) return; to.addScaledVector(way.normalize(), Math.max(1.1, size * 1.6)); to.y = Number.isFinite(lowest) ? lowest : at.y; if (d < 0.2) return; asked = true; go(to); chime("mend"); },
    dispose() {
      disposed = true; person.dispose(); parts.clear(); clearTimeout(pressed); video.removeEventListener("resize", resize); magic.dispose(); renderer.setAnimationLoop(null); if (session) void session.end().catch(() => {}); stream?.getTracks().forEach((t) => t.stop()); video.srcObject = null; removeEventListener("deviceorientation", felt); watch.disconnect(); canvas.removeEventListener("webglcontextlost", lostGl); canvas.removeEventListener("webglcontextrestored", foundGl); document.removeEventListener("visibilitychange", seenAgain);
      pad.removeEventListener("pointerdown", down); pad.removeEventListener("pointermove", move); pad.removeEventListener("pointerup", up); pad.removeEventListener("pointercancel", up); pad.removeEventListener("wheel", wheel);
      body.dispose(); bits.dispose(); guess.dispose(); farMap?.dispose(); sun.shadow.map?.dispose(); owned.forEach((x) => x.dispose()); renderer.dispose();
    },
  };
  return api;
}
export type Room = ReturnType<typeof openRoom>;
