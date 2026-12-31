"use client";
import { useEffect, useRef, useState } from "react";
import { REACT_CSS } from "@/lib/data-lab/react-run";
import { Stage } from "./design-stage";
import { cx } from "./ui";

/** The picture is a page inside our page, so what a question calls `body` is the box around it. */
const inBox = (css: string) => css.replace(/(^|[}\s,])body(?=[\s,.:{])/g, "$1.cc-page");
const STILL = ":host{display:block;height:100%}.cc-page{position:relative;min-height:100%;contain:paint}*,::before,::after{animation:none!important;transition:none!important}";

/**
 * How a finished app looks. It is the HTML its model answer left behind, so nothing runs here. It stands behind a shadow root: its styles
 * don't touch CodeCitadel, and ours don't touch it.
 */
export function GoalPicture({ html, css, card, className }: { html: string; css: string; /** For the list: a small app stands in the middle, and a tall one gets a little smaller, so that more of it can be seen. */ card?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    (el.shadowRoot ?? el.attachShadow({ mode: "open" })).innerHTML = `<style>${REACT_CSS}${card ? ":where(#root){justify-content:center;min-height:400px}" : ""}${inBox(css)}${STILL}</style><div class="cc-page"><div id="root">${html}</div></div>`;
    const root = el.shadowRoot!.getElementById("root")!, tall = card ? root.scrollHeight : 0;
    if (tall > 400) root.style.zoom = String(Math.max(0.72, 400 / tall));
  }, [html, css, card]);
  return <div ref={box} inert className={className} />;
}

/** The same, small, for the list. It is only drawn when it comes near the screen, because one page can hold sixty of them. */
export function GoalThumb({ html, css, className }: { html: string; css: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); o.disconnect(); } }, { rootMargin: "400px" });
    if (box.current) o.observe(box.current);
    return () => o.disconnect();
  }, []);
  return <div ref={box} aria-hidden className={cx("pointer-events-none aspect-[9/10] overflow-hidden bg-sunken select-none", className)}>{near && <Stage width={360} height={400}><GoalPicture card html={html} css={css} className="size-full" /></Stage>}</div>;
}
