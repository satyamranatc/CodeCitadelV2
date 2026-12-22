"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { Rect } from "@/lib/design/compare";
import { pageOf, SANDBOX } from "@/lib/design/measure";
import { cx } from "./ui";

/** The room an element has, and the height of the box it scrolls in, as they change. */
function useRoom(ref: RefObject<HTMLElement | null>) {
  const [room, setRoom] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current, box = el?.parentElement; if (!el || !box) return;
    const o = new ResizeObserver(() => setRoom((r) => (r.w === el.clientWidth && r.h === box.clientHeight ? r : { w: el.clientWidth, h: box.clientHeight })));
    o.observe(el); o.observe(box);
    return () => o.disconnect();
  }, [ref]);
  return room;
}

/** Makes a frame as tall as its page. It goes back to the design's own height first, so a page that got shorter shrinks again. */
function fitPage(el: HTMLIFrameElement | null, height: number, onSize?: (h: number) => void) {
  const doc = el?.contentDocument;
  if (!el || !doc?.body) return;
  el.style.height = `${height}px`;
  const h = Math.max(height, doc.documentElement.scrollHeight); el.style.height = `${h}px`; onSize?.(h);
}
/** A page in a frame. New code is put into the page that's already there, so typing never makes it flash white. */
export function Page({ html, css, width, height, title, onSize, className }: { html: string; css: string; width: number; height: number; title: string; onSize?: (h: number) => void; className?: string }) {
  const f = useRef<HTMLIFrameElement>(null), [first] = useState(() => pageOf(html, css));
  useEffect(() => {
    const el = f.current, doc = el?.contentDocument;
    if (!doc?.body || doc.readyState !== "complete") return;
    const page = new DOMParser().parseFromString(pageOf(html, css), "text/html");
    doc.replaceChild(doc.adoptNode(page.documentElement), doc.documentElement);
    fitPage(el, height, onSize);
    for (const i of doc.images) if (!i.complete) i.addEventListener("load", () => fitPage(el, height, onSize), { once: true });
  }, [html, css, width, height, onSize]);
  return <iframe ref={f} srcDoc={first} onLoad={(e) => fitPage(e.currentTarget, height, onSize)} title={title} sandbox={SANDBOX} tabIndex={-1} className={cx("block max-w-none border-0 bg-white", className)} style={{ width, height }} />;
}

/** How large a page is drawn: as wide as fits and never above its real size, all of it at once, or exactly its real size, to scroll around in. */
export type Zoom = "wide" | "all" | "real";
/** Draws a page of any width in the room there is. `children` are drawn on top, in the page's own pixels. */
export function Stage({ width, height, children, className, zoom = "wide", onScale }: { width: number; height: number; children: ReactNode; className?: string; zoom?: Zoom; onScale?: (scale: number) => void }) {
  const box = useRef<HTMLDivElement>(null), room = useRoom(box), scale = !room.w ? 0 : zoom === "real" ? 1 : Math.min(1, room.w / width, zoom === "all" && room.h ? Math.max(room.h / height, Math.min(0.6, room.w / width)) : 1);
  useEffect(() => { if (scale) onScale?.(scale); }, [scale, onScale]);
  return <div ref={box} className={cx("w-full", zoom !== "real" && "overflow-hidden", className)} style={{ height: scale ? height * scale : undefined, aspectRatio: scale ? undefined : `${width} / ${height}` }}><div className="relative mx-auto" style={{ width: width * scale, height: height * scale }}><div className={cx("absolute top-0 left-0 origin-top-left", !scale && "invisible")} style={{ width, height, transform: `scale(${scale || 1})`, "--px": `${1 / (scale || 1)}px` } as CSSProperties}>{children}</div></div></div>;
}
/** A picture of a design for the list. */
export const Thumb = ({ html, css, width, height }: { html: string; css: string; width: number; height: number }) => <div aria-hidden className="pointer-events-none aspect-[16/10] overflow-hidden bg-white"><Stage width={width} height={Math.max(height, Math.round(width * 0.625))}><Page html={html} css={css} width={width} height={Math.max(height, Math.round(width * 0.625))} title="" /></Stage></div>;

/** A frame around something on the page, with the same thickness however small the page is drawn. */
const seek = (el: HTMLElement | null) => el?.scrollIntoView({ block: "center" });
export const Outline = ({ at, tone = "brand", label, show }: { at: Rect; tone?: "brand" | "danger"; label?: string; /** Scrolls to it. */ show?: boolean }) => <span aria-hidden ref={show ? seek : undefined} className="pointer-events-none absolute z-10" style={{ left: at.x, top: at.y, width: at.w, height: at.h, outline: `calc(var(--px) * 2) solid ${tone === "brand" ? "#ec4899" : "#e11d48"}`, background: "rgb(236 72 153 / 0.12)" }}>{label && <span className="absolute bottom-full left-0 font-sans whitespace-nowrap text-white" style={{ background: "#be185d", fontSize: "calc(var(--px) * 12)", lineHeight: 1.5, padding: "0 calc(var(--px) * 5)" }}>{label}</span>}</span>;
