"use client";
import { useSyncExternalStore } from "react";

/** The live class someone is in. Each session is its own class: Tuesday's never opens in Monday's window. */
export interface LiveClass { classId: string; sessionId: string; name: string; canTeach: boolean; me: string; /** Started this class, so everybody watches this person first. */ host: boolean; /** Sent from browser to browser, with no video company in between. */ direct: boolean; /** May record the class. Only the Architect, for now. */ records?: boolean; /** A meeting, not a class. */ meeting?: boolean }
/** What the rest of the site may want to know about the video. Lists are user ids; hands are in the order they went up. */
export interface LiveVideo { state: "connecting" | "on" | "again" | "off"; mic: boolean; hand: boolean; hands: string[]; mics: string[]; /** Somebody else's screen or camera can be seen. */ picture: boolean; /** It is their screen. */ wide: boolean }
export interface LivePage { back: () => void; chat: () => void; told: () => void }
interface Dock { at: LiveClass | null; /** Where the class's own page has room for the video. Without one it floats. */ slot: HTMLElement | null; page: LivePage | null; video: LiveVideo; /** Messages that came in while the chat was out of sight. */ unread: number }

const NONE: LiveVideo = { state: "connecting", mic: false, hand: false, hands: [], mics: [], picture: false, wide: false }, EMPTY: Dock = { at: null, slot: null, page: null, video: NONE, unread: 0 }, KEPT = "live-class";
/** Set in the browser of whoever records classes. Only there is the recorder loaded outside a live class. */
export const RECORDS = "class-recorder";
let dock = EMPTY;
const ears = new Set<() => void>();
const set = (next: Partial<Dock>) => { dock = { ...dock, ...next }; for (const tell of [...ears]) tell(); };
const remember = (at: LiveClass | null) => { try { if (at) sessionStorage.setItem(KEPT, JSON.stringify(at)); else sessionStorage.removeItem(KEPT); } catch { /* Only a reload would miss it. */ } };

/** The switches, for buttons outside the video itself. The video fills them in while it is open. */
export const liveDo: { mic: () => void; hand: () => void; lower: (id: string) => void; mute: (id?: string) => void } = { mic: () => {}, hand: () => {}, lower: () => {}, mute: () => {} };

/** This tab has the class. Another tab that is opened, or copied, sees that and leaves the video where it is. */
const lockOf = (at: LiveClass) => `live-class:${at.sessionId}`;
let letGo: (() => void) | null = null;
function hold(at: LiveClass | null) {
  letGo?.(); letGo = null; if (at && navigator.locks) void navigator.locks.request(lockOf(at), { mode: "shared" }, () => new Promise<void>((ok) => { letGo = ok; })).catch(() => {});
}
/** Starts the video of a class, or changes nothing when it is on already. */
export function openLive(at: LiveClass) {
  // A class that moves from LiveKit to direct is the same class, opened again.
  if (dock.at?.sessionId === at.sessionId && dock.at.direct === at.direct) return;
  if (dock.at?.sessionId !== at.sessionId) hold(at);
  remember(at); keepPages(); set({ at, video: NONE });
}
export function closeLive() { if (dock.at) { hold(null); remember(null); set({ at: null, video: NONE }); } }
export const setSlot = (slot: HTMLElement | null) => { if (dock.slot !== slot) set({ slot }); };
/** The class's page has gone, but the class goes on in a small window. A student's video that had stopped already isn't worth one. A teacher keeps it: there is the button to join again. */
export function setPage(page: LivePage | null) { if (!page && dock.video.state === "off" && !dock.at?.canTeach) closeLive(); set({ page }); }
export const setUnread = (unread: number) => { if (dock.unread !== unread) set({ unread }); };
/** Everything on screen that listens is drawn again, so it only hears about real changes: not every time someone speaks. */
export function setVideo(video: LiveVideo) { if (JSON.stringify(video) !== JSON.stringify(dock.video)) set({ video }); }
/**
 * After the page was loaded again, the class this tab was in. That happens with the reload button, but also when the browser had to open
 * a page the ordinary way. Another tab never picks it up, because one person can only be in the video once.
 */
export async function reopenLive() {
  if (dock.at || location.pathname.startsWith("/live/")) return;
  let was: LiveClass | null = null; try { was = JSON.parse(sessionStorage.getItem(KEPT) ?? "null") as LiveClass | null; } catch { /* Nothing to go back to. */ }
  if (!was?.sessionId) return;
  const [nav] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[], held = async () => Boolean((await navigator.locks?.query())?.held?.some((l) => l.name === lockOf(was)));
  // The page before this one may need a moment to let go. If it is still taken after that, this tab is a copy of the one with the class.
  for (let n = 0; await held().catch(() => false); n++) { if (n === 6) return remember(null); await new Promise((ok) => setTimeout(ok, 250)); }
  if (nav?.type !== "reload") {
    const r = await fetch(`/api/live/${was.classId}`).catch(() => null), now = r?.ok ? ((await r.json().catch(() => null)) as { live: boolean; id?: string } | null) : null;
    if ((r && !r.ok && r.status < 500) || (now && (!now.live || now.id !== was.sessionId))) return remember(null);
  }
  if (!dock.at && !location.pathname.startsWith("/live/")) openLive(was);
}

/**
 * While a class is open, a page that can't be fetched is asked for again until it comes. Left alone, Next.js opens it the ordinary way,
 * which closes the page: the screen would no longer be shared, and without internet nothing would open at all. Only pages are asked for
 * twice, never something that is sent.
 */
let keeping = false;
const PAGE_WAIT = [500, 1000, 2000, 3000];
function keepPages() {
  if (keeping) return; keeping = true;
  const ask = window.fetch;
  window.fetch = async (to, how) => {
    const words = dock.at && how?.headers ? new Headers(how.headers) : null;
    if (!words?.has("rsc") || words.has("next-router-prefetch") || (how?.method ?? "GET") !== "GET") return ask(to, how);
    for (let n = 0; ; n++) {
      const r = await ask(to, how).catch((e: unknown) => { if (how?.signal?.aborted || !dock.at) throw e; return null; });
      if (r && (r.status < 502 || r.status > 504 || n > 5 || !dock.at)) return r;
      await new Promise((ok) => setTimeout(ok, PAGE_WAIT[Math.min(n, PAGE_WAIT.length - 1)]));
    }
  };
}

const listen = (tell: () => void) => { ears.add(tell); return () => { ears.delete(tell); }; };
export { listen as onDock };
/** The live class whose video is open in this tab, or nothing. */
export const dockSession = () => dock.at?.sessionId ?? "";
export const useLiveDock = () => useSyncExternalStore(listen, () => dock, () => EMPTY);
export const useLiveVideo = () => useSyncExternalStore(listen, () => dock.video, () => NONE);
/** Whether this browser belongs to someone who records classes. */
export const records = () => { try { return Boolean(dock.at?.records) || localStorage.getItem(RECORDS) !== null; } catch { return false; } };
export const useRecords = () => useSyncExternalStore(listen, records, () => false);
