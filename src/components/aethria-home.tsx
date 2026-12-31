"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { dayKey } from "@/lib/format";
import { useCall } from "./aethria-call";
import { isNeeded } from "./aethria-walk";
import { useLiveDock } from "./live-dock-store";
import { FRESH, mayRoam, nextVisit, type Memory } from "@/lib/roam";

/** The companion itself, fetched only when it is really about to come out. */
const Roams = dynamic(() => import("./aethria-roams"), { ssr: false });
/** Somebody wrote her name with an @. */
const Called = dynamic(() => import("./aethria-called"), { ssr: false });
const KEY = "aethria-roams";
export const recall = (): Memory => { try { return { ...FRESH, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Memory>) }; } catch { return FRESH; } };
export const remember = (m: Memory) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* It forgets, that is all. */ } };

const typing = (el: EventTarget | null) => el instanceof Element && Boolean(el.closest("input, textarea, select, [contenteditable='true'], .monaco-editor"));
/** Somebody is busy with something that matters more: a window, a form, a video, a live class, or marking words to copy. */
export const isBusy = () => document.hidden || isHere() || typing(document.activeElement) || Boolean(document.querySelector("[role='dialog'], [role='alertdialog'], [role='menu'], [aria-busy='true']")) || [...document.querySelectorAll<HTMLMediaElement>("video, audio")].some((v) => !v.paused && !v.muted) || Boolean(getSelection()?.toString());

/** On the landing page Aethria already stands on the notes card and on its stage. While one of those is in view, no other comes out. */
const isHere = () => [...document.querySelectorAll("[data-resident]")].some((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && el.checkVisibility({ visibilityProperty: true }); });
/** Waits for a quiet moment, then lets Aethria out of the logo. Until then this is one timer. Typing "aethria" anywhere calls it. */
export function AethriaHome() {
  const path = usePathname(), { at: live } = useLiveDock(), call = useCall(), [out, setOut] = useState<string | null>(null);
  useEffect(() => {
    if (live || !mayRoam(path) || matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let timer = 0, touched = Date.now(), spelled = "";
    const used = () => { touched = Date.now(); };
    const plan = () => { const ms = nextVisit(recall(), Date.now(), dayKey(new Date()), Math.random()); if (ms !== null) timer = window.setTimeout(ask, ms); };
    // Never in the middle of a scroll, a click or a sentence. It asks again a little later.
    const ask = () => { if (isBusy() || isNeeded() || Date.now() - touched < 2500) timer = window.setTimeout(ask, 4000 + Math.random() * 4000); else setOut(path); };
    const call = (e: KeyboardEvent) => { used(); if (typing(e.target) || e.key.length !== 1) return; spelled = (spelled + e.key.toLowerCase()).slice(-7); if (spelled === "aethria") { spelled = ""; clearTimeout(timer); setOut(path); } };
    if (!out) plan();
    const quiet = { passive: true } as const;
    addEventListener("scroll", used, quiet); addEventListener("pointerdown", used, quiet); addEventListener("keydown", call);
    return () => { clearTimeout(timer); removeEventListener("scroll", used); removeEventListener("pointerdown", used); removeEventListener("keydown", call); };
  }, [path, out, live]);
  // Called by name she comes at once, on every page, also for people who asked for less motion: then she just stands there.
  if (call) return <Called call={call} />;
  // A new page sends it home at once.
  return out === path && !live && <Roams path={path} onHome={() => setOut(null)} />;
}
