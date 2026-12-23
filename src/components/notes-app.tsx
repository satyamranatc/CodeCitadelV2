"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { appPage } from "@/lib/live-page";
import { RefreshCw } from "./icons";
import { Button } from "./ui";

/** React as text, loaded once for all examples of a page, and only when the first one comes near the screen. */
let react: Promise<string> | undefined;
const loadReact = () => (react ??= fetch("/react-live.js").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); }).catch((e) => { react = undefined; throw e; }));

/** A React example that really runs. Its frame has an origin of its own: it can't read our page, cookies or storage, and it can load nothing. */
export function LiveApp({ js, css, tall, children }: { js: string; css?: string; /** Its height on a phone and on a laptop, so that nothing jumps while it loads. */ tall: [number, number]; /** The code in colour. */ children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null), [near, setNear] = useState(false), [code, setCode] = useState<string>(), [failed, setFailed] = useState(false), [round, setRound] = useState(0), [high, setHigh] = useState<number>();
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); o.disconnect(); } }, { rootMargin: "500px" }); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (!near || code || failed) return; let on = true; loadReact().then((c) => on && setCode(c), () => on && setFailed(true)); return () => { on = false; }; }, [near, code, failed]);
  // Only this frame may say how tall it is, and only within reason. It never gets smaller while somebody uses it, or the text below would jump.
  useEffect(() => { const hear = (e: MessageEvent) => { const t: unknown = e.source === frame.current?.contentWindow && e.source ? e.data?.tall : 0; if (typeof t === "number" && t > 0) setHigh((h) => Math.min(1600, Math.max(h ?? 0, t))); }; window.addEventListener("message", hear); return () => window.removeEventListener("message", hear); }, []);
  return (
    <div className="min-w-0 space-y-3">
      {children}
      <div ref={box} className="overflow-hidden rounded-2xl border border-line">
        <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line bg-surface py-1 pr-1.5 pl-4 sm:pl-5">
          <span className="text-sm font-medium text-muted">Try it here</span>
          <Button size="sm" variant="quiet" disabled={!code} onClick={() => { setHigh(undefined); setRound((r) => r + 1); }}><RefreshCw aria-hidden />Start again</Button>
        </div>
        <div className="h-(--phone) bg-white sm:h-(--laptop)" style={{ "--phone": `${tall[0]}px`, "--laptop": `${tall[1]}px`, ...(high && { height: high }) } as CSSProperties}>
          {code && <iframe key={round} ref={frame} srcDoc={appPage(js, css, code)} title="The example, running" sandbox="allow-scripts allow-forms" className="block h-full w-full border-0" />}
          {failed && <div className="p-4 text-gray-700"><p>The example couldn’t load.</p><button type="button" className="mt-2 min-h-11 cursor-pointer font-medium underline" onClick={() => setFailed(false)}>Try again</button></div>}
        </div>
      </div>
    </div>
  );
}
