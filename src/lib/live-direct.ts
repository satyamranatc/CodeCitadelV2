import { screenPlan, type Taste } from "./live-fit";

/**
 * A class small enough to need no video company: the teacher's browser sends its screen and voices straight to each student's.
 * The picture is made once and the same copy goes to everybody. Letting the browser make one for each student was measured on a
 * MacBook Air: 12 students took all eight cores and arrived at 2 pictures a second. Made once, it takes about a tenth of one core.
 */
export const DIRECT_MOST = 40;
/** Tabs that carry video introduce themselves under names of their own, so the lab's connections never answer them. */
export const VIDEO_TAB = "v-";
export const isVideoTab = (person: string) => person.split(".").at(-1)!.startsWith(VIDEO_TAB);

/** What a teacher's home connection can be asked to send, shared between everybody watching. */
const UPLOAD = 18_000_000;
export const STEPS = 3;
/** How the screen is sent to `n` people. `step` goes up when the internet can't keep up. Fewer pictures a second come before smaller letters. */
export function directPlan(n: number, like: Pick<Taste, "light" | "moving">, step = 0) {
  const p = screenPlan(like), bitrate = Math.round(Math.min(p.bitrate, UPLOAD / Math.max(1, n)) * 0.6 ** step);
  if (bitrate >= 1_200_000) return { ...p, bitrate };
  const small = bitrate < 600_000;
  return { width: Math.min(p.width, small ? 1600 : 1920), height: Math.min(p.height, small ? 900 : 1080), fps: Math.min(p.fps, small ? 8 : 12), bitrate };
}
/** One slow student is that student's problem and is only sent less. When half the class falls behind, it is the teacher's own internet. */
export function pace(was: { step: number; bad: number; good: number }, behind: number, all: number) {
  const slow = all > 0 && behind * 2 >= all, bad = slow ? was.bad + 1 : 0, good = behind ? 0 : was.good + 1;
  if (bad >= 2 && was.step < STEPS) return { step: was.step + 1, bad: 0, good: 0 };
  if (good >= 15 && was.step > 0) return { step: was.step - 1, bad: 0, good: 0 };
  return { step: was.step, bad, good };
}

/** Where someone is on the way into the class. Also what the server writes down when it takes long, with no name beside it. */
export const JOIN_STEPS = ["pass", "stream", "teacher", "send", "answer", "route"] as const;
export type JoinStep = (typeof JOIN_STEPS)[number];
/** What a student reads while they wait. The first try is quick, so it says nothing about trouble. */
export function joinText(step: JoinStep, tries: number) {
  if (step === "teacher" || step === "stream") return "Waiting for your teacher’s screen.";
  if (step === "pass") return "The internet is slow. Still trying to open the live screen.";
  if (tries < 2) return "Connecting to your teacher.";
  if (step === "send") return "Your internet dropped for a moment. Trying again.";
  if (step === "answer") return "Your teacher’s browser hasn’t answered yet. Trying again.";
  return "This network isn’t letting you reach your teacher. Trying again. If it goes on, switch between Wi-Fi and mobile data.";
}
/** An answer comes in two or three seconds. Later tries wait longer, for a teacher whose computer or internet is slow. */
export const answerWait = (tries: number) => Math.min(20_000, 5000 + 3000 * tries);
export const retryWait = (tries: number) => Math.min(6000, 600 * 2 ** Math.min(5, tries));
/** The name a browser gives one try at connecting. It is in every offer. */
export const tryOf = (sdp: string) => /^a=ice-ufrag:(\S+)/m.exec(sdp)?.[1] ?? "";

/** A picture is cut into pieces a data channel takes. The first byte of each says where it belongs. */
const PIECE = 60_000, FIRST = 1, LAST = 2, KEY = 4, MOST = 8_000_000;
export function cut(frame: Uint8Array, key: boolean): Uint8Array<ArrayBuffer>[] {
  const out: Uint8Array<ArrayBuffer>[] = [];
  for (let at = 0; at === 0 || at < frame.length; at += PIECE) {
    const part = frame.subarray(at, at + PIECE), p = new Uint8Array(part.length + 1);
    p[0] = (at ? 0 : FIRST) | (at + PIECE >= frame.length ? LAST : 0) | (key ? KEY : 0); p.set(part, 1); out.push(p);
  }
  return out;
}
/** Puts the pieces together again. Gives a whole picture when the last one arrives. */
export function joiner() {
  let parts: Uint8Array[] = [], size = 0;
  return (raw: ArrayBuffer): { key: boolean; data: Uint8Array<ArrayBuffer> } | null => {
    const p = new Uint8Array(raw), flags = p[0] ?? 0;
    if (flags & FIRST) { parts = []; size = 0; } else if (!parts.length) return null;
    parts.push(p.subarray(1)); size += p.length - 1;
    if (size > MOST) { parts = []; return null; }
    if (!(flags & LAST)) return null;
    const data = new Uint8Array(size); let at = 0;
    for (const x of parts) { data.set(x, at); at += x.length; }
    parts = [];
    return { key: Boolean(flags & KEY), data };
  };
}

export interface Person { id: string; name: string; teacher: boolean; mic: boolean; speaking: boolean; /** Their turn among the raised hands, from 1. */ hand: number }
/** What people can throw into the class with one tap: a picture that floats up, or a few words with their name. */
export const CHEERS = { clap: "👏", heart: "❤️", laugh: "😂", party: "🎉", wow: "🤯", up: "👍" } as const;
export const SAYS = { question: ["🙋", "I have a question"], slow: ["🐢", "A little slower, please"], again: ["🔁", "Please say that again"], got: ["💡", "Got it!"] } as const;
export type Cheer = keyof typeof CHEERS | keyof typeof SAYS;
export const isCheer = (x: unknown): x is Cheer => typeof x === "string" && (Object.hasOwn(CHEERS, x) || Object.hasOwn(SAYS, x));
/** One person can't flood the class: anything faster than this is dropped. */
export const CHEER_GAP_MS = 250;
/** What a student's browser may say to the teacher's. `id` is only listened to from somebody who teaches the class. */
export type Up = { t: "hand" | "mic"; on: boolean } | { t: "key" } | { t: "cheer"; k: Cheer } | { t: "lower"; id: string } | { t: "mute"; id: string } | /** Said this student's name, for the `n`th time without an answer. */ { t: "call"; id: string; n: number } | /** "I'm here", from a student who was called. */ { t: "here" };
/** What the teacher's says back. `slow` means this one connection isn't keeping up. */
export type Down = { t: "all"; people: Person[]; /** The teacher records this class. */ film?: true } | { t: "cheer"; name: string; k: Cheer } | { t: "lower" } | { t: "mute" } | /** The teacher says your name. */ { t: "call"; n: number } | /** A student answered a call. Only for teachers. */ { t: "here"; id: string; name: string } | { t: "slow"; on: boolean } | { t: "moved" } | { t: "bye" } | { t: "end" };
export type Show = { codec: string; w: number; h: number } | { off: true };

const parse = (raw: unknown, most: number): Record<string, unknown> | null => {
  if (typeof raw !== "string" || raw.length > most) return null;
  try { const x = JSON.parse(raw) as unknown; return x && typeof x === "object" ? (x as Record<string, unknown>) : null; } catch { return null; }
};
const isId = (x: unknown): x is string => typeof x === "string" && x.length <= 40;
/** How often a name was called, or 0 for something else. */
export const callsOf = (x: unknown) => (Number.isSafeInteger(x) && (x as number) > 0 ? Math.min(99, x as number) : 0);
/** These never pass our server, so a changed browser could send anything. Whatever isn't ours is dropped. */
export function readUp(raw: unknown): Up | null {
  const m = parse(raw, 300);
  if (m?.t === "key" || m?.t === "here") return { t: m.t };
  if (m?.t === "call") return isId(m.id) && callsOf(m.n) ? { t: "call", id: m.id, n: callsOf(m.n) } : null;
  if (m?.t === "cheer") return isCheer(m.k) ? { t: "cheer", k: m.k } : null;
  if ((m?.t === "hand" || m?.t === "mic") && typeof m.on === "boolean") return { t: m.t, on: m.on };
  return (m?.t === "lower" || m?.t === "mute") && isId(m.id) ? { t: m.t, id: m.id } : null;
}
export function readDown(raw: unknown): Down | null {
  const m = parse(raw, 60_000);
  if (m?.t === "lower" || m?.t === "mute" || m?.t === "moved" || m?.t === "bye" || m?.t === "end") return { t: m.t };
  if (m?.t === "slow") return { t: "slow", on: m.on === true };
  if (m?.t === "call") return callsOf(m.n) ? { t: "call", n: callsOf(m.n) } : null;
  if (m?.t === "here") return isId(m.id) && typeof m.name === "string" ? { t: "here", id: m.id, name: m.name.slice(0, 80) } : null;
  if (m?.t === "cheer") return isCheer(m.k) && typeof m.name === "string" ? { t: "cheer", k: m.k, name: m.name.slice(0, 80) } : null;
  if (m?.t !== "all" || !Array.isArray(m.people) || m.people.length > 200) return null;
  const people = (m.people as (Partial<Record<keyof Person, unknown>> | null)[]).flatMap((p) => (p && isId(p.id) && typeof p.name === "string" ? [{ id: p.id, name: p.name.slice(0, 80), teacher: p.teacher === true, mic: p.mic === true, speaking: p.speaking === true, hand: Number.isSafeInteger(p.hand) ? (p.hand as number) : 0 }] : []));
  return { t: "all", people, ...(m.film === true && { film: true as const }) };
}
export function readShow(raw: unknown): Show | null {
  const m = parse(raw, 300), size = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) > 0 && (x as number) <= 8192;
  if (m?.off === true) return { off: true };
  return typeof m?.codec === "string" && size(m.w) && size(m.h) ? { codec: m.codec, w: m.w, h: m.h } : null;
}
