import { existsSync } from "node:fs";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { voiceOf } from "@/lib/check-in";
import { TOLD, type Words } from "@/lib/landing-words";
import { reading } from "@/lib/story-path";
import { cuts } from "../scripts/record";

/** A browser's player, as far as she needs it. `no` is the reason it gives for not playing. */
class Player {
  static last: Player; static no = ""; static said: string[] = [];
  src = ""; volume = 1; paused = true; onended: (() => void) | null = null;
  constructor() { Player.last = this; }
  play() { if (Player.no) return Promise.reject(Object.assign(new Error(), { name: Player.no })); this.paused = false; if (!this.src.startsWith("data:")) Player.said.push(this.src); return Promise.resolve(); }
  pause() { this.paused = true; }
  removeAttribute() { this.src = ""; }
  end() { this.paused = true; this.onended?.(); }
}
const WORDS: Words[] = [["One.", "First of all."], ["Two.", "Then this."], ["Three.", "And this."]], file = (n: number, part: number) => `blob:${voiceOf(WORDS[n]![part]!)}`;
let kept: string | null, missing: string[], page: EventTarget & { hidden: boolean }, win: EventTarget;
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const load = async () => { const m = await import("@/components/landing-voice"); return { ...m, teller: m.createTeller(WORDS), sound: (await import("@/components/chime")).setSound }; };

beforeEach(() => {
  vi.resetModules(); vi.useFakeTimers(); kept = null; missing = []; Player.no = ""; Player.said = []; page = Object.assign(new EventTarget(), { hidden: false }); win = new EventTarget();
  vi.stubGlobal("Audio", Player); vi.stubGlobal("document", page); vi.stubGlobal("addEventListener", win.addEventListener.bind(win)); vi.stubGlobal("removeEventListener", win.removeEventListener.bind(win));
  vi.stubGlobal("localStorage", { getItem: () => kept, setItem: (_: string, v: string) => { kept = v; } });
  vi.stubGlobal("requestAnimationFrame", (f: (n: number) => void) => setTimeout(() => f(performance.now()), 16)); vi.stubGlobal("cancelAnimationFrame", clearTimeout);
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: !missing.includes(url), blob: async () => url }))); 
  vi.spyOn(URL, "createObjectURL").mockImplementation((b) => `blob:${String(b)}`); vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("says the title and then the rest, once, and the music knows when", async () => {
  const { teller, nowTelling } = await load(); teller.at(0); await wait(100); expect(Player.said).toEqual([]); await wait(300); expect(Player.said).toEqual([file(0, 0)]); expect(nowTelling()).toEqual({ speaking: true, waiting: false });
  Player.last.end(); await wait(20); expect(Player.said).toEqual([file(0, 0), file(0, 1)]); expect(nowTelling().speaking).toBe(true); Player.last.end(); expect(nowTelling().speaking).toBe(false);
  teller.at(1); await wait(400); Player.last.end(); await wait(20); Player.last.end(); teller.at(0); await wait(900); expect(Player.said).toHaveLength(4);
});
test("finishes a title when the page moves on, skips what was missed, and goes on with what is there now", async () => {
  const { teller } = await load(); teller.at(0); await wait(400); teller.at(null); teller.at(1); teller.at(null); teller.at(2); await wait(900); expect(Player.said).toEqual([file(0, 0)]); expect(Player.last.paused).toBe(false);
  Player.last.end(); await wait(400); expect(Player.said).toEqual([file(0, 0), file(2, 0)]);
});
test("fades in the middle of the rest when its text leaves, and everything when the story does", async () => {
  const { teller, nowTelling } = await load(); teller.at(0); await wait(400); Player.last.end(); await wait(20); teller.at(null); expect(nowTelling().speaking).toBe(false); await wait(100); expect(Player.last.volume).toBeLessThan(0.9); expect(Player.last.paused).toBe(false); await wait(300); expect(Player.last.paused).toBe(true);
  teller.at(1); await wait(400); expect(Player.last.volume).toBe(0.9); teller.leave(); await wait(400); expect(Player.last.paused).toBe(true); expect(nowTelling()).toEqual({ speaking: false, waiting: false });
});
test("whoever flies past hears nothing", async () => { const { teller } = await load(); for (const n of [0, null, 1, null, 2, null]) { teller.at(n); await wait(120); } await wait(900); expect(Player.said).toEqual([]); });
test("waits for a tap where the browser wants one, says so, and then speaks", async () => {
  Player.no = "NotAllowedError"; const { teller, nowTelling } = await load(); teller.at(0); await wait(400); expect(nowTelling()).toEqual({ speaking: false, waiting: true });
  Player.no = ""; win.dispatchEvent(new Event("pointerup")); await wait(10); expect(Player.said).toEqual([file(0, 0)]); expect(nowTelling()).toEqual({ speaking: true, waiting: false });
  Player.last.end(); await wait(20); win.dispatchEvent(new Event("pointerup")); await wait(10); expect(Player.said).toEqual([file(0, 0), file(0, 1)]);
});
test("is silent with the sound off, and begins the text again when it is turned on", async () => {
  kept = "off"; const { teller, sound } = await load(); teller.at(0); await wait(900); expect(Player.said).toEqual([]); sound(true); await wait(400); expect(Player.said).toEqual([file(0, 0)]);
  sound(false); await wait(300); expect(Player.last.paused).toBe(true); sound(true); await wait(400); expect(Player.said).toEqual([file(0, 0), file(0, 0)]);
});
test("stops when the page is hidden", async () => { const { teller } = await load(); teller.at(0); await wait(400); page.hidden = true; page.dispatchEvent(new Event("visibilitychange")); expect(Player.last.paused).toBe(true); });
test("a text without a recording is not said, and never asks for a tap", async () => {
  missing = WORDS.flat().map(voiceOf); Player.no = "NotAllowedError"; const { teller, nowTelling } = await load(); teller.at(0); await wait(900); expect(nowTelling()).toEqual({ speaking: false, waiting: false }); expect(Player.said).toEqual([]);
});
test("a missing second half leaves the music where it was", async () => { missing = [voiceOf("First of all.")]; const { teller, nowTelling } = await load(); teller.at(0); await wait(400); Player.last.end(); await wait(20); expect(nowTelling().speaking).toBe(false); });
test("after it has been stopped nothing is heard any more", async () => { const { teller } = await load(); teller.at(0); teller.stop(); await wait(900); expect(Player.said).toEqual([]); });

test("every text of the page has its turn while one scrolls, in the order they are recorded in", () => {
  const seen: number[] = [], add = (n: number | null) => { if (n !== null && seen.at(-1) !== n) seen.push(n); };
  for (let i = 0; i <= 400; i++) add(reading(i / 400, 0, 3)); for (let i = 0; i <= 400; i++) add(reading(1, i / 400, 3)); expect(seen).toEqual(TOLD.map((_, n) => n));
});
test("a recording is cut between the sentences, never in a word", () => {
  const letters = "[softly] One day. Two days.", from = [...letters].map((_, i) => i / 10), to = from.map((t) => t + 0.1), [a, b] = cuts({ letters, from, to }, ["One day.", "Two days."]);
  expect(a![0]).toBeCloseTo(0.85); expect(a![1]).toBeGreaterThanOrEqual(1.7 - 1e-9); expect(b![0]).toBeGreaterThanOrEqual(a![1] - 0.05 - 1e-9); expect(b![0]).toBeLessThanOrEqual(1.8); expect(b![1]).toBeGreaterThan(2.7);
  expect(() => cuts({ letters, from, to }, ["Three days."])).toThrow("Three days.");
});
test("all of it is recorded", () => {
  for (const line of TOLD.flat()) expect(existsSync(`public${voiceOf(line)}`), `npm run voice:record is needed for: ${line}`).toBe(true);
});
