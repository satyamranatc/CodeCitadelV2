import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { answerWait, joinText, retryWait, tryOf } from "@/lib/live-direct";
import type { Signal } from "@/lib/live-sync";
import { directCall, type CallNews } from "@/components/direct-call";
import { askPass } from "@/components/live-call";
import { deviceOf } from "@/server/live-video";

vi.mock("@/components/screen-codec", () => ({ canWatch: () => true, wakeEncoder: async () => {}, ScreenReceiver: class { show = null; picture = {}; close() {} text() {} piece() {} }, ScreenSender: class {}, streamPicture: () => ({}) }));
vi.mock("@/lib/models", () => ({ LiveSession: {} })); vi.mock("@/lib/log", () => ({ fault: async () => {} })); vi.mock("@/server/attendance", () => ({})); vi.mock("@/server/live", () => ({})); vi.mock("@/server/live-hub", () => ({}));

/** A browser with nothing real in it: a stream that speaks only when told to, and connections that open when an answer is good. */
class Stream { static all: Stream[] = []; static CLOSED = 2; readyState = 1; ears = new Map<string, (e: { data: string }) => void>(); onmessage?: (e: { data: string }) => void; constructor(public url: string) { Stream.all.push(this); } addEventListener(n: string, f: (e: { data: string }) => void) { this.ears.set(n, f); } say(n: string, x: unknown = 1) { this.ears.get(n)?.({ data: JSON.stringify(x) }); } close() { this.readyState = 2; } }
let opens = true, made = 0, sent: string[] = [], channel: { onmessage?: (e: { data: string }) => void } | undefined;
class Peer {
  iceGatheringState = "complete"; signalingState = "stable"; connectionState = "new"; n = ++made; localDescription: { sdp: string } | null = null; channels: { readyState: string; onopen?: () => void; onclose?: () => void; send: (x: string) => void }[] = []; onconnectionstatechange?: () => void;
  addTransceiver() { return { receiver: { track: {} }, sender: { replaceTrack: async () => {} } }; } getTransceivers() { return []; }
  createDataChannel() { const c = { readyState: "connecting", send: (x: string) => { sent.push(x); }, onmessage: undefined }; if (!this.channels.length) channel = c; this.channels.push(c); return c; }
  async createOffer() { return { sdp: `v=0\r\na=ice-ufrag:try${this.n}\r\n` }; } async setLocalDescription(d: { sdp: string }) { this.localDescription = d; this.signalingState = "have-local-offer"; }
  async setRemoteDescription() { this.signalingState = "stable"; if (opens) { this.channels[0]!.readyState = "open"; this.channels[0]!.onopen?.(); } } close() { this.signalingState = "closed"; }
}
const HOST = "t.v-teacher1", host = (at = 1): Signal => ({ from: HOST, to: "*", kind: "host", sdp: "", at });
let news: CallNews[], posts: { kind?: string; sdp?: string; event?: string; step?: string; inside?: boolean }[], waiting: Signal[], postOk: boolean, call: ReturnType<typeof directCall> | null, calls: number[];
const last = () => news.at(-1)!, offers = () => posts.filter((p) => p.kind === "offer"), slow = () => posts.filter((p) => p.event === "slow").map((p) => `${p.step}${p.inside ? " in" : ""}`), go = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const answer = (n: number, at = 100 + n, re?: string): Signal => ({ from: HOST, to: "me", kind: "answer", sdp: "v=0", at, re: re ?? `try${n}` });
beforeEach(() => {
  vi.useFakeTimers(); news = []; posts = []; waiting = []; sent = []; calls = []; postOk = true; opens = true; made = 0; Stream.all = []; call = null;
  const el = () => ({ append() {}, remove() {}, play: async () => {}, querySelectorAll: () => [] });
  vi.stubGlobal("document", { createElement: el, body: el() }); vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} }); vi.stubGlobal("MediaStream", class {}); vi.stubGlobal("EventSource", Stream); vi.stubGlobal("RTCPeerConnection", Peer);
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => { if (init?.method !== "POST") return Response.json({ live: true, signals: waiting }); const p = JSON.parse(init.body as string) as (typeof posts)[number]; posts.push(p); if (p.kind && !postOk) throw new TypeError("offline"); return Response.json({ ok: true, at: 5 }); }));
});
afterEach(() => { call?.close(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const start = () => { call = directCall({ classId: "c", me: "s", name: "S", canTeach: false, host: false, ice: [], news: (n) => news.push(n), hand() {}, stopped() {}, cheer() {}, joined() {}, called: (n) => calls.push(n), here() {} }); };

test("a student whose stream says nothing still gets in within seconds", async () => {
  start(); waiting = [host()];
  await go(5000); expect(offers()).toHaveLength(1);
  waiting = [host(), answer(1)]; await go(5000);
  expect(last().state).toBe("on");
});
test("a stream that went silent is opened again, and one that speaks is left alone", async () => {
  start(); for (let i = 0; i < 8; i++) { await go(5000); Stream.all[0]!.say("here"); } expect(Stream.all).toHaveLength(1);
  await go(17_000); expect(Stream.all.length).toBeGreaterThan(1); expect(Stream.all[0]!.readyState).toBe(2); expect(slow()).toContain("stream");
});
test("no answer is tried again in seconds, says so, offers a button and is written down", async () => {
  start(); Stream.all[0]!.say("peer", host()); await go(1000); expect(last().why).toBe("Connecting to your teacher."); expect(last().slow).toBe(false);
  await go(12_000); expect(offers().length).toBeGreaterThanOrEqual(2); expect(last()).toMatchObject({ state: "connecting", slow: true, why: "Your teacher’s browser hasn’t answered yet. Trying again." }); expect(slow()).toContain("answer");
  Stream.all.at(-1)!.say("peer", answer(offers().length)); await go(200); expect(last().state).toBe("on"); expect(slow()).toContain("answer in");
});
test("a late answer to an old try is not used for the new one", async () => {
  start(); Stream.all[0]!.say("peer", host()); await go(12_000); const n = offers().length; expect(n).toBe(2);
  Stream.all[0]!.say("peer", answer(1, 101)); await go(200); expect(last().state).toBe("connecting");
  Stream.all[0]!.say("peer", answer(2, 102)); await go(200); expect(last().state).toBe("on");
});
test("an answer from a teacher's page opened before this update still works", async () => {
  start(); Stream.all[0]!.say("peer", host()); await go(1000); const { re: _re, ...old } = answer(1); Stream.all[0]!.say("peer", old); await go(200); expect(last().state).toBe("on");
});
test("a network that lets no two browsers meet is named, and tried for as long as it takes", async () => {
  opens = false; start(); Stream.all[0]!.say("peer", host()); await go(1000);
  Stream.all[0]!.say("peer", answer(1)); await go(17_000); expect(last().why).toMatch(/switch between Wi-Fi and mobile data/); expect(slow()).toContain("route");
  opens = true; await go(2000); Stream.all.at(-1)!.say("peer", answer(made, 300)); await go(200); expect(last().state).toBe("on");
});
test("an offer that never left is sent again at once", async () => {
  postOk = false; start(); Stream.all[0]!.say("peer", host()); await go(2500); expect(offers().length).toBeGreaterThanOrEqual(2); expect(last().why).toMatch(/internet dropped/);
});
test("closing the class stops every clock", async () => { start(); call!.close(); const n = posts.length; await go(60_000); expect(posts).toHaveLength(n); expect(Stream.all).toHaveLength(1); expect(vi.getTimerCount()).toBe(0); });

test("a pass that hangs is asked for again, and a clear no is not", async () => {
  let n = 0; const slowly = vi.fn();
  vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => (n++ ? Promise.resolve(Response.json({ name: "S" })) : new Promise((_, no) => init.signal!.addEventListener("abort", () => no(new Error("aborted")))))));
  const got = askPass<{ name: string }>("c", () => false, slowly); await go(9000); expect(await got).toEqual({ name: "S" }); expect(slowly).toHaveBeenCalledTimes(1);
  const no = vi.fn(async () => Response.json({ message: "This live class has ended." }, { status: 400 })); vi.stubGlobal("fetch", no);
  await expect(askPass("c", () => false, slowly)).rejects.toThrow("This live class has ended."); expect(no).toHaveBeenCalledTimes(1);
  vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); })); const never = expect(askPass("c", () => false, slowly)).rejects.toThrow(/Check your connection/); await go(20_000); await never;
});
test("waits grow a little and never into minutes", () => {
  for (let n = 0; n < 50; n++) { expect(retryWait(n)).toBeLessThanOrEqual(6000); expect(answerWait(n)).toBeLessThanOrEqual(20_000); }
  expect(joinText("teacher", 9)).toMatch(/Waiting/); expect(tryOf("v=0\r\na=ice-ufrag:aB+/\r\na=x\r\n")).toBe("aB+/"); expect(tryOf("v=0")).toBe("");
});
test("only the kind of device is written down", () => {
  expect(deviceOf("Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36")).toBe("Android, Chrome");
  expect(deviceOf("Mozilla/5.0 (Linux; Android 14; SM-A155F; wv) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36")).toBe("Android, inside another app");
  expect(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/18.6 Mobile/15E148 Safari/604.1")).toBe("iPhone, Safari"); expect(deviceOf("")).toBe("other, other");
});
test("a student hears that the teacher says their name, and can answer", async () => {
  start(); waiting = [host()]; await go(5000); waiting = [host(), answer(1)]; await go(5000); expect(last().state).toBe("on");
  channel!.onmessage!({ data: '{"t":"call","n":3}' }); channel!.onmessage!({ data: '{"t":"call","n":"3"}' }); expect(calls).toEqual([3]);
  sent = []; call!.imHere(); expect(sent.map((x) => JSON.parse(x) as unknown)).toEqual([{ t: "here" }]);
});
