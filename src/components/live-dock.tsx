"use client";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { closeLive, reopenLive, useLiveDock, type LiveClass } from "./live-dock-store";
import { cx } from "./ui";

/** The video library is heavy, so it is fetched only inside a class that is live. */
const Opening = () => <div className="grid size-full min-h-16 place-items-center bg-[#101418] px-4 text-white/70">Opening the live screen…</div>;
const Direct = dynamic(() => import("./live-direct"), { ssr: false, loading: Opening }), Kit = dynamic(() => import("./live-kit"), { ssr: false, loading: Opening });

interface PipApi { requestWindow: (o: { width: number; height: number }) => Promise<Window> }
const pipApi = () => (window as Window & { documentPictureInPicture?: PipApi }).documentPictureInPicture;

/**
 * Holds the video of a live class for the whole site. It is made once and then only moved: into the class's own page, into a small
 * window over any other page, or into a window that floats over other apps. Moving never disconnects, so nobody hears a gap.
 */
export function LiveDock() {
  const { at } = useLiveDock();
  useEffect(reopenLive, []);
  return at && <Docked key={at.sessionId} at={at} />;
}

type Corner = `${"top" | "bottom"}-${"left" | "right"}`;
/** Clear of the menu, and on a phone of the bars above and below. */
const PLACE: Record<Corner, string> = {
  "top-left": "top-[calc(4.75rem+env(safe-area-inset-top))] left-3 lg:top-20 lg:left-5", "top-right": "top-[calc(4.75rem+env(safe-area-inset-top))] right-3 lg:top-20 lg:right-5",
  "bottom-left": "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-3 lg:bottom-5 lg:left-5", "bottom-right": "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-3 lg:right-5 lg:bottom-5",
};

function Docked({ at }: { at: LiveClass }) {
  const { slot, page, video } = useLiveDock(), router = useRouter(), path = usePathname(), frame = useRef<HTMLDivElement>(null);
  const Screen = at.direct ? Direct : Kit;
  const [box] = useState(() => { const el = document.createElement("div"); el.className = "size-full"; return el; });
  const [pip, setPip] = useState<Window | null>(null), [corner, setCorner] = useState<Corner | null>(null);
  // On the class's own page the bottom right has the chat's Send button and the lab's output.
  const place = corner ?? (page ? "bottom-left" : "bottom-right"), small = Boolean(pip) || !slot;
  // The page has its own switches, so there the small window is only for something to look at.
  const floating = !pip && !slot && (!page || video.picture);

  useLayoutEffect(() => {
    const to = pip?.document.body ?? slot ?? frame.current;
    if (!to || box.parentNode === to) return;
    to.append(box);
    // Browsers pause a video that is lifted out of the page, even for a moment.
    for (const v of box.querySelectorAll("video")) void v.play().catch(() => {});
  }, [box, pip, slot]);
  useEffect(() => () => box.remove(), [box]);
  useEffect(() => () => pip?.close(), [pip]);

  // Nothing from a class may be on screen, or be heard, while a student writes an exam.
  const exam = !at.canTeach && path.endsWith("/take");
  useEffect(() => { if (exam) { closeLive(); toast("You left the live class’s video for your exam."); } }, [exam]);

  const pop = useCallback(async () => {
    const api = pipApi();
    if (!api) { const v = box.querySelector("video"); if (v) await v.requestPictureInPicture?.().catch(() => toast.error("This browser can’t float the video.")); return; }
    try {
      const w = await api.requestWindow({ width: 380, height: 270 }), d = w.document;
      d.documentElement.className = document.documentElement.className; d.documentElement.lang = "en-IN"; d.title = at.name;
      for (const el of document.querySelectorAll("link[rel=stylesheet], style")) d.head.append(el.cloneNode(true));
      Object.assign(d.body.style, { margin: "0", height: "100vh", overflow: "hidden", background: "#101418" });
      w.addEventListener("pagehide", () => setPip(null)); setPip(w);
    } catch { /* The browser only allows this right after a tap. */ }
  }, [at.name, box]);
  // Chrome opens the window by itself when someone in a call switches to another tab.
  useEffect(() => {
    const session = navigator.mediaSession, on = "enterpictureinpicture" as MediaSessionAction;
    if (!session || !pipApi()) return;
    try { session.setActionHandler(on, () => void pop()); } catch { return; }
    return () => session.setActionHandler(on, null);
  }, [pop]);

  const back = (tab = "") => {
    if (pip) { window.focus(); pip.close(); setPip(null); }
    if (page) page.back(); else router.push(`/live/${at.classId}${tab && `?tab=${tab}`}`);
  };

  /** It follows the finger, then settles in the nearest corner. */
  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget, x = e.clientX, y = e.clientY;
    if (e.button || (e.target as Element).closest("button, a, select")) return;
    el.setPointerCapture(e.pointerId);
    const move = (m: PointerEvent) => { el.style.translate = `${m.clientX - x}px ${m.clientY - y}px`; };
    const drop = () => {
      el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", drop); el.removeEventListener("pointercancel", drop);
      const from = el.getBoundingClientRect(); el.style.translate = "";
      setCorner(`${from.top + from.height / 2 < innerHeight / 2 ? "top" : "bottom"}-${from.left + from.width / 2 < innerWidth / 2 ? "left" : "right"}`);
      requestAnimationFrame(() => { const to = el.getBoundingClientRect(); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) el.animate([{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: "0 0" }], { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }); });
    };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", drop); el.addEventListener("pointercancel", drop);
  };

  return (
    <>
      <section ref={frame} aria-label="Live class" onPointerDown={drag} className={cx("fixed z-40 cursor-grab touch-none overflow-hidden rounded-2xl shadow-[0_12px_40px_rgb(0_0_0/0.28)] ring-1 ring-black/10 select-none active:cursor-grabbing dark:ring-white/15 print:hidden", page ? "w-44 sm:w-64" : "w-80 max-w-[calc(100vw-1.5rem)]", PLACE[place], !floating && "hidden")} />
      {pip && slot && createPortal(<div className="grid size-full place-items-center bg-[#101418] px-6 text-center text-white"><div><h2 className="text-xl text-white">The class is in its own window</h2><button type="button" onClick={() => { pip.close(); setPip(null); }} className="mt-4 min-h-11 cursor-pointer rounded-lg bg-white px-4 font-medium text-[#101418]">Bring it back here</button></div></div>, slot)}
      {createPortal(<Screen at={at} small={small} window={Boolean(pip)} pop={pop} back={back} />, box)}
    </>
  );
}
