import { useEffect, useRef, useState } from "react";
import type { Signal } from "@/lib/exam-core";

type Report = (type: Signal, durationMs?: number, detail?: string) => void;
const isEditor = (t: EventTarget | null) => t instanceof HTMLTextAreaElement;

/**
 * Watches for things a teacher would want to know about. These are signals, not proof: nothing
 * here decides that a student cheated, and some exits (a phone call, an alert) are innocent.
 */
export function useProctor({ on, strict, report, ownText }: { on: boolean; strict: boolean; report: Report; ownText: (text: string) => boolean }) {
  const [fullscreen, setFullscreen] = useState(true);
  const live = useRef({ report, ownText });
  useEffect(() => { live.current = { report, ownText }; });

  useEffect(() => {
    if (!on) return;
    let awaySince = 0, offlineSince = 0, blurTimer: ReturnType<typeof setTimeout> | undefined;
    const send: Report = (...a) => live.current.report(...a);
    const canFull = document.fullscreenEnabled; // iPhones can't, so it is never required there
    let wasFull = Boolean(document.fullscreenElement);
    const initial = setTimeout(() => setFullscreen(!canFull || Boolean(document.fullscreenElement)));

    const back = () => {
      clearTimeout(blurTimer);
      if (!awaySince || document.hidden) return;
      send("returned", Date.now() - awaySince);
      awaySince = 0;
    };
    const visibility = () => {
      if (!document.hidden) return back();
      clearTimeout(blurTimer);
      if (!awaySince) { awaySince = Date.now(); send("tab_hidden"); }
    };
    // A tab switch also blurs the window. Wait a moment so it isn't counted twice.
    const blur = () => { blurTimer = setTimeout(() => { if (!document.hidden && !document.hasFocus() && !awaySince) { awaySince = Date.now(); send("window_blur"); } }, 400); };
    const full = () => {
      const now = Boolean(document.fullscreenElement);
      setFullscreen(!canFull || now);
      if (wasFull && !now) send("fullscreen_exit");
      wasFull = now;
    };
    const copy = (e: ClipboardEvent) => {
      if (strict) { e.preventDefault(); e.stopPropagation(); }
      // Moving your own code around is normal editing; copying the question is not.
      if (!isEditor(e.target) || strict) send("copy", 0, String(getSelection() ?? "").slice(0, 80));
    };
    const paste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text") ?? "";
      if (strict) { e.preventDefault(); e.stopPropagation(); }
      else if (!text.trim() || live.current.ownText(text)) return;
      send("paste", 0, `${text.length} characters: ${text.slice(0, 120)}`);
    };
    const drop = (e: DragEvent) => { if (strict) { e.preventDefault(); e.stopPropagation(); } };
    const menu = (e: Event) => { if (strict) e.preventDefault(); };
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      // Saving out of habit while writing code says nothing about a student. The answer saves by itself.
      if (mod && k === "s" && isEditor(e.target)) return e.preventDefault();
      const blocked = k === "f12" || (mod && ["p", "s", "u"].includes(k)) || (mod && (e.shiftKey || e.altKey) && ["i", "j", "c"].includes(k));
      if (blocked) { e.preventDefault(); send("shortcut", 0, [mod && "Ctrl/Cmd", e.shiftKey && "Shift", e.altKey && "Alt", e.key.toUpperCase()].filter(Boolean).join(" + ")); }
    };
    const offline = () => { offlineSince = Date.now(); };
    const online = () => { if (offlineSince) send("offline", Date.now() - offlineSince); offlineSince = 0; };

    // Asked first, before an editor gets to handle a paste by itself.
    const doc: [string, EventListener][] = [["visibilitychange", visibility], ["fullscreenchange", full], ["copy", copy as EventListener], ["cut", copy as EventListener], ["paste", paste as EventListener], ["drop", drop as EventListener], ["contextmenu", menu], ["keydown", key as EventListener]];
    const win: [string, EventListener][] = [["blur", blur], ["focus", back], ["offline", offline], ["online", online]];
    doc.forEach(([n, f]) => document.addEventListener(n, f, true)); win.forEach(([n, f]) => window.addEventListener(n, f));
    return () => { clearTimeout(blurTimer); clearTimeout(initial); doc.forEach(([n, f]) => document.removeEventListener(n, f, true)); win.forEach(([n, f]) => window.removeEventListener(n, f)); };
  }, [on, strict]);
  return fullscreen;
}
