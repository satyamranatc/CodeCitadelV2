import { existsSync, readdirSync } from "node:fs";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ASKS, SPOKEN, voiceOf } from "@/lib/check-in";
import { TOLD } from "@/lib/landing-words";

/** A browser's player and voice, as far as she needs them. `no` is the reason it gives for not playing. */
class Player {
  static last: Player; static no = ""; static sinks: string[] = [];
  src: string; volume = 1; paused = true; onplaying: (() => void) | null = null; onended: (() => void) | null = null;
  constructor(src = "") { this.src = src; Player.last = this; }
  play() { if (Player.no) return Promise.reject(Object.assign(new Error(), { name: Player.no })); this.paused = false; this.onplaying?.(); return Promise.resolve(); }
  pause() { this.paused = true; }
  setSinkId(id: string) { Player.sinks.push(id); return id === "gone" ? Promise.reject(new Error("no such speaker")) : Promise.resolve(); }
}
class Words { lang = ""; pitch = 1; volume = 1; voice = null; onstart: (() => void) | null = null; onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(public text: string) {} }
const speech = { said: [] as Words[], getVoices: () => [], speak: (w: Words) => { speech.said.push(w); w.onstart?.(); }, cancel: vi.fn() };
let kept: string | null, heard: boolean[];
const line = ASKS[0], soon = () => vi.advanceTimersByTimeAsync(10);
const ready = async () => (await import("@/components/check-in-voice")).readyVoice(line, (on) => heard.push(on));

beforeEach(() => {
  vi.resetModules(); vi.useFakeTimers(); kept = null; heard = []; Player.no = ""; Player.sinks = []; speech.said = []; speech.cancel.mockClear();
  vi.stubGlobal("Audio", Player); vi.stubGlobal("speechSynthesis", speech); vi.stubGlobal("window", { speechSynthesis: speech }); vi.stubGlobal("SpeechSynthesisUtterance", Words); vi.stubGlobal("localStorage", { getItem: () => kept });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test("the recording is loaded before it is needed, played softly, and her mouth stops with it", async () => {
  const v = await ready(); expect(Player.last.src).toBe(voiceOf(line)); expect(heard).toEqual([]);
  v.say(); await soon(); expect(heard).toEqual([true]); expect(Player.last.volume).toBeLessThan(1);
  Player.last.onended!(); expect(heard).toEqual([true, false]); expect(speech.said).toEqual([]);
});
test("without a recording the browser's own voice asks", async () => {
  Player.no = "NotSupportedError"; const v = await ready(); v.say(); await soon();
  expect(speech.said.map((w) => w.text)).toEqual([line]); expect(heard).toEqual([true]);
  v.stop(); expect(speech.cancel).toHaveBeenCalledOnce(); expect(heard).toEqual([true, false]);
});
test("a browser that wants a tap first stays silent, and nothing is thrown", async () => {
  Player.no = "NotAllowedError"; const v = await ready(); v.say(); await soon(); expect(speech.said).toEqual([]); expect(heard).toEqual([false]);
});
test("it comes from the speaker chosen for the class, never from another one in the room", async () => {
  kept = '{"speaker":"headphones"}'; (await ready()).say(); await soon(); expect(Player.sinks).toEqual(["headphones"]); expect(heard).toEqual([true]);
  heard = []; Player.no = "NotSupportedError"; (await ready()).say(); await soon(); expect(speech.said).toEqual([]); expect(heard).toEqual([false]);
});
test("a speaker that is gone doesn't silence her: the class has moved to the usual one too", async () => {
  kept = '{"speaker":"gone"}'; (await ready()).say(); await soon(); expect(heard).toEqual([true]);
});
test("it stops at once, and what was stopped before it began is never said", async () => {
  const v = await ready(); v.say(); await soon(); v.stop(); expect(Player.last.paused).toBe(true); v.stop(); expect(heard).toEqual([true, false]);
  heard = []; const w = await ready(); w.stop(); w.say(); await soon(); expect(heard).toEqual([false]); expect(Player.last.paused).toBe(true);
});
test("a sound that comes too late stays unsaid, and one that never says it has ended is ended", async () => {
  Player.prototype.play = function () { return new Promise(() => {}); };
  const v = await ready(); v.say(); await vi.advanceTimersByTimeAsync(3000); expect(heard).toEqual([false]); expect(Player.last.onplaying).toBeNull(); v.stop();
  heard = []; const w = await ready(); w.say(); await soon(); Player.last.onplaying!(); await vi.advanceTimersByTimeAsync(7000); expect(heard).toEqual([true, false]);
});
test("every line has its own file name, and no recording is left from words that have changed", () => {
  const lines = [...SPOKEN, ...TOLD.flat()], names = lines.map(voiceOf); expect(new Set(names).size).toBe(lines.length); for (const n of names) expect(n).toMatch(/^\/voice\/[a-z0-9-]+\.mp3$/);
  if (existsSync("public/voice")) for (const f of readdirSync("public/voice")) expect(names).toContain(`/voice/${f}`);
});
