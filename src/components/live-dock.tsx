"use client";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { closeLive, reopenLive, useLiveDock, useRecords, type LiveClass } from "./live-dock-store";
import { LiveTalk } from "./live-talk";
import { X } from "./icons";
import { cx } from "./ui";

/** The video library is heavy, so it is fetched only inside a class that is live. */
const Opening = () => <div className="grid size-full min-h-16 place-items-center bg-[#101418] px-4 text-white/70">Opening the live screen…</div>;
/** Looks after recordings outside a class too. Nobody but the one who records ever loads it. */
const RecordingTitlePrompt = dynamic(() => import("./recording-title-prompt").then((m) => m.RecordingTitlePrompt), { ssr: false });
const Direct = dynamic(() => import("./live-direct"), { ssr: false, loading: Opening }), Kit = dynamic(() => import("./live-kit"), { ssr: false, loading: Opening });

interface PipApi { requestWindow: (o: { width: number; height: number }) => Promise<Window> }
const pipApi = () => (window as Window & { documentPictureInPicture?: PipApi }).documentPictureInPicture;

/**
 * Holds the video of a live class for the whole site. It is made once and then only moved: into the class's own page, into a small
 * window over any other page, or into a window that floats over other apps. Moving never disconnects, so nobody hears a gap.
 */
export function LiveDock() {
  const { at } = useLiveDock();
  const recorder = useRecords();
  useEffect(() => { void reopenLive(); }, []);
  return (
    <>
      {at && <Docked key={`${at.sessionId}:${at.direct}`} at={at} />}
      {recorder && <RecordingTitlePrompt />}
    </>
  );
}

/** Closing the window that floats over other apps is an answer: it never opens by itself again, until this person floats it again. */
const SHUT = "live-float-shut";
const shut = () => { try { return localStorage.getItem(SHUT) === "1"; } catch { return false; } };
const setShut = (on: boolean) => { try { if (on) localStorage.setItem(SHUT, "1"); else localStorage.removeItem(SHUT); } catch { /* Then it is only not remembered. */ } };

type Corner = `${"top" | "bottom"}-${"left" | "right"}`;
/** Clear of the menu, and on a phone of the bars above and below. */
const PLACE: Record<Corner, string> = {
  "top-left": "top-[calc(4.75rem+env(safe-area-inset-top))] left-3 lg:top-20 lg:left-5", "top-right": "top-[calc(4.75rem+env(safe-area-inset-top))] right-3 lg:top-20 lg:right-5",
  "bottom-left": "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-3 lg:bottom-5 lg:left-5", "bottom-right": "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-3 lg:right-5 lg:bottom-5",
};

function Docked({ at }: { at: LiveClass }) {
  const { slot, page, video } = useLiveDock(), router = useRouter(), path = usePathname(), frame = useRef<HTMLDivElement>(null), shell = useRef<HTMLDivElement>(null);
  const Screen = at.direct ? Direct : Kit;
  const [box] = useState(() => { const el = document.createElement("div"); el.className = "size-full"; return el; });
  const [pip, setPip] = useState<Window | null>(null), [corner, setCorner] = useState<Corner | null>(null), [tucked, setTucked] = useState(false), auto = useRef(false);
  // On the class's own page the bottom right has the chat's Send button and the lab's output.
  const place = corner ?? (page ? "bottom-left" : "bottom-right"), small = Boolean(pip) || !slot;
  // The page has its own switches, so there the small window is only for something to look at.
  const floating = !pip && !slot && (!page || (video.picture && !tucked));

  useLayoutEffect(() => {
    const to = pip?.document.body ?? slot ?? frame.current;
    if (!to || box.parentNode === to) return;
    to.append(box);
    // Browsers pause a video that is lifted out of the page, even for a moment.
    for (const v of box.querySelectorAll("video")) void v.play().catch(() => {});
  }, [box, pip, slot]);
  useEffect(() => () => box.remove(), [box]);
  useEffect(() => {
    if (!pip) return;
    const gone = () => {
      setPip(null);
      // Chrome also closes a window it opened by itself, when this tab is looked at again. That is not the person's cross.
      setTimeout(() => { if (!auto.current || document.hidden) setShut(true); }, 400);
    };
    pip.addEventListener("pagehide", gone);
    return () => { pip.removeEventListener("pagehide", gone); pip.close(); };
  }, [pip]);

  // Nothing from a class may be on screen, or be heard, while a student writes an exam.
  const exam = !at.canTeach && path.endsWith("/take");
  useEffect(() => { if (exam) { closeLive(); toast("You left the live class’s video for your exam."); } }, [exam]);

  const pop = useCallback(async (byItself = false) => {
    const api = pipApi();
    if (!api) { const v = box.querySelector("video"); if (v) await v.requestPictureInPicture?.().catch(() => toast.error("This browser can’t float the video.")); return; }
    try {
      const w = await api.requestWindow({ width: 380, height: 270 }), d = w.document;
      d.documentElement.className = document.documentElement.className; d.documentElement.lang = "en-IN"; d.title = at.name;
      for (const el of document.querySelectorAll("link[rel=stylesheet], style")) d.head.append(el.cloneNode(true));
      Object.assign(d.body.style, { margin: "0", height: "100vh", overflow: "hidden", background: "#101418" });
      auto.current = byItself; if (!byItself) setShut(false);
      setPip(w);
    } catch { /* The browser only allows this right after a tap. */ }
  }, [at.name, box]);
  // Chrome offers this when someone in a call switches to another tab. It is only for a student with something to watch: a teacher
  // switches tabs to show things, and the window would lie on top of them.
  const offer = !at.canTeach && video.picture;
  useEffect(() => {
    const session = navigator.mediaSession, on = "enterpictureinpicture" as MediaSessionAction;
    if (!session || !pipApi()) return;
    try { session.setActionHandler(on, () => { if (offer && !shut()) void pop(true); }); } catch { return; }
    return () => session.setActionHandler(on, null);
  }, [pop, offer]);

  const back = (tab = "") => {
    if (pip) { window.focus(); setPip(null); }
    if (page) page.back(); else router.push(`/live/${at.classId}${tab && `?tab=${tab}`}`);
  };

  /** It follows the finger, then settles in the nearest corner. */
  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    const bar = e.currentTarget, el = shell.current!, x = e.clientX, y = e.clientY;
    if (e.button || (e.target as Element).closest("button, a, select")) return;
    bar.setPointerCapture(e.pointerId);
    const move = (m: PointerEvent) => { el.style.translate = `${m.clientX - x}px ${m.clientY - y}px`; };
    const drop = () => {
      bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", drop); bar.removeEventListener("pointercancel", drop);
      const from = el.getBoundingClientRect(); el.style.translate = "";
      setCorner(`${from.top + from.height / 2 < innerHeight / 2 ? "top" : "bottom"}-${from.left + from.width / 2 < innerWidth / 2 ? "left" : "right"}`);
      requestAnimationFrame(() => { const to = el.getBoundingClientRect(); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) el.animate([{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: "0 0" }], { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }); });
    };
    bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", drop); bar.addEventListener("pointercancel", drop);
  };

  return (
    <>
      <div ref={shell} className={cx("pointer-events-none fixed z-40 flex gap-2 print:hidden", place.startsWith("top") ? "flex-col" : "flex-col-reverse", place.endsWith("left") ? "items-start" : "items-end", PLACE[place])}>
      <section ref={frame} aria-label="Live class" onPointerDown={drag} className={cx("pointer-events-auto relative cursor-grab touch-none overflow-hidden rounded-2xl shadow-[0_12px_40px_rgb(0_0_0/0.28)] ring-1 ring-black/10 select-none active:cursor-grabbing dark:ring-white/15", page ? "w-44 sm:w-64" : "w-80 max-w-[calc(100vw-1.5rem)]", !floating && "hidden")}>
        {/* Over any other page the window has its own cross, which leaves the video. Here the class goes on, only the picture goes. */}
        {page && <button type="button" aria-label="Hide the small picture" title="Hide the small picture" onClick={() => { setTucked(true); toast("Small picture hidden. The class is still on, under Screen."); }} className="absolute top-1.5 right-1.5 z-10 grid size-9 cursor-pointer place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"><X className="size-4" aria-hidden /></button>}
      </section>
      {/* On the class's own page the comments are a tab away. */}
      {at.canTeach && !page && <LiveTalk at={at} open={() => back("discussion")} />}
      </div>
      {pip && slot && createPortal(<div className="grid size-full place-items-center bg-[#101418] px-6 text-center text-white"><div><h2 className="text-xl text-white">The class is in its own window</h2><button type="button" onClick={() => setPip(null)} className="mt-4 min-h-11 cursor-pointer rounded-lg bg-white px-4 font-medium text-[#101418]">Bring it back here</button></div></div>, slot)}
      {createPortal(<Screen at={at} small={small} window={Boolean(pip)} pop={() => void pop()} back={back} />, box)}
    </>
  );
}
