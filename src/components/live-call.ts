"use client";
import type { Cheer, JoinStep } from "@/lib/live-direct";
import { PLAIN, readTaste, type Taste } from "@/lib/live-fit";

/** A moving picture, wherever it comes from. */
export interface Picture { /** This person's whole display, which has this very page on it: drawn here, it would show itself for ever. */ whole?: boolean; sid?: string | undefined; attach: (el: HTMLVideoElement) => unknown; detach: (el: HTMLVideoElement) => unknown }
export interface Tile { id: string; name: string; teacher: boolean; me: boolean; speaking: boolean; mic: boolean; /** Their turn among the raised hands, from 1. 0 when it isn't up. */ hand: number; cam: Picture | null; screen: Picture | null }
/** What this person sends into the class themselves, before it is made small for the internet. */
export interface Own { screen: MediaStreamTrack | null; /** The sound of the tab or screen they share. */ noise: MediaStreamTrack | null; mic: MediaStreamTrack | null }
export const SENDS_NOTHING: Own = { screen: null, noise: null, mic: null };
/** One live class as the screen sees it. A small class is sent straight from browser to browser, a large one through LiveKit, and both look the same. */
export interface Call {
  state: "connecting" | "on" | "again" | "off"; /** Why it stopped, or what is being waited for. */ why: string; /** It is taking long, so there is a button to start over. */ slow?: boolean; /** The teacher isn't in the video yet, or has left it. */ alone?: boolean; weak: boolean; tiles: Tile[]; /** The browser wants a tap before it plays sound. */ silent: boolean; busy: boolean; /** Faces can be sent too. */ cameras: boolean; own: Own; /** The teacher is recording this class. */ filmed: boolean;
  mic: () => void; cam: () => void; share: () => void; hand: () => void; lower: (id: string) => void; /** One student, or everybody but the teachers. */ mute: (id?: string) => void;
  cheer: (k: Cheer) => void; hear: () => void; again: () => void; device: (kind: MediaDeviceKind, id: string) => Promise<unknown>; light: (on: boolean) => void; /** Tells everybody in the video whether the class is being recorded. */ film: (on: boolean) => void;
  /** Tells one student that the teacher says their name, for the `n`th time. */ summon: (id: string, n: number) => void; /** "I'm here", to the teachers. */ imHere: () => void;
}

const TASTE = "live-taste";
export const taste = (): Taste => { try { return readTaste(localStorage.getItem(TASTE)); } catch { return PLAIN; } };
export const keepTaste = (t: Taste) => { try { localStorage.setItem(TASTE, JSON.stringify(t)); } catch { /* It holds for this class. */ } };
export const REFUSED = "Your browser is blocking this. Allow the camera and microphone for this site, then try again.";
export const MOVED = "You opened this class in another tab or on another device, so the video moved there.";
/** Closing the list of windows isn't an error. The computer refusing is. */
export const shareRefused = (err: unknown) => (/by system/i.test(String(err)) ? "Your computer is blocking this. Allow screen recording for this app in System Settings, under Privacy & Security, then open it again." : "");
/** Gives up on a request that hangs, which on a phone between two networks can otherwise last for minutes. */
export function within(ms: number) { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; }
const PASS_MS = 8000, PASS_TRIES = 5;
/** Asks to be let into the video. A slow or lost request is asked again; a clear no from the server is the answer. */
export async function askPass<T>(classId: string, left: () => boolean, slow: () => void): Promise<Partial<T>> {
  for (let n = 1; ; n++) {
    let no = "";
    try {
      const r = await fetch(`/api/classrooms/${classId}/live/token`, { method: "POST", signal: within(PASS_MS) }), d = (await r.json()) as Partial<T> & { message?: string };
      if (r.ok) { if (n > 1) tellSlow(classId, "pass", n); return d; }
      if (r.status < 500) no = d.message ?? "The live screen didn’t open.";
    } catch { /* Lost on the way, or too slow. */ }
    if (left()) return {};
    if (no || n >= PASS_TRIES) throw new Error(no || "The live screen didn’t open. Check your connection and try again.");
    slow(); await new Promise((ok) => setTimeout(ok, 500 * n)); if (left()) return {};
  }
}
/** Writes down on the server which step of joining is slow. Nothing about the person goes with it. */
export function tellSlow(classId: string, step: JoinStep, tries: number, secs = 0, inside = false) {
  void fetch(`/api/classrooms/${classId}/live/presence`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event: "slow", step, tries, secs, inside }), signal: within(PASS_MS) }).catch(() => {});
}
/** Tells the server who is in the video, for attendance. A page that is closing can still send the last one. */
export function tellPresence(classId: string, event: "joined" | "left" | "here", then?: () => void) {
  const url = `/api/classrooms/${classId}/live/presence`, body = JSON.stringify({ event });
  if (event === "left") return void navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }));
  void fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body }).then(() => then?.()).catch(() => {});
}
/** How often the teacher's screen says the class is still going. */
export const HERE_MS = 5 * 60_000;
