import type { Result } from "./action";

/**
 * Notifications in this browser, while CodeCitadel is closed. What the browser remembers: who turned them on, and when the site
 * last heard that it is still in use. At a shared computer the next person starts with them off.
 */
const KEPT = "cc-browser-news", LATER = "cc-browser-news-later", DAY = 86_400_000;
interface Kept { user: string; /** Empty after signing out: the same person gets them back by signing in. */ endpoint: string; at: number }
const read = (name: string) => { try { return localStorage.getItem(name); } catch { return null; } };
const write = (name: string, what: string | null) => { try { if (what === null) localStorage.removeItem(name); else localStorage.setItem(name, what); } catch { /* private window */ } };
const kept = () => { try { return JSON.parse(read(KEPT) ?? "null") as Kept | null; } catch { return null; } };

const watchers = new Set<() => void>(), changed = () => watchers.forEach((f) => f());
/** Also when someone comes back from the browser's own settings. */
export function watchNews(f: () => void) { watchers.add(f); document.addEventListener("visibilitychange", f); return () => { watchers.delete(f); document.removeEventListener("visibilitychange", f); }; }

/** "wait" while the page is still waking up, "no" where a browser can't, and "home" on an iPhone, where only a site on the Home Screen may. */
export type NewsState = "wait" | "no" | "home" | "blocked" | "off" | "on";
export function newsState(user: string): NewsState {
  // The desktop app is a browser inside, but no maker carries anything to it.
  if (/Electron\//.test(navigator.userAgent)) return "no";
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return apple && !matchMedia("(display-mode: standalone)").matches ? "home" : "no";
  }
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" && kept()?.user === user ? "on" : "off";
}

const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const sameKey = (a: ArrayBuffer | null | undefined, key: string) => { const x = a && new Uint8Array(a), y = bytes(key); return Boolean(x) && x!.length === y.length && y.every((v, i) => v === x![i]); };
const post = (body: object, keepalive = false) => fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive });

async function join(user: string, key: string) {
  const worker = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }); await navigator.serviceWorker.ready;
  let sub = await worker.pushManager.getSubscription();
  // Made for a key the site no longer has: nothing we send would arrive.
  if (sub && !sameKey(sub.options.applicationServerKey, key)) { await sub.unsubscribe(); sub = null; }
  sub ??= await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  const endpoint = sub.endpoint, r = await post({ on: true, endpoint, keys: sub.toJSON().keys });
  if (!r.ok) throw new Error(String(r.status));
  write(KEPT, JSON.stringify({ user, endpoint, at: Date.now() } satisfies Kept)); return worker;
}
async function forgetHere() { await (await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription())?.unsubscribe(); }

/** Only from a press: browsers ignore the question otherwise. */
export async function turnOn(user: string, key: string): Promise<Result> {
  const said = await Notification.requestPermission();
  if (said !== "granted") { changed(); return { ok: false, message: said === "denied" ? "This browser is set to block them. Settings on CodeCitadel says how to change that." : "Notifications are still off." }; }
  try {
    // The first time, the browser asks its maker for an address. That takes a few seconds, and now and then no answer ever comes.
    const worker = await Promise.race([join(user, key), new Promise<never>((_, no) => setTimeout(() => no(new Error("slow")), 30_000))]); changed();
    await worker.showNotification("Notifications are on", { body: "News from CodeCitadel will look like this.", icon: "/icon-192.png", tag: "hello" }).catch(() => {});
    return { ok: true, message: "Notifications are on" };
  } catch { return { ok: false, message: "This browser didn't turn them on. Check your connection and try again." }; }
}
export async function turnOff(): Promise<Result> {
  const k = kept(); write(KEPT, null);
  await Promise.allSettled([k?.endpoint ? post({ on: false, endpoint: k.endpoint }) : null, forgetHere()]);
  changed(); return { ok: true, message: "Notifications are off" };
}
/** An open page tells the site once a day that this browser is still in use. Whoever used it before stops being told things here. */
export async function stillHere(user: string, key: string) {
  const k = kept();
  try {
    if (k?.endpoint && k.user !== user) { write(KEPT, null); if ("serviceWorker" in navigator) await forgetHere(); }
    else if (newsState(user) === "on" && Date.now() - k!.at > DAY) await join(user, key);
  } catch { /* The next page tries again. */ }
}
/** As someone signs out. The request goes on while the page is left. */
export function quietBrowser() {
  const k = kept(); if (!k?.endpoint) return;
  void post({ on: false, endpoint: k.endpoint }, true).catch(() => {}); write(KEPT, JSON.stringify({ ...k, endpoint: "", at: 0 }));
}
/** "Not now" is an answer for a month. */
export const askLater = () => write(LATER, String(Date.now()));
export const mayAsk = (user: string) => newsState(user) === "off" && Date.now() - Number(read(LATER) ?? 0) > 30 * DAY;
