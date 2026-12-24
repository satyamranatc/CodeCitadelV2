import "server-only";
import { isVideoTab } from "@/lib/live-direct";
import type { Signal } from "@/lib/live-sync";
import { LiveSession } from "@/lib/models";
import type { LiveSessionDoc } from "@/lib/types";
import { labHost, loadLive, type LiveData } from "./live";
import { signalsSince } from "./live-peers";
import { labCodes, type LiveCode, type LiveCodes } from "./live-lab";

/**
 * One watcher per live class on each server instance, however many people are in it. Every
 * second it makes a single small read to see whether the class changed, and only then reads the
 * questions and answers. Sixty students therefore cost the database the same as one.
 *
 * While a lab is open it looks twice a second, and also reads the code saved since its last look. Code
 * saved through this same instance doesn't wait for that: `pushCode` hands it straight to the screens.
 * Most code never comes this way at all: browsers that can reach each other send it directly (`use-peers.ts`).
 */
const TICK_MS = 1000, LAB_TICK_MS = 500, FULL_READ_MS = 20_000;
/** Server clocks differ a little, so each look goes back this far. Code already sent is skipped. */
const OVERLAP_MS = 5000;
type Listener = (data: LiveData | null) => void;
/** `all` is for the teacher. Everyone else hears only the teacher's code. */
export interface CodeListener { all: boolean; tell: (c: LiveCodes) => void; /** This tab's name, for introductions meant for it. */ peer?: string; meet?: (s: Signal) => void }
interface LabState { key: string; host: string; everyone: boolean; codes: Map<string, LiveCode> }
interface Room {
  listeners: Set<Listener>; coders: Set<CodeListener>; version: string; readAt: number; data: LiveData | null | undefined;
  lab: LabState | null; signals: Map<string, Signal>; signalAt: number; /** How many had been saved at the last look. */ signalled: string; /** When a look last went well. */ okAt: number; due: number; timer?: ReturnType<typeof setTimeout> | undefined; again: boolean;
}
// Pages and API routes can each load their own copy of this file. The rooms must be shared between them.
const shared = globalThis as typeof globalThis & { liveRooms?: Map<string, Room> };
const rooms = (shared.liveRooms ??= new Map<string, Room>());

const seen = (lab: LabState, who: CodeListener, codes: LiveCode[]) => (who.all ? codes : codes.filter((c) => c.user === lab.host));
const HELLO_MS = 20_000;
const forMe = (who: CodeListener, s: Signal) => who.peer && (s.to === who.peer || (s.to === "*" && s.from !== who.peer && isVideoTab(s.from) === isVideoTab(who.peer)));
function introduce(room: Room, s: Signal) {
  const id = `${s.to}:${s.from}`;
  if ((room.signals.get(id)?.at ?? 0) >= s.at) return;
  room.signals.set(id, s);
  for (const who of [...room.coders]) if (forMe(who, s)) who.meet?.(s);
}
/** For someone just arriving: whose screen is the teacher's now, and anything addressed to them a moment ago. */
function catchUp(room: Room, who: CodeListener) {
  const all = [...room.signals.values()].filter((s) => forMe(who, s)), host = all.filter((s) => s.kind === "host").sort((a, b) => b.at - a.at)[0];
  for (const s of all) if (s === host || (s.kind !== "host" && Date.now() - s.at < HELLO_MS)) who.meet?.(s);
}

/** Keeps only what is newer than what screens already have, then tells each listener what it may see. */
function spread(room: Room, codes: LiveCode[]) {
  const lab = room.lab!, fresh = codes.filter((c) => c.at > (lab.codes.get(c.user)?.at ?? 0));
  for (const c of fresh) lab.codes.set(c.user, c);
  for (const who of [...room.coders]) { const mine = seen(lab, who, fresh); if (mine.length) who.tell({ key: lab.key, codes: mine }); }
}

async function lookAtLab(room: Room) {
  const lab = room.data?.session.lab, everyone = [...room.coders].some((c) => c.all);
  if (!room.data || !lab || !room.coders.size) { if (!lab) room.lab = null; return; }
  if (room.lab?.key !== lab.key) room.lab = { key: lab.key, host: labHost(room.data.session), everyone, codes: new Map() };
  // The first teacher to open the lab needs everybody's code, however old. Before that only theirs was read.
  const state = room.lab, full = everyone && !state.everyone, newest = Math.max(0, ...[...state.codes.values()].map((c) => c.at));
  const codes = await labCodes(room.data, everyone, full || !newest ? 0 : newest - OVERLAP_MS);
  if (room.lab !== state) return;
  state.everyone = everyone;
  spread(room, codes);
}

async function tick(id: string, room: Room) {
  room.timer = undefined;
  try {
    const s = await LiveSession.findOne({ batch: id, status: "live" }).select("updatedAt signalAt signals").lean<LiveSessionDoc & { updatedAt?: Date }>();
    const version = s ? `${s._id}${+new Date(s.updatedAt ?? 0)}` : "";
    // The slower full read covers the original site, which may write without touching the session.
    if (room.data === undefined || version !== room.version || Date.now() - room.readAt > FULL_READ_MS) {
      const data = s ? await loadLive(id) : null;
      Object.assign(room, { version, data, readAt: Date.now() });
      for (const tell of [...room.listeners]) tell(data);
    }
    const at = +new Date(s?.signalAt ?? 0), signalled = s && at ? `${s._id}:${at}:${s.signals ?? 0}` : "";
    if (s && room.coders.size && signalled && signalled !== room.signalled) {
      for (const x of await signalsSince(s._id, room.signalAt && room.signalAt - OVERLAP_MS)) introduce(room, x);
      room.signalAt = at; room.signalled = signalled;
    }
    await lookAtLab(room);
    room.okAt = Date.now();
  } catch (err) {
    console.warn("[live hub]", err instanceof Error ? err.message : err); // try again on the next tick
  }
  const wait = room.again ? 0 : room.lab ? LAB_TICK_MS : TICK_MS;
  room.again = false;
  if (room.listeners.size) { room.due = Date.now() + wait; room.timer = setTimeout(() => void tick(id, room), wait); }
  else if (rooms.get(id) === room) rooms.delete(id);
}

/** Calls back at once when the class is already loaded, then on every change. Returns the way out. */
export function watchLive(id: string, tell: Listener, coder?: CodeListener) {
  let room = rooms.get(id);
  if (room) {
    room.listeners.add(tell);
    if (room.data !== undefined) tell(room.data);
    if (coder && room.lab) { const mine = seen(room.lab, coder, [...room.lab.codes.values()]); if (mine.length) coder.tell({ key: room.lab.key, codes: mine }); }
  } else {
    room = { listeners: new Set([tell]), coders: new Set(), version: "", readAt: 0, data: undefined, lab: null, signals: new Map(), signalAt: 0, signalled: "", okAt: Date.now(), due: 0, again: false };
    rooms.set(id, room);
    void tick(id, room);
  }
  if (coder) { room.coders.add(coder); catchUp(room, coder); }
  const mine = room;
  return () => { mine.listeners.delete(tell); if (coder) mine.coders.delete(coder); };
}

/** Whether this server still hears of changes. A stream only says it is alive while that is true, so a browser knows when to ask another way. */
export const hearing = (id: string) => Date.now() - (rooms.get(id)?.okAt ?? 0) < 10_000;

/** Looks now instead of at the next tick, for a change made through this instance. Votes arrive together, so they wait a moment and share one look. */
export function poke(id: string, wait = 0) {
  const room = rooms.get(id);
  if (!room) return;
  if (!room.timer) { room.again = true; return; } // it is looking already, and may have missed this
  if (wait && room.due <= Date.now() + wait) return; // the next look is soon enough
  clearTimeout(room.timer);
  if (!wait) return void tick(id, room);
  room.due = Date.now() + wait; room.timer = setTimeout(() => void tick(id, room), wait);
}
export function pushSignal(id: string, s: Signal) { const room = rooms.get(id); if (room) introduce(room, s); }
/** Shows just-saved code to the class with no read at all. Other instances see it at their next look. */
export function pushCode(id: string, key: string, code: LiveCode) {
  const room = rooms.get(id);
  if (room?.lab?.key === key) spread(room, [code]);
}
