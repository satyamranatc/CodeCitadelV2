"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";

const FROM = /^https:\/\/www\.youtube(-nocookie)?\.com$/;
interface Told { time: number; length: number; state: number | null }

/**
 * A YouTube video in our own frame. The player is asked, by message, how far it has got, so no script of YouTube's runs on
 * our page. If it never answers, the video still plays and the lesson is ticked by hand.
 */
export function CoursePlayer({ video, title, start = 0, onTime, onDone, onLength }: { video: string; title: string; start?: number; /** Every few seconds, and when it stops. */ onTime?: (sec: number) => void; onDone?: () => void; onLength?: (sec: number) => void }) {
  const frame = useRef<HTMLIFrameElement>(null), [from] = useState(start);
  const said = useRef({ time: 0, length: 0, saved: 0, done: false, told: false });
  const hear = useEffectEvent(({ time, length, state }: Told) => {
    const s = said.current; if (length) s.length = length; s.time = time || s.time;
    if (s.length && !s.told) { s.told = true; onLength?.(s.length); }
    if (!s.done && s.length > 0 && (state === 0 || s.time >= s.length * 0.92)) { s.done = true; onDone?.(); return; }
    if (!s.done && s.time > 3 && (Math.abs(s.time - s.saved) >= 20 || (state === 2 && s.time !== s.saved))) { s.saved = s.time; onTime?.(s.time); }
  });
  useEffect(() => {
    const el = frame.current; if (!el) return;
    let heard = false, tries = 0;
    const hello = () => el.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "lesson", channel: "widget" }), "https://www.youtube-nocookie.com");
    const ask = setInterval(() => { if (heard || ++tries > 40) clearInterval(ask); else hello(); }, 500);
    const on = (e: MessageEvent) => {
      if (!FROM.test(e.origin) || e.source !== el.contentWindow || typeof e.data !== "string") return;
      let d: { event?: string; info?: { currentTime?: number; duration?: number; playerState?: number } | null }; try { d = JSON.parse(e.data); } catch { return; }
      heard = true;
      if ((d.event === "infoDelivery" || d.event === "initialDelivery") && d.info && typeof d.info === "object") hear({ time: Number(d.info.currentTime) || 0, length: Number(d.info.duration) || 0, state: typeof d.info.playerState === "number" ? d.info.playerState : null });
    };
    window.addEventListener("message", on);
    return () => { clearInterval(ask); window.removeEventListener("message", on); };
  }, [video]);
  return (
    <div className="aspect-video overflow-hidden rounded-2xl bg-black shadow-[0_24px_60px_-30px_rgb(15_23_42/0.55)] max-sm:-mx-4 max-sm:rounded-none">
      <iframe ref={frame} title={title} src={`https://www.youtube-nocookie.com/embed/${video}?enablejsapi=1&rel=0&playsinline=1&iv_load_policy=3${from > 5 ? `&start=${Math.floor(from)}` : ""}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="size-full border-0" />
    </div>
  );
}
