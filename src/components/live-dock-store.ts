"use client";
import { useSyncExternalStore } from "react";

/** The live class someone is in. Each session is its own class: Tuesday's never opens in Monday's window. */
export interface LiveClass { classId: string; sessionId: string; name: string; canTeach: boolean; me: string; /** Started this class, so everybody watches this person first. */ host: boolean; /** Sent from browser to browser, with no video company in between. */ direct: boolean; /** May record the class. Only the Architect, for now. */ records?: boolean }
/** What the rest of the site may want to know about the video. Lists are user ids; hands are in the order they went up. */
export interface LiveVideo { state: "connecting" | "on" | "again" | "off"; mic: boolean; hand: boolean; hands: string[]; mics: string[]; /** Somebody else's screen or camera can be seen. */ picture: boolean; /** It is their screen. */ wide: boolean }
export interface LivePage { back: () => void; chat: () => void; told: () => void }
interface Dock { at: LiveClass | null; /** Where the class's own page has room for the video. Without one it floats. */ slot: HTMLElement | null; page: LivePage | null; video: LiveVideo; /** Messages that came in while the chat was out of sight. */ unread: number }

const NONE: LiveVideo = { state: "connecting", mic: false, hand: false, hands: [], mics: [], picture: false, wide: false }, EMPTY: Dock = { at: null, slot: null, page: null, video: NONE, unread: 0 }, KEPT = "live-class";
let dock = EMPTY;
const ears = new Set<() => void>();
const set = (next: Partial<Dock>) => { dock = { ...dock, ...next }; for (const tell of [...ears]) tell(); };
const remember = (at: LiveClass | null) => { try { if (at) sessionStorage.setItem(KEPT, JSON.stringify(at)); else sessionStorage.removeItem(KEPT); } catch { /* Only a reload would miss it. */ } };

/** The switches, for buttons outside the video itself. The video fills them in while it is open. */
export const liveDo: { mic: () => void; hand: () => void; lower: (id: string) => void; mute: (id?: string) => void } = { mic: () => {}, hand: () => {}, lower: () => {}, mute: () => {} };

/** Starts the video of a class, or changes nothing when it is on already. */
export function openLive(at: LiveClass) {
  // A class that moves from LiveKit to direct is the same class, opened again.
  if (dock.at?.sessionId === at.sessionId && dock.at.direct === at.direct) return;
  remember(at); set({ at, video: NONE });
}
export function closeLive() { if (dock.at) { remember(null); set({ at: null, video: NONE }); } }
export const setSlot = (slot: HTMLElement | null) => { if (dock.slot !== slot) set({ slot }); };
/** The class's page has gone, but the class goes on in a small window. A video that had stopped already isn't worth one. */
export function setPage(page: LivePage | null) { if (!page && dock.video.state === "off") closeLive(); set({ page }); }
export const setUnread = (unread: number) => { if (dock.unread !== unread) set({ unread }); };
/** Everything on screen that listens is drawn again, so it only hears about real changes: not every time someone speaks. */
export function setVideo(video: LiveVideo) { if (JSON.stringify(video) !== JSON.stringify(dock.video)) set({ video }); }
/** After a reload, the class this tab was in. Another tab never picks it up, because one person can only be in the video once. */
export function reopenLive() {
  const [nav] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (dock.at || nav?.type !== "reload" || location.pathname.startsWith("/live/")) return;
  try { const was = JSON.parse(sessionStorage.getItem(KEPT) ?? "null") as LiveClass | null; if (was?.sessionId) openLive(was); } catch { /* Nothing to go back to. */ }
}

const listen = (tell: () => void) => { ears.add(tell); return () => { ears.delete(tell); }; };
export { listen as onDock };
/** The live class whose video is open in this tab, or nothing. */
export const dockSession = () => dock.at?.sessionId ?? "";
export const useLiveDock = () => useSyncExternalStore(listen, () => dock, () => EMPTY);
export const useLiveVideo = () => useSyncExternalStore(listen, () => dock.video, () => NONE);
