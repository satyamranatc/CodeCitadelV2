"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { JS_SANDBOX, type JsError, type JsLine, type JsMessage } from "@/lib/data-lab/js-run";
import { cx } from "./ui";

export interface JsPlay { mark: string; page: string; /** False for the page as it is before anything ran. */ ran: boolean }
const LOOK: Record<JsLine["kind"], string> = { log: "", warn: "bg-gold-soft text-gold", error: "bg-danger-soft text-danger", note: "text-muted" };

/** What the code printed, and the mistake that stopped it. */
export const Printed = ({ lines, error }: { lines: JsLine[]; error: JsError | null }) => (
  <>{lines.map((l, i) => <p key={i} className={cx("min-h-[1.6em] px-4 py-0.5 break-words whitespace-pre-wrap", LOOK[l.kind])}>{l.text}</p>)}
    {error && <p role="alert" className={cx("px-4 py-1.5 break-words whitespace-pre-wrap", LOOK.error)}>{error.text}{error.line > 0 && <span className="block font-sans">Look at line {error.line}.</span>}</p>}</>
);

/**
 * One run of somebody's JavaScript: the page it works on, and what it printed. The page is a sandboxed frame with an origin of its own,
 * so the code can't reach CodeCitadel. Give it a `key` of the run's mark, so that every run starts from nothing.
 */
export function JsStage({ play, page, onStore }: { play: JsPlay; /** Whether there is a page to look at. */ page: boolean; /** What the code put into its localStorage. It has to stay the same function. */ onStore: (kept: Record<string, string>) => void }) {
  const frame = useRef<HTMLIFrameElement>(null), [lines, setLines] = useState<JsLine[]>([]), [error, setError] = useState<JsError | null>(null);
  // Before the first paint, so not even the first message is missed.
  useLayoutEffect(() => {
    const hear = (e: MessageEvent<JsMessage>) => {
      const m = e.data;
      if (!frame.current || e.source !== frame.current.contentWindow || m?.mark !== play.mark) return;
      if (m.line) setLines((now) => [...now, m.line!].slice(-220));
      if (m.clear) setLines([]);
      if (m.error) setError(m.error);
      if (m.store) onStore(m.store);
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [play.mark, onStore]);
  const quiet = !lines.length && !error;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* Without a page the frame still lies here, unseen: browsers slow down the timers of a frame that isn't on the screen. */}
      <iframe ref={frame} title={page ? "Your page" : "Where your code runs"} sandbox={JS_SANDBOX} srcDoc={play.page} {...(!page && { "aria-hidden": true, tabIndex: -1 })} className={page ? "min-h-0 w-full flex-1 bg-white" : "pointer-events-none absolute inset-0 -z-10 size-full opacity-0"} />
      {(!page || !quiet) && (
        <div role="log" aria-label="Console" tabIndex={0} className={cx("overflow-y-auto overscroll-contain font-mono text-sm leading-relaxed", page ? "max-h-[45%] shrink-0 border-t border-line bg-surface py-2" : "min-h-0 flex-1 py-3")}>
          <Printed lines={lines} error={error} />
          {quiet && <p className="px-4 font-sans text-base text-muted">{play.ran ? <>It ran and printed nothing. Use <code className="font-mono text-ink">console.log()</code> to see a value.</> : <>Press Run to see what your code prints<span className="max-lg:hidden">, or use Ctrl and Enter</span>.</>}</p>}
        </div>
      )}
    </div>
  );
}
