import { useEffect, useEffectEvent, useRef, useState } from "react";
import { address, follow, type Told, type VideoProps } from "./video.shared";

/** Only for previewing the app in a browser while developing. */
export function Video({ video, title, start = 0, onTime, onDone }: VideoProps) {
  const frame = useRef<HTMLIFrameElement>(null), [src] = useState(() => address(video, start)), time = useEffectEvent((s: number) => onTime?.(s)), done = useEffectEvent(() => onDone?.());
  useEffect(() => {
    const tell = follow({ onTime: (s) => time(s), onDone: () => done() }), ask = setInterval(() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "lesson", channel: "widget" }), "*"), 1000);
    const on = (e: MessageEvent) => { if (e.source !== frame.current?.contentWindow || typeof e.data !== "string") return; const i = (JSON.parse(e.data) as { info?: { currentTime?: number; duration?: number; playerState?: number } }).info; if (i && typeof i === "object") { clearInterval(ask); tell({ time: i.currentTime ?? 0, length: i.duration ?? 0, state: i.playerState ?? null } satisfies Told); } };
    window.addEventListener("message", on); return () => { clearInterval(ask); window.removeEventListener("message", on); };
  }, []);
  return <iframe ref={frame} src={src} title={title} allow="autoplay; encrypted-media; fullscreen" style={{ border: 0, width: "100%", aspectRatio: "16 / 9", background: "#000" }} />;
}
