import {
  BoxGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, Euler, Group, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Raycaster, RingGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
  type BufferGeometry, type CanvasTexture,
} from "three";
import { clamp, smooth, type V3 } from "@/lib/aethria-shape";
import type { Box } from "@/lib/classroom";
import type { Lab, Loose, Piece, Slot } from "@/lib/lab";
import { roomy } from "./aethria-body";
import type { Grip, Stage, Thing } from "./aethria-reach";
import { makeWorkshop } from "./aethria-toys";

/** What the page is told about the model. */
export interface LabState { /** The part that is named right now. */ part: string | null; /** How many pieces are in their places. */ placed: number; built: boolean; on: boolean; /** The last piece went to a wrong place. */ wrong: boolean; size: number; /** Goes up each time somebody picks a part. */ asked: number }
interface Real { p: Piece; mesh: Mesh; mat: MeshStandardMaterial; at: Vector3; turn: Quaternion; light: number; solid: number; drops?: { mesh: InstancedMesh; curve: CatmullRomCurve3 }; holder: Group }
interface Bit { l: Loose; group: Group; at: Vector3; slot: Slot | null; held: boolean; turn: Quaternion }

/**
 * Shows any lesson from lab.ts and lets hands work with it: hold it to turn and move it, two hands or fingers make it larger, a pointing finger names a part,
 * and loose pieces click into their places. It knows nothing about hearts or planets. All of that is in the data.
 */
export function makeLab(stage: Stage, lab: Lab, tag: HTMLElement | null, tell: (s: LabState) => void) {
  const shop = makeWorkshop(stage), own: { dispose(): void }[] = [], keep = <X extends { dispose(): void }>(x: X) => { own.push(x); return x; }, root = new Group(), turner = new Group(), reals: Real[] = [], bits: Bit[] = [], ghosts: { slot: Slot; mesh: Mesh; mat: MeshStandardMaterial; full: Bit | null }[] = []; root.add(turner); stage.scene.add(root); root.visible = false;
  const v = new Vector3(), w = new Vector3(), q = new Quaternion(), e = new Euler(), m4 = new Matrix4(), shapes = new Map<string, BufferGeometry>(), shape = (n: string, f: () => BufferGeometry) => { let g = shapes.get(n); if (!g) { g = keep(f()); shapes.set(n, g); } return g; };
  const pictures: Partial<Record<string, CanvasTexture>> = {};
  const picture = (p: Piece) => (pictures[`${p.picture}${p.color}`] ??= p.picture === "earth" ? shop.globe() : p.picture === "bands" ? shop.paint(64, 128, (c) => { c.fillStyle = p.color; c.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 9) { c.globalAlpha = 0.1 + ((y * 7) % 5) * 0.06; c.fillStyle = y % 2 ? "#ffffff" : "#5a3a20"; c.fillRect(0, y, 64, 4 + (y % 5)); } }) : shop.craters());
  const written = (text: string, back: string, wide: number, high: number) => shop.paint(Math.round((192 * wide) / high), 192, (c) => { const cw = c.canvas.width; c.fillStyle = back; c.fillRect(0, 0, cw, 192); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; let size = 104; do { size -= 4; c.font = `600 ${size}px ui-monospace, Menlo, monospace`; } while (c.measureText(text).width > cw * 0.9 && size > 30); c.fillText(text, cw / 2, 100); });

  function build(p: Piece, holder: Group): Real {
    const g = p.shape === "ball" ? shape("ball", () => new SphereGeometry(0.5, 36, 24)) : p.shape === "box" ? shape("box", () => new BoxGeometry(1, 1, 1)) : p.shape === "tube" ? shape("tube", () => new CylinderGeometry(0.5, 0.5, 1, 40)) : p.shape === "cone" ? shape("cone", () => new ConeGeometry(0.5, 1, 40)) : p.shape === "pyramid" ? shape("pyramid", () => new ConeGeometry(0.7, 1, 4).rotateY(Math.PI / 4))
      : p.shape === "ring" ? keep(new TorusGeometry(0.5, (p.thin ?? 0.04) / 2, 8, 96)) : p.shape === "disc" ? keep(new RingGeometry(0.31, 0.5, 64)) : p.shape === "lathe" ? keep(new LatheGeometry(p.round!.map(([x, y]) => new Vector2(x, y)), 28)) : keep(new TubeGeometry(new CatmullRomCurve3(p.path!.map((x) => new Vector3(...x)), false, "catmullrom", 0.4), Math.max(16, p.path!.length * 9), p.r ?? 0.04, 12));
    const mat = keep(roomy(new MeshStandardMaterial({ color: p.picture ? "#ffffff" : p.color, map: p.picture ? picture(p) : null, emissive: new Color(p.color), emissiveIntensity: p.glow ?? 0.08, roughness: 0.42, metalness: p.metal ?? 0, transparent: true, opacity: p.solid ?? 1, depthWrite: (p.solid ?? 1) > 0.7, side: p.shape === "disc" ? 2 : 0 }), stage.far)), mesh = new Mesh(g, mat);
    const s = p.size ?? 1; if (typeof s === "number") mesh.scale.setScalar(s); else mesh.scale.set(...s); mesh.position.set(...(p.at ?? [0, 0, 0])); mesh.rotation.set(...(p.turn ?? [0, 0, 0])); mesh.userData.scale = mesh.scale.clone(); if ((p.solid ?? 1) < 0.7) mesh.renderOrder = 6; holder.add(mesh);
    if (p.words) {
      // Atoms carry their letter on a small disc in front, blocks carry their line of code.
      if (p.shape === "box" && typeof s !== "number") { const face = new Mesh(shape("face", () => new BoxGeometry(1, 1, 0.02)), keep(roomy(new MeshStandardMaterial({ map: written(p.words, p.color, s[0], s[1]), roughness: 0.6 }), stage.far))); face.position.z = 0.51; face.scale.set(0.97, 0.9, 1); mesh.add(face); }
    }
    let drops: Real["drops"]; if (p.flow) { const curve = new CatmullRomCurve3(p.path!.map((x) => new Vector3(...x)), false, "catmullrom", 0.4), many = new InstancedMesh(shape("drop", () => new SphereGeometry(1, 10, 8)), keep(new MeshStandardMaterial({ color: p.flow.color, emissive: p.flow.color, emissiveIntensity: 0.9, depthTest: false, transparent: true })), p.flow.n); many.frustumCulled = false; many.renderOrder = 8; many.userData.r = (p.r ?? 0.04) * 0.52; holder.add(many); drops = { mesh: many, curve }; }
    const r: Real = { p, mesh, mat, at: mesh.position.clone(), turn: mesh.quaternion.clone(), light: p.glow ?? 0.08, solid: p.solid ?? 1, drops, holder }; reals.push(r); return r;
  }
  lab.pieces.forEach((p) => build(p, turner));
  for (const l of lab.build?.loose ?? []) { const group = new Group(); group.position.set(...l.home); turner.add(group); l.pieces.forEach((p) => build(p, group)); bits.push({ l, group, at: new Vector3(...l.home), slot: null, held: false, turn: new Quaternion() }); }
  for (const slot of lab.build?.slots ?? []) { const mat = keep(new MeshStandardMaterial({ color: "#8b7bff", emissive: "#8b7bff", emissiveIntensity: 0.6, transparent: true, opacity: 0.3, depthWrite: false })), mesh = new Mesh(lab.build!.inOrder ? shape("place", () => new BoxGeometry(1, 0.2, 0.02)) : shape("hoop", () => new TorusGeometry(1, 0.08, 10, 48)), mat); mesh.position.set(...slot.at); if (lab.build!.inOrder) { mesh.scale.set(1.1, 1.2, 1); mesh.position.x += 0.4; } else mesh.scale.setScalar(slot.r); turner.add(mesh); ghosts.push({ slot, mesh, mat, full: null }); }

  let asks = 0, box: Box | null = null, shown = 0, on = !lab.build, apart = 0, apartTo = 0, size = 1, spin = 0, time = 0, focus: string | null = null, hover: { id: string; since: number; told: boolean } | null = null, wrong = 0, told = "", rest = 0, going = false, look = 0; const pose = new Quaternion().setFromEuler(e.set(...lab.pose)), poseTo = pose.clone(), shift = { x: 0, y: 0 }, shiftTo = { x: 0, y: 0 };
  const state = (): LabState => ({ part: hover?.id ?? focus, placed: bits.filter((b) => b.slot).length, built: bits.length > 0 && bits.every((b) => b.slot), on, wrong: wrong > 0, size, asked: asks }), out = () => { const s = state(), key = JSON.stringify({ ...s, size: Math.round(size * 40) }); if (key !== told) { told = key; tell(s); } };
  /** How far the model reaches right now. Pieces that wait beside it, and parts that are pulled out of it, need more room than the model itself. */
  const reach = () => {
    let l = -1, r = 1, b = -1, t = 1; const add = (x: number, y: number, rx: number, ry: number) => { l = Math.min(l, x - rx); r = Math.max(r, x + rx); b = Math.min(b, y - ry); t = Math.max(t, y + ry); }, half = (s: Piece["size"]) => (Array.isArray(s) ? [s[0] / 2, s[1] / 2] : [(s ?? 0.3) / 2, (s ?? 0.3) / 2]) as [number, number];
    if (bits.length && !ready()) for (const { l: x } of bits) for (const p of x.pieces) add(x.home[0] + (p.at?.[0] ?? 0), x.home[1] + (p.at?.[1] ?? 0), ...half(p.size));
    if (apartTo) for (const p of lab.pieces) if (p.apart) { if (p.path) for (const q of p.path) add(q[0] + (p.at?.[0] ?? 0) + p.apart[0], q[1] + (p.at?.[1] ?? 0) + p.apart[1], p.r ?? 0.1, p.r ?? 0.1); else add((p.at?.[0] ?? 0) + p.apart[0], (p.at?.[1] ?? 0) + p.apart[1], ...half(p.size)); }
    return { x: (l + r) / 2, y: (b + t) / 2, w: r - l, h: t - b };
  };
  const view = { x: 0, y: 0, w: 2, h: 2 };
  const radius = () => (box ? Math.min(box.w / view.w, box.h / view.h) : 100) * 0.88 * size, middle = () => ({ x: (box ? box.x + box.w / 2 : 0) + shift.x - view.x * radius(), y: (box ? box.y + box.h / 2 : 0) + shift.y + view.y * radius() });
  const seen = (p: Vector3) => stage.seen(p), at = (b: Bit) => seen(b.group.getWorldPosition(w)), ray = new Raycaster(), spot = new Vector2();
  /** The part under a place on the screen. Loose pieces and small things win over the large one around them. */
  const partAt = (x: number, y: number): string | null => { const { w: sw, h } = stage.glass(); spot.set((x / sw) * 2 - 1, 1 - (y / h) * 2); ray.setFromCamera(spot, stage.camera); const hits = ray.intersectObjects(reals.filter((r) => r.p.part && r.holder.visible && r.mesh.visible).map((r) => r.mesh), false).map((k) => reals.find((r) => r.mesh === k.object)!); return (hits.find((r) => r.solid > 0.7) ?? hits[0])?.p.part ?? null; };
  const ready = () => bits.length > 0 && bits.every((b) => b.slot);
  function run(v2: boolean) { if (on === v2) return; on = v2; stage.chime(v2 ? "star" : "mend"); if (v2) { stage.me.act("cheer"); const p = root.position; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; stage.grain(p.x + Math.cos(a) * 0.1, p.y + Math.sin(a) * 0.1, p.z + 0.1, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.1, 0.05, 0.9, i); } } out(); }

  const f = new Map<number, { turn: Quaternion; x: number; y: number; apart?: number; size: number; bit?: Bit; z: number }>();
  const bitNear = (g: Grip): [Bit | null, number] => { let best: Bit | null = null, far = Infinity; for (const b of bits) { if (b.slot && (on || ready())) continue; const s = at(b), d = Math.max(0, Math.hypot(s.x - g.x, s.y - g.y) - b.l.r * radius()); if (d < far) { far = d; best = b; } } return [best, far]; };
  const things: Thing[] = [{
    rank: 0, near: (g) => { const [b, d] = bitNear(g); return b && !b.held ? d : null; },
    take(g) { const [b] = bitNear(g); if (!b) return; for (const x of ghosts) if (x.full === b) x.full = null; b.slot = null; b.held = true; f.set(g.id, { turn: b.group.quaternion.clone(), x: 0, y: 0, size: 1, bit: b, z: 0 }); hover = null; focus = b.l.pieces.find((p) => p.part)?.part ?? null; stage.chime("pop"); stage.buzz(8); out(); },
    move(g) { const b = f.get(g.id)?.bit; if (!b) return; stage.place(g.x, g.y, stage.depth() - 0.12, v); b.at.copy(turner.worldToLocal(v)); const s = free(b); if (s && close(b, s) < 0.32) b.at.lerp(w.set(...s.at), 0.6); },
    let(g, _, lost) {
      const b = f.get(g.id)?.bit; f.delete(g.id); if (!b) return; b.held = false; const s = lost ? null : nearestSlot(b), d = s ? close(b, s.slot) : 9;
      if (s && d < 0.42 && fits(b, s.slot)) { s.full = b; b.slot = s.slot; b.at.set(...s.slot.at); if (lab.build!.inOrder) b.at.x += wide(b) / 2 - 0.16; stage.chime("star"); stage.buzz(14); if (ready()) { if (!lab.build!.switch) run(true); else stage.me.act("excited"); } } else { b.at.set(...b.l.home); if (s && d < 0.42) { wrong = 2.6; stage.chime("stuck"); stage.me.act("confused"); } } out();
    },
    tap(g) { const part = partAt(g.x, g.y); if (part) name(part); },
  }, {
    rank: 2, near: (g) => { const c = middle(), d = Math.hypot(g.x - c.x, g.y - c.y) - radius() * 1.02; return box && d < 30 ? Math.max(4, d) : null; },
    take(g) { f.set(g.id, { turn: poseTo.clone(), x: g.x - shiftTo.x, y: g.y - shiftTo.y, size, z: 0 }); rest = 6; stage.chime("mend"); },
    // A finger on the glass turns it. A hand in the air carries it, and it turns the way the hand turns.
    move(g, dt) { const o = f.get(g.id); if (!o) return; rest = 6; if (g.touch) { poseTo.premultiply(q.setFromEuler(e.set(g.v.y * dt * 0.007, g.v.x * dt * 0.007, 0))); g.v = { x: g.v.x * 0.6, y: g.v.y * 0.6 }; return; } poseTo.copy(g.turn).multiply(o.turn); shiftTo.x = clamp(g.x - o.x, -(box?.w ?? 0) * 0.3, (box?.w ?? 0) * 0.3); shiftTo.y = clamp(g.y - o.y, -(box?.h ?? 0) * 0.3, (box?.h ?? 0) * 0.3); },
    two(a, b) { const o = f.get(a.id) ?? f.get(b.id); if (!o) return; rest = 6; const d = Math.hypot(a.x - b.x, a.y - b.y); o.apart ??= d; size = clamp((o.size * d) / Math.max(30, o.apart), 0.5, 2); out(); },
    let(g) { f.delete(g.id); f.forEach((o) => { o.apart = undefined; o.size = size; }); shiftTo.x = shiftTo.y = 0; }, zoom(by) { size = clamp(size * Math.exp(-by * 0.0014), 0.5, 2); out(); }, tap(g) { const part = partAt(g.x, g.y); if (part) name(part); },
  }];
  const close = (b: Bit, s: Slot) => { const a = seen(turner.localToWorld(v.copy(b.at))), t = seen(turner.localToWorld(v.set(...s.at))); return Math.hypot(a.x - t.x - (lab.build!.inOrder ? (wide(b) / 2 - 0.16) * radius() : 0), a.y - t.y) / radius(); }, wide = (b: Bit) => { const s = b.l.pieces[0]!.size; return Array.isArray(s) ? s[0] : 0; };
  const nearestSlot = (b: Bit) => ghosts.filter((x) => !x.full).sort((a, z) => close(b, a.slot) - close(b, z.slot))[0] ?? null, fits = (b: Bit, s: Slot) => b.l.kind === s.kind, free = (b: Bit) => { const n = nearestSlot(b); return n && fits(b, n.slot) ? n.slot : null; };
  function name(part: string) { focus = part; hover = null; if (part === lab.build?.switch && ready()) { run(!on); return; } stage.chime("wink"); asks++; out(); }

  const stop = [...things.map((t) => stage.offer(t)), stage.every((dt, now) => {
    if (!box) return; time += dt; shown = MathUtils.damp(shown, 1, 5, dt); root.visible = true; rest -= dt; if (wrong > 0 && (wrong -= dt) <= 0) out(); const need = reach(); for (const k of ["x", "y", "w", "h"] as const) view[k] = MathUtils.damp(view[k], need[k], 4, dt); for (const k of ["x", "y"] as const) shift[k] = MathUtils.damp(shift[k], shiftTo[k], 12, dt); const c = middle(); stage.place(c.x, c.y, stage.depth(), root.position); const k = (radius() / stage.metre(stage.depth())) * smooth(shown, 0, 1); root.scale.setScalar(Math.max(0.001, k)); root.quaternion.copy(stage.camera.quaternion);
    // While nobody holds it, it turns slowly, or sways a little when its front matters.
    if (rest < 0 && !f.size && !stage.gentle) { if (lab.turns && (!lab.build || on)) spin += lab.turns * dt; else spin = Math.sin(time * 0.5) * 0.12; }
    pose.slerp(poseTo, 1 - Math.exp(-14 * dt)); turner.quaternion.copy(pose).multiply(q.setFromAxisAngle(v.set(0, 1, 0), spin)); apart = MathUtils.damp(apart, apartTo, 5, dt); const beat = (time * 1.15) % 1;
    const named = hover?.id ?? focus, any = named !== null && reals.some((r) => r.p.part === named);
    for (const r of reals) {
      const { p, mesh, mat } = r, s = mesh.userData.scale as Vector3, me = p.part === named && any; mesh.position.copy(r.at); if (p.apart) mesh.position.addScaledVector(v.set(...p.apart), apart); if (p.orbit) { const a = p.orbit.from + (time * Math.PI * 2) / p.orbit.s; mesh.position.set(Math.cos(a) * p.orbit.r, 0, Math.sin(a) * p.orbit.r); } mesh.quaternion.copy(r.turn); if (p.spin) mesh.quaternion.multiply(q.setFromAxisAngle(v.set(0, 1, 0), time * p.spin));
      if (p.throws) { mesh.userData.on = MathUtils.damp((mesh.userData.on as number) ?? 0, on && ready() ? 1 : 0, 12, dt); mesh.quaternion.multiply(q.setFromEuler(e.set(...(p.throws.map((x) => x * (mesh.userData.on as number)) as V3)))); }
      const pulse = p.beat ? 1 + p.beat.by * Math.max(0, Math.sin((((beat - p.beat.late * 1.6 + 1) % 1) / 0.34) * Math.PI) * ((beat - p.beat.late * 1.6 + 1) % 1 < 0.34 ? 1 : 0)) : 1; mesh.scale.copy(s).multiplyScalar(pulse * (me ? 1.05 + 0.02 * Math.sin(time * 5) : 1));
      const there = p.when !== "on" || on, lit = p.lit && on && ready(); mat.emissiveIntensity = MathUtils.damp(mat.emissiveIntensity, r.light + (me ? 0.32 + 0.1 * Math.sin(time * 5) : 0) + (lit ? 1.6 : 0), 9, dt); mat.opacity = MathUtils.damp(mat.opacity, there ? r.solid * (any && !me && p.part ? 0.42 : 1) : 0, 8, dt); mesh.visible = mat.opacity > 0.02;
      if (r.drops) { const { mesh: d, curve } = r.drops; d.visible = there && apart < 0.4 && (!any || me || !p.part || p.when === "on"); d.position.copy(mesh.position); const n = d.count; for (let i = 0; i < n; i++) { const u = (i / n + time * p.flow!.speed * 0.5) % 1; curve.getPoint(u, v); m4.makeScale(1, 1, 1).scale(w.setScalar((d.userData.r as number) * Math.sin(Math.PI * clamp(u * 1.02, 0.04, 0.96)) ** 0.4)).setPosition(v); d.setMatrixAt(i, m4); } d.instanceMatrix.needsUpdate = true; }
    }
    for (const b of bits) { b.group.position.lerp(b.at, 1 - Math.exp(-(b.held ? 26 : 11) * dt)); if (!b.held && !b.slot && !stage.gentle) b.group.position.y += Math.sin(time * 1.6 + b.l.home[0] * 5) * 0.0016; }
    for (const g of ghosts) { const near = bits.some((b) => b.held && fits(b, g.slot) && close(b, g.slot) < 0.42); g.mat.opacity = MathUtils.damp(g.mat.opacity, g.full ? 0 : near ? 0.85 : 0.26 + 0.08 * Math.sin(time * 3), 9, dt); g.mesh.visible = g.mat.opacity > 0.02; }
    // A finger that points names what it points at. Three looks out of sixty are enough for that.
    if ((look = (look + 1) % 4) === 0) { const g = stage.grips().find((x) => x.hand && x.sign === "point"), part = g ? partAt(g.tip.x, g.tip.y) : null; if (!part) { if (hover) { hover = null; out(); } } else if (hover?.id !== part) { hover = { id: part, since: now, told: false }; out(); } else if (!hover.told && now - hover.since > 650) { hover.told = true; const id = part; name(id); hover = { id, since: now, told: true }; } }
    label(named, any); if (!going) { going = true; out(); }
  })];
  /** The name stands beside its part, drawn by the page so that it is always sharp. */
  const labelAt = (part: string): Vector3 | null => { const mine = reals.filter((r) => r.p.part === part && r.mesh.visible); if (!mine.length) return null; const first = mine[0]!; if (first.p.path) { const i = Math.floor(first.p.path.length / 2); return first.holder.localToWorld(v.set(...first.p.path[i]!).add(first.mesh.position)); } return first.mesh.getWorldPosition(v); };
  function label(part: string | null, any: boolean) { if (!tag) return; const p = part && any ? labelAt(part) : null; tag.style.opacity = p ? "1" : "0"; if (!p || !part) return; const s = seen(p), text = lab.parts[part]?.name ?? ""; if (tag.textContent !== text) tag.textContent = text; tag.style.transform = `translate(${s.x.toFixed(1)}px, ${(s.y - 16).toFixed(1)}px) translate(-50%, -100%)`; }
  return {
    /** Where on the screen it belongs, in pixels. */ box(b: Box) { box = b; }, /** What is being talked about. Everything else steps back. */
    focus(part: string | null, open = false) { focus = part && part !== "all" ? part : null; hover = null; apartTo = open ? 1 : 0; out(); }, open(v2: boolean) { apartTo = v2 ? 1 : 0; stage.chime("mend"); }, isOpen: () => apartTo > 0.5,
    again() { size = 1; focus = null; poseTo.setFromEuler(e.set(...lab.pose)); spin = 0; apartTo = 0; if (lab.build) { on = false; bits.forEach((b) => { b.slot = null; b.at.set(...b.l.home); }); ghosts.forEach((g) => { g.full = null; }); } stage.chime("mend"); out(); },
    /** For people who can't drag: the next piece goes to its place by itself. */
    help() { const b = bits.find((x) => !x.slot && !x.held), g = b && ghosts.find((x) => !x.full && fits(b, x.slot)); if (!b || !g) { if (ready() && lab.build?.switch) run(!on); return; } g.full = b; b.slot = g.slot; b.at.set(...g.slot.at); if (lab.build!.inOrder) b.at.x += wide(b) / 2 - 0.16; stage.chime("star"); if (ready() && !lab.build!.switch) run(true); out(); },
    /** Where a part is on the screen, for Aethria's arm. */ where(part: string): { x: number; y: number } | null { if (part === "all") return middle(); const p = labelAt(part); return p ? seen(p) : middle(); }, state,
    dispose() { stop.forEach((x) => x()); stage.scene.remove(root); if (tag) tag.style.opacity = "0"; reals.forEach((r) => r.drops?.mesh.dispose()); own.forEach((x) => x.dispose()); shop.dispose(); },
  };
}
export type LabModel = ReturnType<typeof makeLab>;
