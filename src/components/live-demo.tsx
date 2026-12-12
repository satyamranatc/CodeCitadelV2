"use client";
import { useState } from "react";
import { Button, cx, LiveDot } from "./ui";

const OPTIONS = [
  { id: "A", text: "[1, 2, 3]", votes: 9 }, { id: "B", text: "[1, 2, 3, 4]", votes: 14 },
  { id: "C", text: "[4]", votes: 2 }, { id: "D", text: "It raises an error", votes: 5 },
];
/** A real question from week one of Python. Answering it is the quickest way to explain the product. */
export function LiveDemo() {
  const [pick, setPick] = useState<string | null>(null);
  const total = OPTIONS.reduce((s, o) => s + o.votes, 1);
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3 text-[0.9375rem]">
        <span className="flex items-center gap-2 font-medium text-danger"><LiveDot />Try a live question</span><span className="text-muted">Python, lists</span>
      </div>
      <p className="mt-4 text-xl font-medium">What does this print?</p>
      <pre className="code-block mt-3">{"a = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)"}</pre>
      <div className="mt-4 space-y-2" role="group" aria-label="Options">
        {OPTIONS.map((o) => {
          const share = Math.round(((o.votes + (pick === o.id ? 1 : 0)) / total) * 100), right = o.id === "B";
          return (
            <button key={o.id} disabled={pick !== null} onClick={() => setPick(o.id)} className={cx("relative flex min-h-12 w-full items-center gap-3 overflow-hidden rounded-lg border px-3 text-left transition-colors disabled:cursor-default", pick === null ? "border-line-strong hover:border-brand hover:bg-brand-soft" : right ? "border-brand" : pick === o.id ? "border-danger" : "border-line")}>
              {pick !== null && <span aria-hidden className={cx("absolute inset-y-0 left-0 transition-[width] duration-500 ease-out", right ? "bg-brand-soft" : "bg-sunken")} style={{ width: `${share}%` }} />}
              <span className="relative w-4 font-semibold">{o.id}</span><span className="relative font-mono text-[0.9375rem]">{o.text}</span>
              {pick !== null && <span className="num relative ml-auto font-medium">{share}%</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-4 min-h-18" aria-live="polite">
        {pick === null ? <p className="text-muted">Pick an answer to see how a sample class voted.</p> : (
          <div className="flex items-start justify-between gap-4">
            <p><strong className="font-semibold">{pick === "B" ? "Correct." : "Not quite, it's B."}</strong> <code className="font-mono text-sm">b = a</code> copies the reference, not the list. Both names point to the same list, so the 4 shows up in both.</p>
            <Button variant="quiet" size="sm" onClick={() => setPick(null)}>Reset</Button>
          </div>
        )}
      </div>
    </div>
  );
}
