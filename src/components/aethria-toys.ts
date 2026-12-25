import {
  BufferGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, LatheGeometry, Mesh, MeshPhysicalMaterial, OctahedronGeometry, Quaternion, RingGeometry, Shape,
  SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, type Material, type Object3D,
} from "three";
import { clamp, type V3 } from "@/lib/aethria-shape";
import { lob, makeWorld, type Lump, type Rock } from "@/lib/physics";
import { THINGS, type ThingName } from "@/lib/things";
import { roomy, starShape } from "./aethria-body";
import type { Grip, Stage, Thing } from "./aethria-reach";

/** Everything that toys are made of. Each shape and each surface is made once, the first time it is needed, and shared by all toys of that kind. */
export function makeWorkshop(stage: Pick<Stage, "far">) {
  const shapes = new Map<string, BufferGeometry>(), skins = new Map<string, Material>(), pictures: CanvasTexture[] = [];
  const shape = (name: string, make: () => BufferGeometry) => { let g = shapes.get(name); if (!g) shapes.set(name, (g = make())); return g; };
  const skin = (color: string, more: { rough?: number; metal?: number; glow?: number; coat?: number; clear?: number; picture?: CanvasTexture } = {}) => {
    const key = `${color}${JSON.stringify({ ...more, picture: more.picture?.uuid })}`; let m = skins.get(key);
    if (!m) { m = roomy(new MeshPhysicalMaterial({ color, roughness: more.rough ?? 0.34, metalness: more.metal ?? 0, clearcoat: more.coat ?? 0.6, clearcoatRoughness: 0.15, emissive: new Color(color), emissiveIntensity: more.glow ?? 0.06, map: more.picture ?? null, transparent: (more.clear ?? 1) < 1, opacity: more.clear ?? 1, depthWrite: (more.clear ?? 1) > 0.6 }), stage.far); skins.set(key, m); } return m;
  };
  const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; pictures.push(t); return t; };
  const put = (to: Object3D, g: BufferGeometry, m: Material, at: V3 = [0, 0, 0], size: number | V3 = 1, turn: V3 = [0, 0, 0]) => { const x = new Mesh(g, m); x.position.set(...at); if (typeof size === "number") x.scale.setScalar(size); else x.scale.set(...size); x.rotation.set(...turn); x.castShadow = true; x.receiveShadow = true; to.add(x); return x; };
  const ball = () => shape("ball", () => new SphereGeometry(0.5, 40, 28)), tube = () => shape("tube", () => new CylinderGeometry(0.5, 0.5, 1, 32)), cone = () => shape("cone", () => new ConeGeometry(0.5, 1, 32)), box = () => shape("box", () => soft(0.5));
  /** A box with soft edges, which catch the light. */
  const soft = (r: number) => { const e = 0.07, s = new Shape(), k = r - e; s.moveTo(-k, -k); s.lineTo(k, -k); s.lineTo(k, k); s.lineTo(-k, k); s.closePath(); const g = new ExtrudeGeometry(s, { depth: 2 * k, bevelSize: e, bevelThickness: e, bevelSegments: 4 }); g.center(); return g; };
  const heartShape = () => shape("heart", () => { const s = new Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.85, 0.05, -0.48, 0.62, 0, 0.25); s.bezierCurveTo(0.48, 0.62, 0.85, 0.05, 0, -0.5); const g = new ExtrudeGeometry(s, { depth: 0.14, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 6, curveSegments: 24 }); g.center(); return g; });
  /** The lands are only hinted at. It is a toy globe and not a map. */
  const globe = () => paint(512, 256, (c) => { c.fillStyle = "#2f7fe0"; c.fillRect(0, 0, 512, 256); c.fillStyle = "#4fae6a"; const land = (l: [number, number][]) => { c.beginPath(); l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
    land([[60, 50], [130, 40], [165, 70], [140, 95], [120, 118], [100, 100], [70, 85]]); land([[135, 125], [170, 135], [175, 160], [155, 210], [142, 180]]); land([[240, 95], [290, 92], [315, 120], [295, 180], [275, 190], [262, 145], [240, 125]]); land([[245, 60], [290, 45], [400, 35], [450, 60], [425, 95], [385, 100], [365, 125], [350, 100], [300, 85], [255, 82]]); land([[410, 155], [450, 150], [462, 178], [425, 185]]);
    c.fillStyle = "#f4f8ff"; c.fillRect(0, 0, 512, 14); c.fillRect(0, 238, 512, 18); c.globalAlpha = 0.35; c.fillStyle = "#fff"; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse((i * 97) % 512, 40 + ((i * 53) % 180), 26, 5, 0, 0, 7); c.fill(); } });
  const craters = () => paint(256, 128, (c) => { c.fillStyle = "#cfd3dc"; c.fillRect(0, 0, 256, 128); for (let i = 0; i < 46; i++) { c.fillStyle = i % 3 ? "#b4b9c6" : "#e2e5ec"; c.beginPath(); c.ellipse((i * 71) % 256, (i * 37) % 128, 3 + (i % 7), 2 + (i % 6), 0, 0, 7); c.fill(); } });
  let world: CanvasTexture | null = null, moon: CanvasTexture | null = null;
  /** One toy, one metre high, with its middle at zero. */
  const MAKE: Record<ThingName, (g: Group) => void> = {
    ball: (g) => { put(g, ball(), skin("#4f46e5")); put(g, shape("stripe", () => new TorusGeometry(0.497, 0.022, 10, 64)), skin("#ffffff"), [0, 0, 0], 1, [Math.PI / 2.4, 0, 0]); put(g, shape("stripe", () => new TorusGeometry(0.497, 0.022, 10, 64)), skin("#5cc9f5"), [0, 0, 0], 1, [0, Math.PI / 3, 0]); },
    star: (g) => put(g, shape("star", () => starShape(0.52)), skin("#f3bd3a", { metal: 0.7, rough: 0.22, glow: 0.2 })), heart: (g) => put(g, heartShape(), skin("#f0447c", { glow: 0.16 })), cube: (g) => put(g, box(), skin("#5cc9f5")),
    pyramid: (g) => put(g, shape("pyramid", () => new ConeGeometry(0.66, 1, 4).rotateY(Math.PI / 4)), skin("#e8a13a")), ring: (g) => put(g, shape("ring", () => new TorusGeometry(0.36, 0.14, 20, 56)), skin("#e3a6f5")), crystal: (g) => put(g, shape("crystal", () => new OctahedronGeometry(0.5).scale(0.72, 1, 0.72)), skin("#8b7bff", { rough: 0.06, glow: 0.3, clear: 0.86 })),
    earth: (g) => { put(g, ball(), skin("#ffffff", { picture: (world ??= globe()), rough: 0.6, glow: 0 })); put(g, ball(), skin("#8fd0ff", { clear: 0.13, coat: 0 }), [0, 0, 0], 1.06); }, moon: (g) => put(g, ball(), skin("#ffffff", { picture: (moon ??= craters()), rough: 0.9, coat: 0, glow: 0 })),
    saturn: (g) => { put(g, ball(), skin("#e7c98d", { rough: 0.6 }), [0, 0, 0], 0.72); put(g, shape("saturn", () => new RingGeometry(0.46, 0.78, 64)), skin("#d9b77c", { clear: 0.85, rough: 0.7, coat: 0 }), [0, 0, 0], 1, [Math.PI / 2.35, 0.25, 0]); (g.children[1] as Mesh).receiveShadow = false; }, sun: (g) => { put(g, ball(), skin("#ffb52e", { glow: 1.1, rough: 0.9, coat: 0 }), [0, 0, 0], 0.86).castShadow = false; put(g, ball(), skin("#ffd76a", { glow: 0.8, clear: 0.2, coat: 0 }), [0, 0, 0], 1.02).castShadow = false; },
    rocket: (g) => { put(g, shape("hull", () => new LatheGeometry([[0, 0.5], [0.09, 0.4], [0.15, 0.24], [0.17, 0.05], [0.15, -0.2], [0.11, -0.32], [0, -0.32]].map(([x, y]) => new Vector2(x, y)), 32)), skin("#f4f6fb")); put(g, ball(), skin("#5cc9f5", { glow: 0.3 }), [0, 0.12, 0.14], [0.13, 0.13, 0.08]); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; put(g, box(), skin("#f0447c"), [Math.sin(a) * 0.17, -0.26, Math.cos(a) * 0.17], [0.03, 0.2, 0.16], [0, a, 0]); } put(g, cone(), skin("#ffb52e", { glow: 1.2, coat: 0 }), [0, -0.42, 0], [0.15, 0.2, 0.15], [Math.PI, 0, 0]).name = "fire"; },
    apple: (g) => { put(g, shape("apple", () => new LatheGeometry([[0, 0.3], [0.12, 0.37], [0.3, 0.36], [0.44, 0.2], [0.46, 0], [0.38, -0.24], [0.22, -0.4], [0.08, -0.42], [0, -0.37]].map(([x, y]) => new Vector2(x, y)), 36)), skin("#e23b4e")); put(g, tube(), skin("#6b4a2b", { coat: 0 }), [0.02, 0.43, 0], [0.045, 0.22, 0.045], [0, 0, -0.2]); put(g, ball(), skin("#4fae6a"), [0.13, 0.46, 0], [0.24, 0.05, 0.12], [0, 0, 0.4]); },
    book: (g) => { put(g, box(), skin("#4338ca"), [0, 0, 0.09], [0.78, 1, 0.06]); put(g, box(), skin("#4338ca"), [0, 0, -0.09], [0.78, 1, 0.06]); put(g, box(), skin("#4338ca"), [-0.37, 0, 0], [0.05, 1, 0.22]); put(g, box(), skin("#f6f2e6", { coat: 0, rough: 0.9 }), [0.01, 0, 0], [0.72, 0.94, 0.15]); put(g, shape("star", () => starShape(0.52)), skin("#f3bd3a", { metal: 0.7, rough: 0.22, glow: 0.2 }), [0.03, 0.05, 0.13], 0.3); },
    balloon: (g) => { put(g, shape("balloon", () => new LatheGeometry([[0, 0.5], [0.16, 0.47], [0.31, 0.32], [0.34, 0.14], [0.26, -0.08], [0.1, -0.23], [0.03, -0.27], [0.05, -0.3], [0, -0.3]].map(([x, y]) => new Vector2(x, y)), 36)), skin("#f0447c", { rough: 0.12, glow: 0.12 })); put(g, tube(), skin("#c7cede", { coat: 0 }), [0, -0.4, 0], [0.008, 0.2, 0.008]); },
    pencil: (g) => { put(g, shape("hex", () => new CylinderGeometry(0.075, 0.075, 0.7, 6)), skin("#f5b82e")); put(g, shape("tip", () => new ConeGeometry(0.075, 0.16, 6)), skin("#f1d9b3", { coat: 0 }), [0, -0.43, 0], 1, [Math.PI, 0, 0]); put(g, cone(), skin("#1e1b4b"), [0, -0.485, 0], [0.05, 0.055, 0.05], [Math.PI, 0, 0]); put(g, tube(), skin("#c7cede", { metal: 0.8 }), [0, 0.38, 0], [0.155, 0.07, 0.155]); put(g, tube(), skin("#f08aa8"), [0, 0.45, 0], [0.145, 0.09, 0.145]); },
    tree: (g) => { put(g, tube(), skin("#7a5636", { coat: 0, rough: 0.9 }), [0, -0.33, 0], [0.13, 0.36, 0.13]); for (const [y, s, c] of [[0, 0.62, "#3f9a5b"], [0.2, 0.5, "#4fae6a"], [0.37, 0.34, "#6cc487"]] as const) put(g, shape("leaf", () => new IcosahedronGeometry(0.5, 1)), skin(c, { coat: 0, rough: 0.8 }), [0, y - 0.04, 0], s); },
    coin: (g) => { put(g, tube(), skin("#f3bd3a", { metal: 0.9, rough: 0.2, glow: 0.16 }), [0, 0, 0], [1, 0.12, 1], [Math.PI / 2, 0, 0]); put(g, shape("star", () => starShape(0.52)), skin("#e0a21c", { metal: 0.9, rough: 0.3, glow: 0.1 }), [0, 0, 0.05], 0.55); },
  };
  return { shape, skin, paint, put, globe, craters, ball, tube, cone, box, heartShape, capsule: () => shape("capsule", () => new CapsuleGeometry(0.5, 1, 8, 24)), make(name: ThingName) { const g = new Group(); MAKE[name](g); return g; }, dispose() { shapes.forEach((g) => g.dispose()); skins.forEach((m) => m.dispose()); pictures.forEach((t) => t.dispose()); shapes.clear(); skins.clear(); } };
}
export type Workshop = ReturnType<typeof makeWorkshop>;

export interface Toy { lump: Lump; name: ThingName; group: Group; tall: number; /** Seconds since it came. */ age: number; /** Seconds until it is gone, or none. */ leaving?: number; /** Flying to a hand, for a game of catch. */ thrown?: { late: number } }
const MOST = 16;

/** Things with weight in the room. A pinch picks them up, a throw throws them, and an open palm bats them away. */
export function makeToys(stage: Stage, { pull = 4.2, catching = false } = {}) {
  const shop = makeWorkshop(stage), toys = new Map<number, Toy>(), world = makeWorld({ pull, floor: 0, left: -1, right: 1, back: -0.7, front: 0.75 }), at = new Vector3(), v = new Vector3(), q = new Quaternion(), rocks: Rock[] = []; let quiet = 0, wall = 0;
  const from = new Map<number, { turn: Quaternion; depth: number; apart?: number; tall?: number }>(), closest = new Map<number, number>();
  const toyAt = (g: Grip): Toy | null => { let best: Toy | null = null, far = Infinity; for (const t of toys.values()) { if (t.leaving !== undefined) continue; const s = stage.seen(at.set(...t.lump.at)), d = Math.max(0, Math.hypot(s.x - g.x, s.y - g.y) - t.lump.r * stage.metre(s.depth) * 1.1); if (d < far) { far = d; best = t; } } closest.set(g.id, far); return best; };
  const held = new Map<number, Toy>();
  const thing: Thing = {
    near(g) { return toyAt(g) ? closest.get(g.id)! : null; },
    take(g) { const t = toyAt(g); if (!t) return; held.set(g.id, t); t.lump.held = true; t.lump.ghost = false; const caught = Boolean(t.thrown); t.thrown = undefined; from.set(g.id, { turn: new Quaternion(...t.lump.turn), depth: stage.seen(at.set(...t.lump.at)).depth }); stage.chime("pop"); stage.buzz(8); stage.happen({ what: caught ? "caught" : "took", id: t.lump.id }); },
    move(g, dt) {
      const t = held.get(g.id), f = from.get(g.id); if (!t || !f) return; stage.place(g.x, g.y, clamp(f.depth / g.nearer, 1.15, 2.9), at); const k = 1 - Math.exp(-26 * dt), l = t.lump; f.apart = undefined;
      for (const [i, x] of [at.x, Math.max(l.r, at.y), at.z].entries()) l.at[i]! += (x - l.at[i]!) * k;
      // A finger on the glass can't turn, so what it drags turns with the way it goes.
      if (g.touch) l.turn = q.set(...l.turn).premultiply(new Quaternion().setFromAxisAngle(at.set(0, 1, 0), g.v.x * dt * 0.006)).toArray() as Lump["turn"]; else l.turn = q.copy(g.turn).multiply(f.turn).toArray() as Lump["turn"]; if (g.touch) g.v = { x: g.v.x * 0.8, y: g.v.y * 0.8 };
    },
    two(a, b, dt) { const t = held.get(a.id) ?? held.get(b.id), f = from.get(a.id) ?? from.get(b.id); if (!t || !f) return; const apart = Math.hypot(a.x - b.x, a.y - b.y); f.apart ??= apart; f.tall ??= t.tall; t.tall = clamp((f.tall * apart) / Math.max(20, f.apart), 0.08, 0.7); t.lump.r = t.tall * 0.42; stage.place((a.x + b.x) / 2, (a.y + b.y) / 2, f.depth, at); const k = 1 - Math.exp(-22 * dt); t.lump.at = t.lump.at.map((x, i) => x + (at.getComponent(i) - x) * k) as V3; },
    let(g, speed, lost) {
      const t = held.get(g.id); held.delete(g.id); from.delete(g.id); if (!t || [...held.values()].includes(t)) return; const l = t.lump, k = stage.metre(stage.seen(at.set(...l.at)).depth); l.held = false; l.still = 0; const vx = speed.x / k, vy = -speed.y / k, fast = Math.hypot(vx, vy);
      // Thrown up and quickly, it also flies a little away from you.
      l.v = lost || fast < 0.2 ? [0, 0, 0] : [clamp(vx, -4, 4), clamp(vy, -3, 4.5), clamp(-Math.max(0, vy) * 0.22, -0.7, 0)]; l.spin = [-vy * 1.6, vx * 1.6, -vx * 0.8]; if (fast > 1.1 && !lost) { stage.chime("spin"); stage.happen({ what: "threw", id: l.id }); }
    },
    zoom(by) { const t = [...toys.values()].at(-1); if (t) { t.tall = clamp(t.tall * Math.exp(-by * 0.001), 0.08, 0.7); t.lump.r = t.tall * 0.42; } },
  };
  const stop = [stage.offer(thing), stage.every((dt, now) => {
    // The edges of the screen are the walls, so nothing is ever lost beside it.
    if ((wall -= dt) < 0) { wall = 0.5; const { w, h } = stage.glass(), l = stage.place(0, h / 2, stage.depth(), v).x, r = stage.place(w, h / 2, stage.depth(), v).x; world.space.left = l; world.space.right = r; }
    rocks.length = 0; const me = stage.me; if (!me.away() && !catching) rocks.push({ id: "aethria", at: [me.at.x, me.at.y + me.size() * 0.36, me.at.z], r: me.size() * 0.33, v: [0, 0, 0] });
    if (!catching) for (const g of stage.grips()) if (g.hand && !held.has(g.id) && (g.sign === "open" || g.sign === "fist")) { stage.place(g.palm.x, g.palm.y, stage.depth(), v); const k = stage.metre(stage.depth()); rocks.push({ id: `hand${g.id}`, at: v.toArray(), r: (g.long / k) * 0.55, v: [clamp(g.v.x / k, -4, 4), clamp(-g.v.y / k, -4, 4), 0] }); }
    quiet -= dt; for (const b of world.tick(dt, rocks)) { const t = toys.get(b.a); if (!t || quiet > 0) continue; if (b.b === "aethria" && b.fast > 1.2) { me.act(b.fast > 2.4 ? "startled" : "wink"); quiet = 0.5; } if (b.fast > 0.8) { quiet = 0.09; stage.chime(b.b === "floor" ? "hop" : "pop"); stage.happen({ what: "bounced", id: b.a }); } }
    for (const t of toys.values()) {
      // On its way to a hand. Close to it, and just in time, it is caught. Too late, and it falls.
      if (t.thrown) { t.thrown.late -= dt; const s = stage.seen(at.set(...t.lump.at)), g = t.thrown.late < 0.42 ? stage.grips().find((x) => x.hand && Math.min(Math.hypot(x.palm.x - s.x, x.palm.y - s.y), Math.hypot(x.tip.x - s.x, x.tip.y - s.y)) < Math.max(66, x.long * 0.75)) : null; if (g) { t.thrown = undefined; t.lump.v = [0, 0.9, 0]; t.lump.ghost = false; t.leaving = 0.5; stage.chime("star"); stage.buzz(16); puff(t.lump.at, 16, 0.2); stage.happen({ what: "caught", id: t.lump.id }); } else if (t.thrown.late < -0.22) { t.thrown = undefined; t.lump.ghost = false; t.leaving = 1.4; stage.happen({ what: "missed", id: t.lump.id }); } }
      t.age += dt; const l = t.lump; if (THINGS[t.name].floats && !l.held && !l.ghost) { l.at[1] += Math.sin(now / 700 + l.id) * 0.0007; if (t.name === "balloon") l.v[1] += 0.42 * dt; }
      const born = clamp(t.age / 0.45, 0, 1), pop = 1 + 0.28 * Math.sin(born * Math.PI) * (1 - born); t.group.position.set(...l.at); t.group.quaternion.set(...l.turn); t.group.scale.setScalar(t.tall * born * born * (3 - 2 * born) * pop * (t.leaving === undefined ? 1 : Math.max(0.001, t.leaving / 0.25)));
      const fire = t.name === "rocket" && t.group.getObjectByName("fire"); if (fire) fire.scale.y = 0.2 + 0.07 * Math.sin(now / 40 + l.id);
      if (t.leaving !== undefined && (t.leaving -= dt) <= 0) remove(l.id);
    }
  })];
  const remove = (id: number) => { const t = toys.get(id); if (!t) return; stage.scene.remove(t.group); toys.delete(id); world.drop(id); for (const [g, x] of held) if (x === t) { held.delete(g); from.delete(g); } };
  const puff = (p: V3, n = 12, r = 0.12) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; stage.grain(p[0] + Math.cos(a) * r * 0.4, p[1] + Math.sin(a) * r * 0.4, p[2] + 0.05, Math.cos(a) * r * 5, Math.sin(a) * r * 5, 0.1, 0.05, 0.7 + Math.random() * 0.5, i); } };
  return {
    toys, world, held, puff, shop,
    /** One more. When there are too many, the oldest goes. */
    add(name: ThingName, p: V3, more: Partial<Lump> & { tall?: number } = {}): Toy {
      if (toys.size >= MOST) { const old = [...toys.values()].find((t) => !t.lump.held); if (old) remove(old.lump.id); } const about = THINGS[name], tall = more.tall ?? about.tall, group = shop.make(name);
      const lump = world.add({ bounce: about.bounce, mass: about.mass, floats: about.floats, spin: [0.2, 0.7, 0.1], ...more, at: p, r: tall * 0.42 }), t: Toy = { lump, name, group, tall, age: 0 }; toys.set(lump.id, t); group.scale.setScalar(0.001); stage.scene.add(group); if (!more.ghost) puff(p); return t;
    },
    /** From one place to another through the air, and through everything on its way. */
    throwTo(name: ThingName, a: V3, b: V3, seconds: number) { const t = this.add(name, [...a], { ghost: true, floats: false, v: lob(a, b, seconds, world.space.pull), spin: [2.4, 3.1, 1.2] }); t.thrown = { late: seconds }; return t; },
    leave(id: number) { const t = toys.get(id); if (t && t.leaving === undefined) t.leaving = 0.25; }, remove,
    clear() { for (const t of toys.values()) { puff(t.lump.at, 6, t.lump.r); t.leaving ??= 0.25; } },
    dispose() { stop.forEach((f) => f()); [...toys.keys()].forEach(remove); shop.dispose(); },
  };
}
export type Toys = ReturnType<typeof makeToys>;
