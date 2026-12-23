"use client";
import type { Cheer } from "@/lib/live-direct";
import { PLAIN, readTaste, type Taste } from "@/lib/live-fit";

/** A moving picture, wherever it comes from. */
export interface Picture { /** This person's whole display, which has this very page on it: drawn here, it would show itself for ever. */ whole?: boolean; sid?: string | undefined; attach: (el: HTMLVideoElement) => unknown; detach: (el: HTMLVideoElement) => unknown }
export interface Tile { id: string; name: string; teacher: boolean; me: boolean; speaking: boolean; mic: boolean; /** Their turn among the raised hands, from 1. 0 when it isn't up. */ hand: number; cam: Picture | null; screen: Picture | null }
/** One live class as the screen sees it. A small class is sent straight from browser to browser, a large one through LiveKit, and both look the same. */
export interface Call {
  state: "connecting" | "on" | "again" | "off"; /** Why it stopped, or what is being waited for. */ why: string; weak: boolean; tiles: Tile[]; /** The browser wants a tap before it plays sound. */ silent: boolean; busy: boolean; /** Faces can be sent too. */ cameras: boolean;
  mic: () => void; cam: () => void; share: () => void; hand: () => void; lower: (id: string) => void; /** One student, or everybody but the teachers. */ mute: (id?: string) => void;
  cheer: (k: Cheer) => void; hear: () => void; again: () => void; device: (kind: MediaDeviceKind, id: string) => Promise<unknown>; light: (on: boolean) => void;
}

const TASTE = "live-taste";
export const taste = (): Taste => { try { return readTaste(localStorage.getItem(TASTE)); } catch { return PLAIN; } };
export const keepTaste = (t: Taste) => { try { localStorage.setItem(TASTE, JSON.stringify(t)); } catch { /* It holds for this class. */ } };
export const REFUSED = "Your browser is blocking this. Allow the camera and microphone for this site, then try again.";
export const MOVED = "You opened this class in another tab or on another device, so the video moved there.";
/** Closing the list of windows isn't an error. The computer refusing is. */
export const shareRefused = (err: unknown) => (/by system/i.test(String(err)) ? "Your computer is blocking this. Allow screen recording for this app in System Settings, under Privacy & Security, then open it again." : "");
/** Tells the server who is in the video, for attendance. A page that is closing can still send the last one. */
export function tellPresence(classId: string, event: "joined" | "left" | "here", then?: () => void) {
  const url = `/api/classrooms/${classId}/live/presence`, body = JSON.stringify({ event });
  if (event === "left") return void navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }));
  void fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body }).then(() => then?.()).catch(() => {});
}
/** How often the teacher's screen says the class is still going. */
export const HERE_MS = 5 * 60_000;
