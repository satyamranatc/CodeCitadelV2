import { Matrix4, Quaternion, Vector3, type PerspectiveCamera, type Scene, type WebGLRenderer } from "three";
import type { ActName } from "@/lib/aethria-acts";
import { clamp, smooth, type Part } from "@/lib/aethria-shape";
import type { Hand, HandEvent, Sign } from "@/lib/hands";
import type { Riding } from "@/lib/moods";
import { makeThrow } from "@/lib/physics";
import type { Dot } from "@/lib/sight";
import type { Far } from "./aethria-body";

export interface Spot { x: number; y: number }
/** A hand in the camera's picture, or a finger on the glass, as the things in the room feel it. Everything on the screen is in pixels, and moves smoothly between two looks. */
export interface Grip extends Spot {
  id: number; touch: boolean; /** Null for a finger on the glass. */ hand: Hand | null; sign: Sign | null;
  tip: Spot; palm: Spot; /** From the first knuckle to its fingertip. */ finger: [Spot, Spot]; /** How long the palm is. */ long: number; v: Spot;
  /** How far the hand turned since it took hold, and how much nearer it came: 1 is no nearer. */ turn: Quaternion; nearer: number;
}
/** Anything that can be held. One hand holds one thing, and the nearest thing wins. */
export interface Thing {
  /** How many pixels away it is from this grip, 0 on it, or null when it can't be taken from there. */ near(g: Grip): number | null;
  take(g: Grip): void; move(g: Grip, dt: number): void; /** `v` is how fast the hand went, in pixels a second. `lost` means that the camera lost it, so nothing should be thrown. */ let(g: Grip, v: Spot, lost: boolean): void;
  /** Held with both hands. */ two?(a: Grip, b: Grip, dt: number): void; /** Without a touch: the wheel, or two fingers on a touchpad. */ zoom?(by: number): void; /** A short touch. */ tap?(g: Grip): void;
  /** Aethria isn't in the way of what lies in front of it. */ rank?: number;
}
export type Happening = { what: "came" | "went"; } | { what: "landed" | "walked" | "leapt" | "fell" | "home" | "grabbed" | "freed" | "poked" | "dodged" | "bumped" | "waved"; hand?: number } | { what: "swipe"; way: "left" | "right" | "up" | "down" } | { what: "both"; on: boolean } | { what: "sign"; sign: Sign; on: boolean; hand: number } | { what: "took" | "threw" | "bounced" | "caught" | "missed"; id: number };

/** What Aethria's body lets the controller do with it. */
export interface Me {
  at: Vector3; home: Vector3; size(): number; /** Not here, or busy arriving. */ away(): boolean; act(name: ActName): void; say(what: "held" | "hello"): void; part(x: number, y: number): Part | null; poke(p: Part): void; burst(): void;
  /** Lets go of it in the air. */ toss(v: Vector3): void; /** A quick step to the left or right. */ step(way: number): void; look(p: Vector3 | null): void;
}
/** Where Aethria is carried right now. The body follows it, and never two of these at once. */
export interface Ride { to: Vector3; tall: number; how: Riding; tilt: number; /** Which way it faces, or null for the person. */ yaw: number | null; stiff: number; /** How far it has walked on a finger. */ steps: number }
/** The room, for everything that lives in it: toys, ink, portals, models and the board. Each brings its own part and takes it away again. */
export interface Stage {
  scene: Scene; camera: PerspectiveCamera; renderer: WebGLRenderer; far: Far; video: HTMLVideoElement; gentle: boolean; me: Me;
  /** How far away things usually are, in metres. */ depth(): number; glass(): { w: number; h: number }; mirrored(): boolean; /** From the camera's picture to the screen. */ onGlass(d: Dot): Spot; /** How high the whole picture is on the screen, with what is cut off. */ film(): number;
  /** From the screen into the room, at a depth, and back. */ place(x: number, y: number, depth: number, to: Vector3): Vector3; seen(p: Vector3): Spot & { depth: number }; /** Pixels of one metre at a depth. */ metre(depth: number): number;
  every(f: (dt: number, now: number) => void): () => void; offer(t: Thing): () => void; on(f: (e: Happening) => void): () => void; happen(e: Happening): void; grips(): Grip[];
  grain(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, long: number, colour?: number, pull?: number): void; chime(name: string): void; buzz(ms: number): void;
}

/** Everything about how it feels, in one place. Speeds are in heights of the screen a second. */
export const FEEL = { reach: 46, grab: 1.5, come: 420, leapAfter: 2600, shake: 3.1, shakeMs: 150, poke: 1.3, dodge: 1.5, walk: 0.3, brace: 0.32 };
interface Held extends Grip { to: { x: number; y: number; tip: Spot; palm: Spot; finger: [Spot, Spot]; long: number }; at: number; fresh: boolean; basis: Quaternion; basis0: Quaternion | null; long0: number; taken: Thing | null; path: ReturnType<typeof makeThrow>; x0: number; y0: number; since: number; openAt: number; shaking: number }

/** One controller for all hands. It decides who gets a hand, and nothing else in the room listens to hands by itself. */
export function makeReach(stage: Omit<Stage, "offer" | "on" | "happen" | "grips">, rings: HTMLElement | null) {
  const { me } = stage, grips = new Map<number, Held>(), things = new Set<Thing>(), hearers = new Set<(e: Happening) => void>(), happen = (e: Happening) => hearers.forEach((f) => f(e));
  const m = new Matrix4(), side = new Vector3(), up = new Vector3(), face = new Vector3(), v = new Vector3(), w = new Vector3(), q = new Quaternion();
  const rules = { calls: true, plays: true, sparks: true };

  /* ---- Where Aethria is while a hand has it. ---- */
  let seat: { id: number; on: "palm" | "finger"; t: number; steps: number; way: 1 | -1; ended: boolean } | null = null, trip: { to: number | "home"; from: Vector3; t: number; brace: number; long: number; high: number; size: number; leap: boolean } | null = null, hang: Held | null = null, poked = 0, dodged = 0, met = 0;
  const ride: Ride = { to: new Vector3(), tall: 0.4, how: "palm", tilt: 0, yaw: null, stiff: 18, steps: 0 };
  const tallOn = (g: Grip, k = 2.3) => clamp((g.long / stage.metre(stage.depth())) * k, 0.15, 0.6);
  /** The place on a hand where its feet belong. */
  const spotOn = (g: Grip, on: "palm" | "finger", steps: number, to: Vector3) => {
    if (on === "palm") return stage.place(g.palm.x, g.palm.y, stage.depth(), to); const [a, b] = g.finger, flat = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) * 0.8, u = flat ? 0.1 + 0.86 * (steps % 2 < 1 ? steps % 2 : 2 - (steps % 2)) : 1;
    return stage.place(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - g.long * (flat ? 0.12 : 0.05), stage.depth(), to);
  };
  const go = (to: number | "home", leap: boolean) => { const g = typeof to === "number" ? grips.get(to) : null; if (g) spotOn(g, "palm", 0, v); else v.copy(me.home); const far = v.distanceTo(me.at); trip = { to, from: me.at.clone(), t: 0, brace: stage.gentle ? 0.05 : FEEL.brace, long: clamp(far * 0.85, 0.42, 1.05), high: leap ? 0.16 + far * 0.28 : 0.1, size: me.size(), leap }; seat = null; me.act("brace"); };
  const leaveSeat = () => { seat = null; if (!trip) go("home", false); };
  const fallOff = (vx = 0, vy = 0) => { const k = stage.metre(stage.depth()); seat = null; trip = null; me.toss(v.set((vx / k) * 0.6, Math.max(0, (-vy / k) * 0.5), 0)); happen({ what: "fell" }); };
  /** What the hands mean for Aethria itself, once a frame. The ride it is on, or null when it stands on its own feet. */
  /** A phone shows only the middle of the camera's picture, so a hand may be outside of what is seen. Aethria stays on the glass, and gets smaller when there is no room above the palm. */
  function onGlass(r: Ride): Ride {
    const s = stage.seen(r.to), g = stage.glass(), m = stage.metre(s.depth); if (r.tall > 0) r.tall = Math.min(r.tall, Math.max(0.2, (s.y - 64) / m / 1.2)); const tall = (r.tall > 0 ? r.tall : me.size()) * m, side = Math.min(g.w / 2, tall * 0.42);
    const x = clamp(s.x, side, g.w - side), y = clamp(s.y, Math.min(g.h, 64 + tall * 1.2), g.h + tall * 0.6); if (x !== s.x || y !== s.y) stage.place(x, y, s.depth, r.to); return r;
  }
  function carry(dt: number, now: number): Ride | null {
    if (me.away()) { seat = null; trip = null; hang = null; return null; } const { h } = stage.glass();
    if (hang) { stage.place(hang.x, hang.y, stage.depth(), ride.to); ride.to.y -= me.size() * 0.74; ride.tall = 0; ride.how = "hang"; ride.tilt = 0; ride.yaw = null; ride.stiff = 26; return onGlass(ride); }
    if (trip) {
      const g = typeof trip.to === "number" ? grips.get(trip.to) : null; if (typeof trip.to === "number" && !g) { trip.to = "home"; trip.from.copy(me.at); trip.brace = 0; trip.t = 0; }
      trip.t += dt; const k = clamp((trip.t - trip.brace) / trip.long, 0, 1); if (g) spotOn(g, "palm", 0, w); else w.copy(me.home); if (trip.t < trip.brace) { ride.to.copy(trip.from); ride.how = trip.leap ? "palm" : "board"; ride.tall = 0; ride.stiff = 30; return ride; }
      const e = trip.leap ? k : smooth(k); ride.to.lerpVectors(trip.from, w, e); ride.to.y += trip.high * 4 * k * (1 - k); ride.tall = g ? tallOn(g) : trip.to === "home" ? -1 : 0; ride.how = trip.leap ? "leap" : "fly"; ride.tilt = 0; ride.stiff = 42; ride.yaw = trip.leap ? null : Math.atan2(w.x - trip.from.x, 0.9);
      if (k < 1) return g ? onGlass(ride) : ride; const leapt = trip.leap; trip = null; me.act("land"); stage.chime("hop"); stage.buzz(12);
      if (!g) { happen({ what: "home" }); return null; } seat = { id: g.id, on: "palm", t: 0, steps: 0, way: 1, ended: false }; happen({ what: leapt ? "leapt" : "landed", hand: g.id });
    }
    if (!seat) return null; const g = grips.get(seat.id); if (!g || !g.hand) { fallOff(); return null; } seat.t += dt;
    // Too fast, and it can't hold on.
    g.shaking = Math.hypot(g.v.x, g.v.y) / h > FEEL.shake ? g.shaking + dt * 1000 : 0; if (g.shaking > FEEL.shakeMs) { fallOff(g.v.x, g.v.y); return null; }
    const others = [...grips.values()].filter((o) => o !== g && o.hand && o.sign === "open" && !o.taken), other = others[0];
    if (g.sign === "fist") { if (other) go(other.id, true); else leaveSeat(); return ride; }
    if (other && now - other.openAt > (seat.t > 1 && other.openAt > g.openAt ? 320 : FEEL.leapAfter)) { other.openAt = now; g.openAt = now - 1; go(other.id, true); return ride; }
    const finger = g.sign === "point"; if (finger !== (seat.on === "finger") && (finger || g.sign === "open")) { seat.on = finger ? "finger" : "palm"; seat.t = 0; seat.steps = 0; seat.ended = false; }
    const flat = Math.abs(g.finger[1].x - g.finger[0].x) > Math.abs(g.finger[1].y - g.finger[0].y) * 0.8, lean = Math.atan2(g.hand.up[0] * (stage.mirrored() ? -1 : 1), Math.abs(g.hand.up[1]) + 0.4);
    if (seat.on === "finger" && flat) { const before = Math.floor(seat.steps); seat.steps += dt * FEEL.walk; if (Math.floor(seat.steps) > before && !seat.ended) { seat.ended = true; happen({ what: "walked", hand: g.id }); } }
    spotOn(g, seat.on, seat.steps, ride.to); ride.how = seat.on; ride.steps = seat.steps * 3.2; ride.tall = tallOn(g, seat.on === "finger" ? 1.35 : 2.3); ride.stiff = 22; ride.tilt = seat.on === "palm" ? clamp(-lean * 0.35, -0.3, 0.3) : 0;
    ride.yaw = seat.on === "finger" && flat ? (g.finger[1].x > g.finger[0].x ? 1 : -1) * (seat.steps % 2 < 1 ? 1 : -1) * 1.1 : null; return onGlass(ride);
  }
  /** Aethria is a thing like any other: a pinch picks it up. */
  const itself: Thing = {
    rank: 1, near: (g) => (g.touch || me.away() || !me.part(g.x, g.y) ? null : 8),
    take(g) { seat = null; trip = null; hang = g as Held; me.act("held"); me.say("held"); stage.chime("held"); stage.buzz(10); happen({ what: "grabbed", hand: g.id }); }, move() { /* `carry` follows the hand. */ },
    let(g, speed, lost) {
      hang = null; const under = [...grips.values()].find((o) => o.id !== g.id && o.hand && o.sign === "open" && Math.hypot(o.palm.x - g.x, o.palm.y - g.y) < o.long * 2); if (under) { go(under.id, false); return; }
      const k = stage.metre(stage.depth()); me.toss(lost ? v.set(0, 0, 0) : v.set(speed.x / k, -speed.y / k, 0)); happen({ what: "freed", hand: g.id });
    },
  };
  things.add(itself);

  /* ---- Taking hold and letting go. ---- */
  function nearest(g: Grip): Thing | null { let best: Thing | null = null, far = Infinity; const within = g.touch ? 14 : Math.max(FEEL.reach, g.long * 0.5); for (const t of things) { const d = t.near(g); if (d === null || d > within) continue; const score = d + (t.rank ?? 0) * 10; if (score < far) { far = score; best = t; } } return best; }
  function take(g: Held, t: Thing) { g.taken = t; g.basis0 = g.basis.clone(); g.long0 = g.long; g.turn.identity(); g.nearer = 1; g.path.clear(); t.take(g); }
  function release(g: Held, lost: boolean, now: number) { const t = g.taken; if (!t) return; g.taken = null; const s = g.path.speed(now, 1e5); t.let(g, lost ? { x: 0, y: 0 } : { x: s[0] * 1000, y: s[1] * 1000 }, lost); }
  const blank = (id: number, touch: boolean, x: number, y: number): Held => ({ id, touch, hand: null, sign: null, x, y, tip: { x, y }, palm: { x, y }, finger: [{ x, y }, { x, y }], long: 90, v: { x: 0, y: 0 }, turn: new Quaternion(), nearer: 1, to: { x, y, tip: { x, y }, palm: { x, y }, finger: [{ x, y }, { x, y }], long: 90 }, at: performance.now(), fresh: true, basis: new Quaternion(), basis0: null, long0: 90, taken: null, path: makeThrow(120), x0: x, y0: y, since: performance.now(), openAt: 0, shaking: 0 });

  /** What the camera just saw. */
  function hands(list: Hand[], events: HandEvent[], now: number) {
    const flip = stage.mirrored() ? -1 : 1, there = new Set(list.map((x) => x.id));
    for (const x of list) {
      const g = grips.get(x.id) ?? blank(x.id, false, 0, 0), d = x.dots, wrist = stage.onGlass(d[0]!), up9 = stage.onGlass(d[9]!); grips.set(x.id, g); g.hand = x; g.sign = x.sign; const grip = stage.onGlass(x.grip);
      // A palm that is tipped towards the camera looks short, so its real length counts when that is longer.
      g.to = { x: grip.x, y: grip.y, tip: stage.onGlass(d[8]!), palm: stage.onGlass(x.palm), finger: [stage.onGlass(d[5]!), stage.onGlass(d[8]!)], long: Math.max(Math.hypot(up9.x - wrist.x, up9.y - wrist.y), x.long * stage.film() * 0.7) }; const k = stage.film(); g.v = { x: x.v.x * k * flip, y: x.v.y * k };
      up.set(x.up[0] * flip, x.up[1], x.up[2]); face.set(x.face[0] * flip, x.face[1], x.face[2]); side.crossVectors(up, face).normalize(); face.crossVectors(side, up); g.basis.setFromRotationMatrix(m.makeBasis(side, up, face)); g.at = now;
    }
    for (const [id, g] of grips) if (!g.touch && !there.has(id)) { release(g, true, now); grips.delete(id); if (seat?.id === id) fallOff(); }
    for (const e of events) {
      if (e.kind === "both") { happen({ what: "both", on: e.on }); continue; } if (e.kind === "came" || e.kind === "went") { happen({ what: e.kind }); continue; }
      const g = grips.get(e.hand); if (!g) continue; if (e.kind === "swipe") { if (seat?.id !== e.hand) happen({ what: "swipe", way: flip < 0 && (e.way === "left" || e.way === "right") ? (e.way === "left" ? "right" : "left") : e.way }); continue; }
      if (e.kind === "wave") { happen({ what: "waved", hand: e.hand }); if (rules.plays && !seat && !me.away() && now - met > 4000) { met = now; me.act("wave"); me.say("hello"); } continue; }
      if (e.on && e.sign === "open") g.openAt = now; if (e.sign === "pinch") { if (e.on) { settle(g); const t = nearest(g); if (t) take(g, t); } else release(g, Boolean(e.lost), now); }
      if (e.on && e.sign === "fist" && rules.plays && !seat && !trip && !me.away() && now - met > 2500) { met = now; me.act("bump"); me.burst(); stage.chime("pop"); happen({ what: "bumped", hand: e.hand }); }
      happen({ what: "sign", sign: e.sign, on: e.on, hand: e.hand });
    }
  }
  /** To where the hand really is, without the glide. A pinch has to land exactly. */
  const settle = (g: Held) => { g.x = g.to.x; g.y = g.to.y; };

  /** Fingers near Aethria: a slow one pokes it, a fast one makes it jump aside, and it watches whatever moves. */
  function play(now: number) {
    if (me.away()) { me.look(null); return; } const { h } = stage.glass(); let watch: Grip | null = null, most = 0.22;
    for (const g of grips.values()) {
      if (!g.hand) continue; const fast = Math.hypot(g.v.x, g.v.y) / h, score = fast + (g.taken ? 2 : 0) + (g.sign === "point" ? 0.4 : 0); if (score > most && g !== hang && seat?.id !== g.id) { most = score; watch = g; }
      if (!rules.plays || seat || trip || hang || g.taken || g.sign !== "point") continue; const part = me.part(g.tip.x, g.tip.y), c = stage.seen(v.copy(me.at).setY(me.at.y + me.size() * 0.5)), dx = c.x - g.tip.x, dy = c.y - g.tip.y, far = Math.hypot(dx, dy), closing = far > 1 ? (g.v.x * dx + g.v.y * dy) / far / h : 0;
      if (closing > FEEL.dodge && far < stage.metre(stage.depth()) * me.size() * 0.95 && now - dodged > 2400) { dodged = now; poked = now; me.act("dodge"); me.step(Math.sign(dx) || 1); stage.chime("peek"); happen({ what: "dodged", hand: g.id }); }
      else if (part && fast < FEEL.poke && now - poked > 1100) { poked = now; me.poke(part); happen({ what: "poked", hand: g.id }); }
    }
    if (watch) me.look(stage.place(watch.sign === "point" ? watch.tip.x : watch.palm.x, watch.sign === "point" ? watch.tip.y : watch.palm.y, stage.depth(), v)); else me.look(null);
  }

  /** Two rings that show what the hand would do: they close with the fingers, and fill when something is held. */
  const marks = rings ? ([...rings.children] as HTMLElement[]) : [];
  function ring() {
    const list = [...grips.values()].filter((g) => g.hand && g.sign !== "open" && g.sign !== "fist"); marks.forEach((el, i) => {
      const g = list[i], gap = g?.hand?.gap ?? 9, show = g && (g.taken || gap < 0.95); el.style.opacity = show ? "1" : "0"; if (!g || !show) return; const close = clamp((0.95 - gap) / 0.65, 0, 1), how = g.taken ? "held" : g.hand!.lost > 60 ? "lost" : nearest(g) ? "near" : "idle"; if (el.dataset.how !== how) el.dataset.how = how;
      el.style.transform = `translate(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px) translate(-50%, -50%) scale(${(g.taken ? 0.62 : 1.5 - close * 0.8).toFixed(3)})`;
    });
  }

  /** Once a frame. The camera sees 15 to 30 times a second, and in between hands go on the way they were going. */
  function frame(dt: number, now: number) {
    const k = 1 - Math.exp(-34 * dt);
    for (const g of grips.values()) {
      if (g.hand) {
        const on = clamp((now - g.at) / 1000, 0, 0.05), ax = g.v.x * on, ay = g.v.y * on, go2 = (p: Spot, to: Spot) => { if (g.fresh) { p.x = to.x; p.y = to.y; } else { p.x += (to.x + ax - p.x) * k; p.y += (to.y + ay - p.y) * k; } };
        const was = { x: g.tip.x, y: g.tip.y }; go2(g, g.to); go2(g.tip, g.to.tip); go2(g.palm, g.to.palm); go2(g.finger[0], g.to.finger[0]); go2(g.finger[1], g.to.finger[1]); g.long += (g.to.long - g.long) * (g.fresh ? 1 : k * 0.4);
        if (rules.sparks && !g.fresh && !g.taken && g.sign === "point" && Math.hypot(g.tip.x - was.x, g.tip.y - was.y) > 2.5 && Math.random() < 0.7) { stage.place(g.tip.x, g.tip.y, stage.depth() - 0.4, v); stage.grain(v.x, v.y, v.z, (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12 - 0.03, 0, 0.028 + Math.random() * 0.03, 0.5 + Math.random() * 0.6); }
        if (g.basis0) { q.copy(g.basis).multiply(m2.copy(g.basis0).invert()); g.turn.slerp(q, 1 - Math.exp(-16 * dt)); g.nearer += (clamp(g.long / g.long0, 0.55, 1.8) - g.nearer) * (1 - Math.exp(-10 * dt)); } g.fresh = false;
        // An open palm that stays calls it over.
        if (rules.calls && g.sign === "open" && !seat && !trip && !hang && !me.away() && g.openAt && now - g.openAt > FEEL.come && ![...grips.values()].some((o) => o.taken)) { go(g.id, false); }
      }
      if (g.taken) g.path.add([g.x, g.y, 0], now);
    }
    const held = new Map<Thing, Held[]>(); for (const g of grips.values()) if (g.taken) held.set(g.taken, [...(held.get(g.taken) ?? []), g]);
    for (const [t, l] of held) if (l.length > 1 && t.two) t.two(l[0]!, l[1]!, dt); else l.forEach((g) => t.move(g, dt)); play(now); ring();
  }
  const m2 = new Quaternion();

  return {
    /** Whether an open palm calls Aethria, and whether it plays with fingers. Games that need the hands for themselves switch these off. */
    rule(r: Partial<typeof rules>) { Object.assign(rules, r); }, hands, frame, carry, happen, grips: () => [...grips.values()] as Grip[], offer(t: Thing) { things.add(t); return () => { for (const g of grips.values()) if (g.taken === t) g.taken = null; things.delete(t); }; }, on(f: (e: Happening) => void) { hearers.add(f); return () => { hearers.delete(f); }; },
    /** A finger or the mouse came down. True when it took something, and then the rest of its way belongs to that. */
    down(id: number, x: number, y: number) { const g = blank(-id - 1, true, x, y), t = nearest(g); if (!t) return false; grips.set(g.id, g); take(g, t); return true; },
    move(id: number, x: number, y: number) { const g = grips.get(-id - 1); if (!g) return false; const now = performance.now(), dt = Math.max(1, now - g.at) / 1000; g.v = { x: (x - g.x) / dt, y: (y - g.y) / dt }; g.at = now; g.x = g.tip.x = g.palm.x = x; g.y = g.tip.y = g.palm.y = y; return true; },
    up(id: number) { const g = grips.get(-id - 1); if (!g) return false; const now = performance.now(); if (now - g.since < 320 && Math.hypot(g.x - g.x0, g.y - g.y0) < 9) g.taken?.tap?.(g); g.path.add([g.x, g.y, 0], now); release(g, false, now); grips.delete(g.id); return true; },
    wheel(x: number, y: number, by: number) { const t = nearest(blank(-999, true, x, y)); if (!t?.zoom) return false; t.zoom(by); return true; },
    /** Whether this hand holds something. */ busy: (id: number) => Boolean(grips.get(id)?.taken),
    /** Aethria comes onto a hand that is open right now. False when there is none. */
    come() { const g = [...grips.values()].find((x) => x.hand && x.sign === "open"); if (!g || seat || trip || me.away()) return Boolean(seat); go(g.id, false); return true; },
    home() { if (seat || hang) { hang = null; leaveSeat(); } }, /** What Aethria is on. */ where: () => (hang ? "hang" : trip ? "air" : seat?.on ?? "floor"),
    clear() { const now = performance.now(); for (const g of grips.values()) release(g, true, now); grips.clear(); seat = null; trip = null; hang = null; me.look(null); ring(); },
  };
}
export type Reach = ReturnType<typeof makeReach>;
