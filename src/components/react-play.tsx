"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CodeLookButton } from "./code-look-button";
import { FocusButton } from "./focus";
import { ArrowLeft, RefreshCw } from "./icons";
import Link from "./link";
import { ReactFiles, ReactPreview, useLiveApp } from "./react-bench";
import { useStudyTime } from "./study-time";
import { Button, cx } from "./ui";

const CODE = `import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="card">
      <h1>{count}</h1>
      <button onClick={() => setCount(count + 1)}>One more</button>
    </div>
  );
}`;
const CSS = `body {
  background: #e8f1ff;
}

.card {
  width: 100%;
  max-width: 320px;
  padding: 40px 24px;
  border-radius: 28px;
  background: #ffffff;
  text-align: center;
}

.card h1 {
  margin-bottom: 20px;
  font-size: 88px;
  color: #1d4ed8;
}
`;
interface Work { code: string; css: string }
const KEY = "cc-react-play", FIRST: Work = { code: CODE, css: CSS };
const text = (v: unknown): v is string => typeof v === "string";
/** A private window may refuse to remember anything. Then it starts new each time. */
function kept(): Work { try { const w = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Work> | null; return w && text(w.code) && text(w.css) ? { code: w.code, css: w.css } : FIRST; } catch { return FIRST; } }

/** An empty React project to try things in. It has no marks, and it stays in this browser. */
export function ReactPlay() {
  const [work, setWork] = useState<Work | null>(null);
  // The server doesn't know what this browser remembers, so it is read after the first paint.
  useEffect(() => { const t = setTimeout(() => setWork(kept()), 0); return () => clearTimeout(t); }, []);
  return work ? <Room first={work} /> : <div data-workspace="fit" className="h-[calc(100dvh-10.5rem-var(--strip,0rem))] lg:h-[calc(100dvh-2rem-var(--strip,0rem))]" />;
}
function Room({ first }: { first: Work }) {
  const [work, setWork] = useState(first), [side, setSide] = useState<"code" | "app">("code");
  useStudyTime("javascript");
  const live = useLiveApp(work);
  const change = (next: Work) => { setWork(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* nothing to remember it in */ } };
  function reset() { const old = work; change(FIRST); live.restart(true); toast("Back to the first app", { action: { label: "Undo", onClick: () => change(old) } }); }
  return (
    <div data-workspace="fit" className="flex h-[calc(100dvh-10.5rem-var(--strip,0rem))] min-h-[30rem] flex-col lg:h-[calc(100dvh-2rem-var(--strip,0rem))]">
      <header className="mb-3 flex items-center gap-2 sm:gap-3">
        <Link href="/react" aria-label="All levels" title="All levels" className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink max-lg:hidden"><ArrowLeft className="size-5" aria-hidden /></Link>
        <div className="min-w-0 flex-1"><h1 className="truncate text-lg sm:text-xl">React playground</h1><p className="truncate text-sm text-muted">No marks. It stays in this browser.</p></div>
        <CodeLookButton className="max-sm:hidden" /><FocusButton /><Button variant="secondary" onClick={reset}><RefreshCw aria-hidden /><span className="max-sm:sr-only">Start new</span></Button>
      </header>
      <div role="group" aria-label="Show" className="mb-3 flex rounded-xl bg-sunken p-1 lg:hidden">{([["code", "Code"], ["app", "App"]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className={cx("min-h-11 flex-1 rounded-lg font-medium transition-colors", side === k ? "bg-surface text-ink shadow-sm" : "text-muted")}>{label}</button>)}</div>
      <div className="flex min-h-0 flex-1 gap-4">
        <section aria-label="Your code" className={cx("min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:flex", side === "code" ? "flex" : "hidden")}><ReactFiles live={live} code={work.code} onCode={(code) => change({ ...work, code })} css={work.css} onCss={(css) => change({ ...work, css })} onRun={() => { setSide("app"); live.restart(); }} /></section>
        <section aria-label="Your app" className={cx("isolate min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:flex", side === "app" ? "flex" : "hidden")}><ReactPreview live={live} css={work.css} /></section>
      </div>
    </div>
  );
}
