import { smooth, type V3 } from "./aethria-shape";

/** How Aethria's 3D body moves. A pose is where everything is at one moment. An act changes the resting pose, second by second. */
export type Look = "open" | "happy" | "heart" | "cross" | "wink" | "shut" | "wide";
export type Lips = "smile" | "open" | "o" | "small";
export interface Pose {
  /** Height above the floor. */ y: number; /** Above 0 it is pressed flat, below 0 it is stretched. */ squash: number;
  /** Forward, sideways, and round. */ pitch: number; roll: number; twist: number;
  left: V3; right: V3; /** Where the eyes point, -1 to 1. */ lookX: number; lookY: number; /** How much of `look` is its own idea and not the visitor. */ own: number;
  star: number; starTurn: number; stepL: number; stepR: number; eyes: Look; mouth: Lips;
}
const TAU = Math.PI * 2, { sin, cos, PI, abs, max } = Math;

/** Standing about: it breathes, its weight goes from foot to foot, and its hands drift. Never the same twice, as the waves don't line up. */
export const resting = (s: number): Pose => ({
  y: 0, squash: 0.012 * sin(s * 1.9), pitch: 0.012 * sin(s * 0.7), roll: 0.022 * sin(s * 0.83), twist: 0.05 * sin(s * 0.41),
  left: [-0.52 + 0.012 * sin(s * 1.1), 0.18 + 0.018 * sin(s * 1.9 + 0.6), 0.1 + 0.02 * sin(s * 0.9)], right: [0.52 + 0.012 * sin(s * 1.3), 0.18 + 0.018 * sin(s * 1.9), 0.1 + 0.02 * sin(s * 0.77)],
  lookX: 0, lookY: 0, own: 0, star: 0.012 * sin(s * 1.9 - 0.5), starTurn: 0.25 * sin(s * 0.6), stepL: 0, stepR: 0, eyes: "open", mouth: "smile",
});

/** A jump that starts at `at`: it bends, flies and lands. */
function jump(p: Pose, t: number, at: number, long: number, high: number) {
  const k = (t - at) / long; if (k < -0.25 || k > 1.35) return;
  if (k < 0) p.squash += 0.16 * sin(((k + 0.25) / 0.25) * PI * 0.5);
  else if (k <= 1) { p.y += high * 4 * k * (1 - k); p.squash -= 0.1 * cos(k * PI) ** 2; }
  else p.squash += 0.2 * sin(((k - 1) / 0.35) * PI);
}
type Act = { long: number; play: (t: number, p: Pose) => void };
export const ACTS = {
  wave: { long: 2.6, play: (t, p) => { p.right = [0.6 + 0.11 * sin(t * 11), 0.8 + 0.02 * cos(t * 11), 0.14]; p.roll += 0.05 * sin(t * 5.5) - 0.04; p.mouth = "open"; if (t > 1.1) p.eyes = "happy"; } },
  dance: { long: 5.6, play: (t, p) => {
    const b = t * TAU * 0.9, up = sin(b);
    p.roll += 0.17 * up; p.twist += 0.35 * sin(b / 2); p.y += 0.035 * abs(sin(b)); p.squash += 0.06 * cos(b * 2);
    p.left = [-0.56, 0.48 + 0.26 * up, 0.16]; p.right = [0.56, 0.48 - 0.26 * up, 0.16]; p.stepL = max(0, up) * 0.09; p.stepR = max(0, -up) * 0.09;
    p.starTurn += t * 2; p.eyes = "happy"; p.mouth = "open"; if (t > 3.4 && t < 4.5) p.twist += TAU * smooth(t, 3.4, 4.5);
  } },
  jump: { long: 1.9, play: (t, p) => { jump(p, t, 0.22, 0.5, 0.34); jump(p, t, 1.0, 0.45, 0.24); const up = p.y > 0.02 ? 1 : 0.4; p.left = [-0.55, 0.3 + 0.4 * up, 0.1]; p.right = [0.55, 0.3 + 0.4 * up, 0.1]; p.eyes = "happy"; p.mouth = "open"; } },
  spin: { long: 1.6, play: (t, p) => { p.twist += TAU * 2 * smooth(t, 0.15, 1.35); p.y += 0.1 * sin(PI * smooth(t, 0.15, 1.35)); p.left = [-0.64, 0.4, 0]; p.right = [0.64, 0.4, 0]; p.squash -= 0.05 * sin(PI * smooth(t, 0.1, 1.4)); p.mouth = "open"; } },
  sing: { long: 4.2, play: (t, p) => { p.roll += 0.12 * sin(t * 3.4); p.right = [0.3, 0.45, 0.42]; p.left = [-0.6, 0.42 + 0.1 * sin(t * 3.4), 0.2]; p.eyes = "happy"; p.mouth = sin(t * 9) > -0.2 ? "o" : "small"; p.pitch -= 0.06; } },
  hug: { long: 3, play: (t, p) => { const k = smooth(t, 0.1, 0.7) * (1 - smooth(t, 2.4, 2.9)); p.left = [-0.52 + 0.32 * k * smooth(t, 1, 1.5), 0.42, 0.2 + 0.36 * k]; p.right = [0.52 - 0.32 * k * smooth(t, 1, 1.5), 0.42, 0.2 + 0.36 * k]; p.pitch += 0.12 * k; p.roll += 0.06 * sin(t * 4); p.eyes = "heart"; p.mouth = "open"; } },
  wink: { long: 1.2, play: (t, p) => { p.eyes = "wink"; p.roll += 0.12 * sin(PI * smooth(t, 0, 1.2)); p.right = [0.5, 0.5, 0.24]; } },
  startled: { long: 1, play: (t, p) => { jump(p, t, 0.02, 0.36, 0.14); p.pitch -= 0.16 * (1 - smooth(t, 0.4, 1)); p.left = [-0.52, 0.66, 0.16]; p.right = [0.52, 0.66, 0.16]; p.eyes = "wide"; p.mouth = "o"; } },
  shy: { long: 2.6, play: (t, p) => { const k = smooth(t, 0, 0.4) * (1 - smooth(t, 2.1, 2.6)); p.pitch -= 0.14 * k; p.left = [-0.22, 0.44, 0.4]; p.right = [0.22, 0.44, 0.4]; p.own = k; p.lookX = 0.7; p.lookY = -0.6; p.mouth = "small"; } },
  star: { long: 1.5, play: (t, p) => { p.star += 0.45 * sin(PI * smooth(t, 0, 1.25)); p.starTurn += TAU * 2 * smooth(t, 0, 1.25); p.own = 1; p.lookY = 1; p.left = [-0.5, 0.62, 0.1]; p.right = [0.5, 0.62, 0.1]; p.eyes = "wide"; p.mouth = "o"; } },
  dizzy: { long: 2.6, play: (t, p) => { const k = 1 - smooth(t, 1.9, 2.6); p.roll += 0.2 * k * sin(t * 7); p.pitch += 0.1 * k * cos(t * 7); p.starTurn += t * 5; p.eyes = "cross"; p.mouth = "o"; } },
  curious: { long: 3, play: (t, p) => { const k = smooth(t, 0, 0.6) * (1 - smooth(t, 2.4, 3)); p.pitch += 0.17 * k; p.roll += 0.12 * k; p.left = [-0.3, 0.32, 0.36]; p.mouth = "small"; } },
  around: { long: 3.6, play: (t, p) => { const a = sin(smooth(t, 0.1, 3.5) * TAU); p.own = 1 - smooth(t, 3, 3.6); p.lookX = a; p.lookY = 0.3; p.twist += 0.5 * a; p.mouth = abs(a) > 0.6 ? "o" : "small"; } },
  stretch: { long: 2.4, play: (t, p) => { const k = sin(PI * smooth(t, 0, 2.4)); p.squash -= 0.13 * k; p.left = [-0.5, 0.2 + 0.72 * k, 0]; p.right = [0.5, 0.2 + 0.72 * k, 0]; if (k > 0.35) { p.eyes = "shut"; p.mouth = "o"; } } },
  sleep: { long: Infinity, play: (t, p) => { p.pitch += 0.1 * smooth(t, 0, 2); p.roll += 0.07 * smooth(t, 0, 2); p.squash += 0.03 * sin(t * 1.2) + 0.03; p.eyes = "shut"; p.mouth = "small"; } },
  /** In somebody's fingers: it hangs, and paddles. */
  held: { long: Infinity, play: (t, p) => { p.squash -= 0.07; p.left = [-0.5, 0.66 + 0.05 * sin(t * 13), 0.08]; p.right = [0.5, 0.66 + 0.05 * cos(t * 13), 0.08]; p.stepL = -0.03 + 0.03 * sin(t * 12); p.stepR = -0.03 - 0.03 * sin(t * 12); p.eyes = "wide"; p.mouth = "open"; } },
  land: { long: 0.8, play: (t, p) => { p.squash += 0.24 * Math.exp(-t * 5) * cos(t * 15); p.left = [-0.58, 0.34, 0.1]; p.right = [0.58, 0.34, 0.1]; p.mouth = "open"; } },
  /* ---- With hands, in the air and on fingers. ---- */
  /** On its way through the air, arms back and feet trailing. */
  fly: { long: Infinity, play: (t, p) => { p.pitch += 0.24 + 0.03 * sin(t * 6); p.roll += 0.05 * sin(t * 4.2); p.squash -= 0.05; p.left = [-0.6, 0.5 + 0.05 * sin(t * 9), -0.1]; p.right = [0.6, 0.5 + 0.05 * cos(t * 9), -0.1]; p.stepL = -0.02 + 0.02 * sin(t * 8); p.stepR = -0.02 - 0.02 * sin(t * 8); p.starTurn += t * 1.4; p.eyes = "happy"; p.mouth = "open"; } },
  /** Standing on a hand: arms out, and it sways to keep its balance. */
  ride: { long: Infinity, play: (t, p) => { const w = sin(t * 2.3) * 0.6 + sin(t * 3.7) * 0.4; p.roll += 0.035 * w; p.left = [-0.58, 0.38 + 0.07 * w, 0.12]; p.right = [0.58, 0.38 - 0.07 * w, 0.12]; p.mouth = "smile"; } },
  /** One foot before the other on a finger. `t` is how far it has walked. */
  walk: { long: Infinity, play: (t, p) => { const a = t * TAU * 1.5, up = sin(a); p.stepL = max(0, up) * 0.07; p.stepR = max(0, -up) * 0.07; p.y += 0.012 * abs(cos(a)); p.roll += 0.09 * sin(a + 0.6); p.left = [-0.64, 0.5 + 0.12 * up, 0.05]; p.right = [0.64, 0.5 - 0.12 * up, 0.05]; p.own = 0.75; p.lookY = -0.6; p.mouth = "o"; } },
  /** Down before a jump. The body says what comes next. */
  brace: { long: 0.42, play: (t, p) => { const k = smooth(t, 0, 0.3); p.squash += 0.24 * k; p.pitch += 0.12 * k; p.left = [-0.5, 0.2, -0.16 * k]; p.right = [0.5, 0.2, -0.16 * k]; p.eyes = "wide"; p.mouth = "small"; } },
  leap: { long: Infinity, play: (t, p) => { p.squash -= 0.14 * Math.exp(-t * 3); p.left = [-0.54, 0.86, 0.06]; p.right = [0.54, 0.86, 0.06]; p.stepL = -0.03; p.stepR = -0.03; p.eyes = "happy"; p.mouth = "open"; } },
  /** Quickly to one side, away from a finger. */
  dodge: { long: 0.95, play: (t, p) => { const k = sin(PI * smooth(t, 0, 0.9)); p.roll += 0.34 * k; p.squash += 0.08 * k; p.y += 0.07 * sin(PI * smooth(t, 0, 0.4)); p.left = [-0.44, 0.7, 0.14]; p.right = [0.6, 0.5, 0.14]; p.eyes = "wide"; p.mouth = "o"; } },
  /** Knuckles against knuckles. */
  bump: { long: 1.5, play: (t, p) => { const k = smooth(t, 0.1, 0.42) * (1 - smooth(t, 0.95, 1.4)); p.right = [0.52 - 0.26 * k, 0.3 + 0.16 * k, 0.12 + 0.52 * k]; p.pitch += 0.1 * k; p.squash += 0.1 * Math.exp(-(((t - 0.45) / 0.07) ** 2)); p.eyes = "happy"; p.mouth = "open"; } },
  excited: { long: 2.2, play: (t, p) => { const f = (t * 2.6) % 1; p.y += 0.11 * 4 * f * (1 - f) * (1 - smooth(t, 1.8, 2.2)); p.squash += 0.06 * cos(f * TAU); p.left = [-0.52, 0.74 + 0.06 * sin(t * 22), 0.12]; p.right = [0.52, 0.74 - 0.06 * sin(t * 22), 0.12]; p.starTurn += t * 4; p.eyes = "happy"; p.mouth = "open"; } },
  /** A right answer, a goal, something finished. */
  cheer: { long: 3.4, play: (t, p) => { jump(p, t, 0.2, 0.46, 0.3); jump(p, t, 0.95, 0.46, 0.34); p.twist += TAU * smooth(t, 0.95, 1.6); p.star += 0.3 * sin(PI * smooth(t, 0.2, 2.4)); p.starTurn += TAU * 2 * smooth(t, 0, 2.6); const w = 0.05 * sin(t * 17); p.left = [-0.5 + w, 0.84, 0.1]; p.right = [0.5 + w, 0.84, 0.1]; p.roll += 0.08 * sin(t * 8.5) * smooth(t, 1.7, 2); p.eyes = "happy"; p.mouth = "open"; } },
  /** It scratches its head, looks at one side and then the other. */
  confused: { long: 2.8, play: (t, p) => { const k = smooth(t, 0, 0.4) * (1 - smooth(t, 2.3, 2.8)); p.roll += 0.2 * k * (t < 1.5 ? 1 : 1 - 2 * smooth(t, 1.5, 1.8)); p.right = [0.3, 0.86 + 0.025 * sin(t * 14), 0.16]; p.own = 0.8 * k; p.lookX = t < 1.5 ? 0.6 : -0.6; p.lookY = 0.5; p.star -= 0.06 * k; p.mouth = "small"; } },
  /** Back, and then over its head. What it throws leaves at 0.5. */
  toss: { long: 1.15, play: (t, p) => { const back = smooth(t, 0, 0.36), go = smooth(t, 0.38, 0.56), k = 1 - smooth(t, 0.8, 1.15); p.pitch += (-0.2 * back + 0.44 * go) * k; p.right = [0.5, 0.5 + 0.36 * back - 0.3 * go, -0.2 * back + 0.62 * go]; p.squash += (0.09 * back - 0.13 * go) * k; p.eyes = go > 0.5 ? "happy" : "open"; p.mouth = go > 0.5 ? "open" : "small"; } },
  /** Out of the portal: up through the floor, over, and down on both feet. Then it looks round the room, and finds you. */
  arrive: { long: 5.2, play: (t, p) => {
    const up = 0.75, down = 1.75;
    if (t < up) { p.y = -1.35; return; }
    if (t < down) { const k = (t - up) / (down - up); p.y = -1.35 * (1 - k) + 2.15 * 4 * k * (1 - k) * 0.42; p.squash -= 0.12 * (1 - k); p.twist += TAU * (1 - smooth(k)); p.left = [-0.5, 0.8, 0]; p.right = [0.5, 0.8, 0]; p.eyes = "happy"; p.mouth = "open"; return; }
    const s = t - down; p.squash += 0.3 * Math.exp(-s * 5) * cos(s * 14);
    if (s < 0.5) { p.left = [-0.6, 0.3, 0.1]; p.right = [0.6, 0.3, 0.1]; }
    const a = sin(smooth(s, 0.5, 2.9) * TAU); p.own = 1 - smooth(s, 2.7, 3.1); p.lookX = a; p.lookY = 0.35; p.twist += 0.45 * a; p.eyes = s < 2.8 ? "wide" : "open"; p.mouth = s < 2.8 ? "o" : "smile";
  } },
} satisfies Record<string, Act>;
export type ActName = keyof typeof ACTS;

/** How it stands while somebody talks with it. `level` is how loud its own voice is, from 0 to 1. */
export type Manner = "rest" | "listen" | "think" | "talk";
export function manner(name: Manner, s: number, level: number, p: Pose) {
  if (name === "listen") { p.pitch += 0.09; p.roll += 0.09 + 0.015 * sin(s * 1.3); p.right = [0.37, 0.67 + 0.012 * sin(s * 2), 0.24]; p.left = [-0.42, 0.24, 0.28]; }
  else if (name === "think") { p.own = 0.85; p.lookX = 0.55 * sin(s * 0.9); p.lookY = 0.8; p.roll -= 0.06; p.left = [-0.1, 0.35 + 0.015 * sin(s * 5), 0.46]; p.right = [0.42, 0.22, 0.26]; p.starTurn += s * 1.6; p.mouth = "small"; }
  else if (name === "talk") { p.left = [-0.5, 0.36 + 0.13 * sin(s * 2.3), 0.26 + 0.06 * sin(s * 1.7)]; p.right = [0.5, 0.36 + 0.13 * sin(s * 1.9 + 2), 0.26 + 0.06 * cos(s * 1.4)]; p.roll += 0.04 * sin(s * 1.6); p.pitch += 0.03 * sin(s * 2.7); p.squash -= 0.03 * level; p.mouth = mouthFor(level); }
}
/** Loud is wide open. Between words it closes. */
export const mouthFor = (level: number): Lips => (level > 0.42 ? "open" : level > 0.12 ? "o" : "small");

/** One hop of a walk. `k` runs from 0 to the number of hops. */
export function hop(p: Pose, k: number) { const f = k % 1, odd = Math.floor(k) % 2 === 1, up = sin(f * PI); p.y += 0.09 * up; p.squash += 0.09 * cos(f * TAU) - 0.02; p.roll += (odd ? 0.09 : -0.09) * up; p.pitch += 0.08; p.left = [-0.54, 0.3 + (odd ? 0.16 : 0) * up, 0.12]; p.right = [0.54, 0.3 + (odd ? 0 : 0.16) * up, 0.12]; p.stepL = odd ? 0.06 * up : 0; p.stepR = odd ? 0 : 0.06 * up; }

/** What a visitor can ask for, and what it gets up to when left alone. */
export const ASKS: [act: ActName, name: string][] = [["wave", "Say hi"], ["dance", "Dance"], ["jump", "Jump"], ["hug", "Hug"], ["spin", "Spin"], ["sing", "Sing"]];
export const ALONE: ActName[] = ["around", "curious", "stretch", "wave", "star", "wink", "jump", "spin", "sing"];

/** Things it only says when it stands in somebody's room. The rest of its lines are in aethria-fun.ts. */
export const ROOM_SAYS = {
  hello: ["Oh! So this is your room.", "I made it! It's nicer here than in the browser.", "Hello! I came through the floor. Sorry about that."],
  back: ["There you are!", "You came back.", "I stayed right here."],
  near: ["Hi. You are very close.", "I can see myself in your camera."],
  far: ["Come closer! I don't bite.", "Hello, far away person!"],
  big: ["I can see everything from up here!", "Mind the ceiling."],
  small: ["I could live in your pencil box now.", "Everything got so big!"],
  walk: ["On my way.", "Good spot.", "I like this side too."],
  wave: ["Hi! It's really me.", "Hello, hello!"], dance: ["This is my deploy dance."], jump: ["Boing!", "Did the floor hold?"], hug: ["Bring it in.", "Aww. Okay, one more minute."], spin: ["Wheee!"], sing: ["La la la, console log."],
} as const;
