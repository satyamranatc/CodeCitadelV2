"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { Rect } from "@/lib/design/compare";
import { pageOf, SANDBOX } from "@/lib/design/measure";
import { cx } from "./ui";

/** The width of an element as it changes. */
function useWidth(ref: RefObject<HTMLElement | null>) {
  const [w, setW] = useState(0);
  useEffect(() => { const el = ref.current; if (!el) return; const o = new ResizeObserver(([e]) => setW(e!.contentRect.width)); o.observe(el); return () => o.disconnect(); }, [ref]);
  return w;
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

/** Draws a page of any width to fit the room there is. `children` are drawn on top, in the page's own pixels. */
export function Stage({ width, height, children, className, half }: { width: number; height: number; children: ReactNode; className?: string; /** Leaves room for a second one below it on a wide screen, so both are in view. */ half?: boolean }) {
  const box = useRef<HTMLDivElement>(null), room = useWidth(box), max = half && room && window.innerWidth >= 1024 ? Math.max(170, (window.innerHeight - 440) / 2) : 0, scale = room ? Math.min(1, room / width, max ? max / height : 1) : 0;
  return <div ref={box} className={cx("w-full overflow-hidden", className)} style={{ height: scale ? height * scale : undefined, aspectRatio: scale ? undefined : `${width} / ${height}` }}><div className="relative mx-auto" style={{ width: width * scale, height: height * scale }}><div className={cx("absolute top-0 left-0 origin-top-left", !scale && "invisible")} style={{ width, height, transform: `scale(${scale || 1})`, "--px": `${1 / (scale || 1)}px` } as CSSProperties}>{children}</div></div></div>;
}
/** A picture of a design for the list. */
export const Thumb = ({ html, css, width, height }: { html: string; css: string; width: number; height: number }) => <div aria-hidden className="pointer-events-none aspect-[16/10] overflow-hidden bg-white"><Stage width={width} height={Math.max(height, Math.round(width * 0.625))}><Page html={html} css={css} width={width} height={Math.max(height, Math.round(width * 0.625))} title="" /></Stage></div>;

/** A frame around something on the page, with the same thickness however small the page is drawn. */
export const Outline = ({ at, tone = "brand", label }: { at: Rect; tone?: "brand" | "danger"; label?: string }) => <span aria-hidden className="pointer-events-none absolute z-10" style={{ left: at.x, top: at.y, width: at.w, height: at.h, outline: `calc(var(--px) * 2) solid ${tone === "brand" ? "#ec4899" : "#e11d48"}`, background: "rgb(236 72 153 / 0.12)" }}>{label && <span className="absolute bottom-full left-0 font-sans whitespace-nowrap text-white" style={{ background: "#be185d", fontSize: "calc(var(--px) * 12)", lineHeight: 1.5, padding: "0 calc(var(--px) * 5)" }}>{label}</span>}</span>;
