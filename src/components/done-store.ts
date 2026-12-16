"use client";
import { useSyncExternalStore } from "react";

type Done = Record<string, boolean>;
/** Ticks kept in this browser under one name, and the same on every open tab. Nothing is sent to the server. */
export function doneStore(key: string) {
  const heard = new Set<() => void>(), EMPTY: Done = {};
  let raw: string | null = null, last: Done = EMPTY;
  const read = () => {
    let now: string | null = null; try { now = localStorage.getItem(key); } catch { /* private window */ }
    if (now !== raw) { raw = now; try { last = (JSON.parse(now ?? "{}") as Done | null) ?? EMPTY; } catch { last = EMPTY; } }
    return last;
  };
  const listen = (f: () => void) => { const other = (e: StorageEvent) => { if (e.key === key) f(); }; heard.add(f); window.addEventListener("storage", other); return () => { heard.delete(f); window.removeEventListener("storage", other); }; };
  const toggle = (id: string) => { const now = read(); try { localStorage.setItem(key, JSON.stringify({ ...now, [id]: !now[id] })); } catch { /* private window */ } heard.forEach((f) => f()); };
  return () => [useSyncExternalStore(listen, read, () => EMPTY), toggle] as const;
}
