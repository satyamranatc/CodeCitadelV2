"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { livePage, SIZES } from "@/lib/live-page";
import { SANDBOX } from "@/lib/design/measure";
import { Stage } from "./design-stage";
import { Brush, X } from "./icons";
import { Button, cx } from "./ui";

/** Makes the frame as tall as its page. */
function fit(el: HTMLIFrameElement | null, onSize?: (h: number) => void) {
  const doc = el?.contentDocument; if (!el || !doc?.body) return;
  el.style.height = "60px";
  const h = Math.ceil(Math.max(60, doc.documentElement.scrollHeight)); el.style.height = `${h}px`; onSize?.(h);
}
/** The example as a browser shows it. New code goes into the page that's already there, so typing never makes it flash. */
function Frame({ page, fixed, width, style, onSize }: { page: string; fixed?: number; width?: number; style?: CSSProperties; onSize?: (h: number) => void }) {
  const f = useRef<HTMLIFrameElement>(null), [first] = useState(page), shown = useRef(page);
  useEffect(() => {
    const el = f.current, doc = el?.contentDocument; if (!el || !doc?.body || doc.readyState !== "complete" || !doc.body.childNodes.length && shown.current === page) return;
    if (shown.current !== page) { shown.current = page; doc.replaceChild(doc.adoptNode(new DOMParser().parseFromString(page, "text/html").documentElement), doc.documentElement); }
    if (!fixed) fit(el, onSize);
    for (const i of doc.images) if (!i.complete && !fixed) i.addEventListener("load", () => fit(el, onSize), { once: true });
  }, [page, fixed, width, onSize]);
  // Lines break somewhere else when the phone is turned.
  useEffect(() => {
    const el = f.current; if (!el || fixed || width) return;
    let w = el.clientWidth; const o = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; fit(el); } });
    o.observe(el); return () => o.disconnect();
  }, [fixed, width]);
  return <iframe ref={f} srcDoc={first} loading="lazy" onLoad={(e) => { if (!fixed) fit(e.currentTarget, onSize); }} title="What this code shows" sandbox={SANDBOX} className={cx("block max-w-none border-0 bg-white", !fixed && !width && "h-(--phone) sm:h-(--laptop)")} style={{ width: width ?? "100%", ...(fixed && { height: fixed }), ...style }} />;
}

/** An example of HTML and CSS with the page it makes. The reader may change it and sees the page change with every letter. Nothing leaves the browser. */
export function LiveCode({ html, css, made, raw, sizes, fixed, tall = [160, 160], children }: { html: string; css?: string; /** Tailwind already made the CSS, so there is nothing to change here. */ made?: string; /** Without the calm font of the other examples: exactly what a browser does by itself. */ raw?: boolean; /** Can be seen as on a phone, a tablet and a laptop. */ sizes?: boolean; /** This height, however long the page is. */ fixed?: number; /** Its height on a phone and on a laptop, so that nothing jumps while it loads. */ tall?: [number, number]; /** The code in colour. */ children: ReactNode }) {
  const id = useId(), [open, setOpen] = useState(false), [h, setH] = useState(html), [c, setC] = useState(css ?? ""), [width, setWidth] = useState(SIZES[0]![1]), [high, setHigh] = useState(tall[0]), page = livePage(h, made ?? c, raw), changed = h !== html || c !== (css ?? "");
  const field = (name: string, value: string, set: (v: string) => void) => <div className="min-w-0"><label htmlFor={`${id}${name}`} className="pl-1 text-base font-medium">{name}</label><textarea id={`${id}${name}`} value={value} onChange={(e) => set(e.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" rows={Math.min(18, Math.max(3, value.split("\n").length + 1))} className="field mt-1.5 resize-y overflow-x-auto font-mono text-base leading-[1.7] sm:text-[0.9375rem]" /></div>;
  return (
    <div className="min-w-0 space-y-3">
      {open ? <div className="space-y-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">{field("HTML", h, setH)}{css !== undefined && field("CSS", c, setC)}</div> : children}
      <div className="overflow-hidden rounded-2xl border border-line">
        <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line bg-surface py-1 pr-1.5 pl-4 sm:pl-5">
          <span className="text-sm font-medium text-muted">The browser shows</span>
          {sizes && <div role="group" aria-label="Size of the screen" className="flex gap-1">{SIZES.map(([name, w]) => <button key={w} type="button" aria-pressed={w === width} onClick={() => setWidth(w)} className={cx("min-h-9 cursor-pointer rounded-full px-3 text-sm font-medium", w === width ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken")}>{name}</button>)}</div>}
        </div>
        {sizes ? <div className="bg-sunken p-3 sm:p-4"><Stage width={width} height={fixed ?? high}><Frame page={page} fixed={fixed} width={width} onSize={setHigh} /></Stage></div> : <Frame page={page} fixed={fixed} style={{ "--phone": `${tall[0]}px`, "--laptop": `${tall[1]}px` } as CSSProperties} />}
      </div>
      {made === undefined && <div className="flex flex-wrap gap-2">
        {open ? <Button size="sm" variant="quiet" onClick={() => setOpen(false)}><X aria-hidden />Close</Button> : <Button size="sm" variant="secondary" onClick={() => setOpen(true)}><Brush aria-hidden />Change it yourself</Button>}
        {changed && <Button size="sm" variant="quiet" onClick={() => { setH(html); setC(css ?? ""); }}>Start over</Button>}
      </div>}
    </div>
  );
}
