"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { colorLines, type Kind } from "@/lib/code-color";
import type { ReactTask } from "@/lib/data-lab";
import { JS_SANDBOX, newMark, type JsError, type JsLine, type JsMessage } from "@/lib/data-lab/js-run";
import { readJsx, type JsxMistake } from "@/lib/data-lab/jsx";
import { loadReact, reactPage } from "@/lib/data-lab/react-run";
import { CodeArea } from "./code-area";
import { useCodeLook } from "./code-look";
import { RefreshCw } from "./icons";
import { Printed } from "./js-stage";
import { GoalPicture } from "./react-goal";
import { Say } from "./say";
import { Button, cx } from "./ui";

/** One start of the app. `up` is true once it has drawn itself. */
interface Go { mark: string; code: string; page: string; up: boolean; lines: JsLine[]; error: JsError | null }
/** How long after the last key the preview follows. */
const PAUSE = 550;

/**
 * Runs the app again a moment after the typing stops. The new one starts behind the old one and takes its place when it has drawn itself, so
 * the preview never turns white, and a half-written line only puts a note under the app that still works.
 */
export function useLiveApp({ code, css, api, off, onUp }: { code: string; css: string; api?: ReactTask["api"]; /** This room has no React in it. */ off?: boolean; /** The app stands, without a mistake. */ onUp?: (code: string) => void }) {
  const [runs, setRuns] = useState<Go[]>([]), [slip, setSlip] = useState<JsError | null>(null), [lib, setLib] = useState<string | null>(null), [lost, setLost] = useState(false), [turn, setTurn] = useState(0);
  const frames = useRef(new Map<string, HTMLIFrameElement>()), now = useRef({ api, onUp, turn: -1, /** What the app put into its localStorage. It stays from one start to the next, as in a browser. */ kept: {} as Record<string, string> });
  useLayoutEffect(() => { Object.assign(now.current, { api, onUp }); });
  const load = useCallback(() => { setLost(false); loadReact().then(setLib, () => setLost(true)); }, []);
  useEffect(() => { if (!off) loadReact().then(setLib, () => setLost(true)); }, [off]);
  useEffect(() => {
    if (!lib) return;
    // The first start, and one somebody asked for, don't wait.
    const wait = now.current.turn === turn ? PAUSE : 0;
    const timer = setTimeout(() => {
      now.current.turn = turn;
      const read = readJsx(code);
      if ("mistake" in read && read.mistake) return setSlip(read.mistake);
      if (!("js" in read)) return;
      setSlip(null);
      const mark = newMark(), next: Go = { mark, code, page: reactPage({ css, api: now.current.api }, read, lib, { mark, store: now.current.kept }), up: false, lines: [], error: null };
      setRuns((all) => [...all.filter((r) => r.up).slice(-1), next]);
    }, wait);
    return () => clearTimeout(timer);
  }, [code, css, lib, turn]);
  useLayoutEffect(() => {
    const hear = (e: MessageEvent<JsMessage>) => {
      const m = e.data, mark = m?.mark, frame = mark ? frames.current.get(mark) : undefined;
      if (!frame || e.source !== frame.contentWindow) return;
      if (m.store) now.current.kept = m.store;
      setRuns((all) => {
        const at = all.findIndex((r) => r.mark === mark), r = all[at]; if (!r) return all;
        const next: Go = { ...r, up: r.up || Boolean(m.shown), error: m.error ?? r.error, lines: m.clear ? [] : m.line ? [...r.lines, m.line].slice(-220) : r.lines };
        // The new app is there: the old one goes.
        return m.shown ? [next] : all.map((x, i) => (i === at ? next : x));
      });
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);
  const last = runs.at(-1), well = last?.up && !last.error && !slip && last.code === code ? last.mark : "";
  useEffect(() => { if (well) now.current.onUp?.(code); }, [well]); // eslint-disable-line react-hooks/exhaustive-deps -- once for each app that stands
  const hold = useCallback((mark: string, el: HTMLIFrameElement | null) => { if (el) frames.current.set(mark, el); else frames.current.delete(mark); }, []);
  return { runs, last, slip, lost, ready: Boolean(lib), load, hold, /** `clean` also forgets what the app remembered. */ restart: useCallback((clean?: boolean) => { if (clean) now.current.kept = {}; setTurn((n) => n + 1); }, []) };
}
export type LiveApp = ReturnType<typeof useLiveApp>;

const COLOR: Record<Kind, string | undefined> = { word: "text-brand-strong", text: "text-[#0b7050] dark:text-[#6ee7b7]", number: "text-warn", note: "text-muted italic", call: "text-[#0369a1] dark:text-[#7dd3fc]", "": undefined };
const Tabs = ({ label, items, on, pick }: { label: string; items: readonly (readonly [string, string])[]; on: string; pick: (k: string) => void }) => (
  <div role="group" aria-label={label} className="flex rounded-lg bg-sunken p-0.5">{items.map(([k, name]) => <button key={k} type="button" aria-pressed={on === k} onClick={() => pick(k)} className={cx("min-h-10 rounded-md px-3.5 text-sm font-medium transition-colors", on === k ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>{name}</button>)}</div>
);

/** The two files: the component, which is written here, and its styles. In a question the styles are only to read. */
export function ReactFiles({ live, code, onCode, css, onCss, onRun, foot }: { live: LiveApp; code: string; onCode: (v: string) => void; css: string; onCss?: (v: string) => void; onRun: () => void; foot?: ReactNode }) {
  const { dark } = useCodeLook(), [file, setFile] = useState("App.jsx"), paper = cx("bg-surface text-ink", dark && "dark"), slip = live.slip ?? live.last?.error ?? null, line = slip?.line || null;
  return (
    <>
      <div className="flex min-h-12 items-center gap-3 border-b border-line px-2"><Tabs label="File" items={[["App.jsx", "App.jsx"], ["styles.css", "styles.css"]]} on={file} pick={setFile} />{file === "styles.css" && !onCss && <span className="truncate text-sm text-muted">Ready for you, only to read</span>}</div>
      <div className={cx("min-h-0 flex-1", paper)}>
        <CodeArea hidden={file !== "App.jsx"} lang="jsx" file="App.jsx" label="Your component" value={code} onChange={onCode} onRun={onRun} line={line} maxLength={30_000} />
        {file === "styles.css" && (onCss ? <CodeArea file="styles.css" label="Your styles" value={css} onChange={onCss} maxLength={30_000} />
          : <pre tabIndex={0} aria-label="The styles" className="h-full overflow-auto overscroll-contain p-4 font-mono text-[length:var(--code-size,0.875rem)] leading-[1.6]"><code>{colorLines(css, "html", "styles.css").map((l, i) => <span key={i} className="block min-h-[1.6em]">{l.map(([kind, t], j) => <span key={j} className={COLOR[kind]}>{t}</span>)}</span>)}</code></pre>)}
      </div>
      {/* On a phone the app is behind another tab, so a mistake is told here too. */}
      {slip && <div role="status" className="max-h-28 shrink-0 overflow-y-auto border-t border-line py-1.5 lg:hidden"><Slip slip={{ line: slip.line ?? 0, text: slip.text }} /></div>}
      {foot}
    </>
  );
}

const Slip = ({ slip, className }: { slip: JsxMistake; className?: string }) => <p className={cx("px-4 py-1", className)}>{slip.line > 0 && <span className="num mr-2 rounded-md bg-gold-soft px-2 py-0.5 text-sm font-medium text-gold">Line {slip.line}</span>}<Say text={slip.text} /></p>;

/** The app as it is now, and how it should look in the end, on the same spot, so that one press shows the difference. */
export function ReactPreview({ live, goal, css, fresh, children }: { live: LiveApp; goal?: string; css: string; /** Nothing is written yet, so the goal is what there is to see. */ fresh?: boolean; /** Stands above the app. */ children?: ReactNode }) {
  const [view, setView] = useState<string | null>(null), far = Boolean(goal) && (view ?? (fresh ? "goal" : "yours")) === "goal", { runs, last, slip } = live, old = last && !last.up && !last.error, quiet = !slip && !last?.error && !last?.lines.length;
  return (
    <>
      <div className="flex min-h-12 items-center gap-2 border-b border-line px-2">
        {goal ? <Tabs label="What to show" items={[["yours", "Your app"], ["goal", "Goal"]]} on={far ? "goal" : "yours"} pick={setView} /> : <h2 className="px-2 text-base">Your app</h2>}
        {far && <p className="ml-auto pr-2 text-sm text-muted">Only a picture</p>}
        <button type="button" hidden={far} onClick={() => { setView("yours"); live.restart(true); }} aria-label="Start the app again" title="Start the app again" className="ml-auto grid size-11 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink [&[hidden]]:hidden"><RefreshCw aria-hidden className={cx("size-4.5", old && "animate-spin")} /></button>
      </div>
      {children}
      <div className="relative min-h-0 flex-1 bg-white">
        {/* The new app waits behind the old one. An app that broke while it started has nothing to show, so the old one stays. */}
        {runs.map((r, i) => { const top = r.up || runs.length === 1; return <iframe key={r.mark} ref={(el) => live.hold(r.mark, el)} title={top ? "Your app" : "Your next app"} sandbox={JS_SANDBOX} srcDoc={r.page} inert={far || !top} className={cx("absolute inset-0 size-full bg-white", !top && "opacity-0")} style={{ zIndex: i ? 0 : 1 }} />; })}
        {goal && <div role="img" aria-label="The finished app" aria-hidden={!far} className={cx("absolute inset-0 z-10 overflow-y-auto transition-opacity duration-200", far ? "opacity-100" : "pointer-events-none opacity-0")}><GoalPicture html={goal} css={css} className="min-h-full" /></div>}
        {!runs.length && !slip && <div className="absolute inset-0 z-20 grid place-items-center bg-surface p-6 text-center text-muted">{live.lost ? <div><p>React didn’t load. Check your internet.</p><Button variant="secondary" className="mt-3" onClick={live.load}>Try again</Button></div> : <p>Starting React</p>}</div>}
      </div>
      {!quiet && !far && (
        <div role="log" aria-label="Messages" tabIndex={0} className="max-h-[42%] shrink-0 overflow-y-auto overscroll-contain border-t border-line bg-surface py-2 font-mono text-sm leading-relaxed">
          {slip ? <Slip slip={slip} className="font-sans text-base" /> : <Printed lines={last?.lines ?? []} error={last?.error ?? null} />}
        </div>
      )}
    </>
  );
}
