/**
 * What Aethria feels right now, worked out from what is happening to it. One thing wins, and eyes, body, light and dust all follow that one,
 * so it never smiles with its mouth and panics with its arms. Nothing here knows about three.js.
 */
import type { ActName, Manner, Pose } from "./aethria-acts";
import { wrap, type V3 } from "./aethria-shape";

export type Mood = "idle" | "happy" | "excited" | "curious" | "confused" | "surprised" | "thinking" | "listening" | "speaking" | "dancing" | "sleeping" | "flying" | "jumping" | "landing" | "grabbed" | "carried" | "celebrating";
/** How it gets about when it doesn't stand on the floor by itself. */
export type Riding = "fly" | "palm" | "finger" | "leap" | "hang" | "board";
export interface Facts { act: ActName | null; manner: Manner; riding: Riding | null; held: boolean; falling: boolean }

/** `rank`: the higher one wins. `act`: what it does for it, if anything. `beat` is the light inside, and `dust` how many grains a second hang around it. */
export const MOODS: Record<Mood, { rank: number; act?: ActName; beat: number; dust: number }> = {
  grabbed: { rank: 9, act: "held", beat: 0.3, dust: 10 }, landing: { rank: 8, act: "land", beat: 0.5, dust: 20 }, jumping: { rank: 8, act: "leap", beat: 0.5, dust: 40 }, flying: { rank: 7, act: "fly", beat: 0.45, dust: 60 },
  celebrating: { rank: 6, act: "cheer", beat: 0.9, dust: 60 }, surprised: { rank: 6, act: "startled", beat: 0.5, dust: 12 }, dancing: { rank: 5, act: "dance", beat: 0.6, dust: 30 }, excited: { rank: 5, act: "excited", beat: 0.7, dust: 30 },
  confused: { rank: 4, act: "confused", beat: 0.12, dust: 6 }, happy: { rank: 4, act: "star", beat: 0.4, dust: 16 }, curious: { rank: 4, act: "curious", beat: 0.2, dust: 8 },
  speaking: { rank: 3, beat: 0.12, dust: 6 }, thinking: { rank: 3, beat: 0.35, dust: 46 }, listening: { rank: 3, beat: 0.22, dust: 7 }, carried: { rank: 2, act: "ride", beat: 0.25, dust: 10 }, sleeping: { rank: 1, act: "sleep", beat: 0.03, dust: 2 }, idle: { rank: 0, beat: 0.06, dust: 7 },
};
/** Which mood each act belongs to. */
const OF: Partial<Record<ActName, Mood>> = { held: "grabbed", land: "landing", leap: "jumping", brace: "jumping", jump: "jumping", fly: "flying", cheer: "celebrating", startled: "surprised", dodge: "surprised", dance: "dancing", spin: "dancing", sing: "dancing", excited: "excited", confused: "confused", dizzy: "confused", star: "happy", wave: "happy", hug: "happy", wink: "happy", bump: "happy", curious: "curious", around: "curious", shy: "curious", ride: "carried", walk: "carried", sleep: "sleeping" };

export function moodOf(f: Facts): Mood {
  const all: Mood[] = ["idle"]; if (f.act && OF[f.act]) all.push(OF[f.act]!); if (f.held || f.riding === "hang") all.push("grabbed"); if (f.falling) all.push("surprised");
  if (f.riding === "fly") all.push("flying"); if (f.riding === "leap") all.push("jumping"); if (f.riding === "palm" || f.riding === "finger") all.push("carried");
  if (f.manner !== "rest") all.push(({ listen: "listening", think: "thinking", talk: "speaking" } as const)[f.manner]);
  return all.reduce((a, b) => (MOODS[b].rank > MOODS[a].rank ? b : a));
}

const LINES = ["y", "squash", "pitch", "roll", "star", "lookX", "lookY", "own", "stepL", "stepR"] as const, TURNS = ["twist", "starTurn"] as const;
/**
 * Never a jump from one movement into the next. When the movement changes, it goes on from where the body really is, and the difference melts away.
 * `key` names the movement. Give it every pose just before the body takes it.
 */
export function makeBlend(seconds = 0.26) {
  let key = "", was: Pose | null = null, left = 0; const off = { lines: {} as Record<string, number>, left: [0, 0, 0] as V3, right: [0, 0, 0] as V3 };
  return (p: Pose, now: string, dt: number, /** A cut, for when nobody sees the body anyway. */ cut = false): Pose => {
    if (cut) left = 0; else if (was && now !== key) {
      left = 1; for (const n of LINES) off.lines[n] = was[n] - p[n]; for (const n of TURNS) off.lines[n] = wrap(was[n] - p[n]);
      off.left = was.left.map((x, i) => x - p.left[i]!) as V3; off.right = was.right.map((x, i) => x - p.right[i]!) as V3;
    }
    key = now;
    if (left > 0) {
      left = Math.max(0, left - dt / seconds); const k = left * left * (3 - 2 * left);
      for (const n of [...LINES, ...TURNS]) p[n] += off.lines[n]! * k; p.left = p.left.map((x, i) => x + off.left[i]! * k) as V3; p.right = p.right.map((x, i) => x + off.right[i]! * k) as V3;
    }
    was = { ...p, left: [...p.left], right: [...p.right] }; return p;
  };
}
