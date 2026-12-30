"use client";
import { useState } from "react";
import type { Topic } from "@/lib/dsa/types";
import { learnDsa } from "@/server/actions/dsa";
import { useAction } from "../client";
import { Check, X } from "../icons";
import { cx, Panel } from "../ui";

/** Two short questions. Both right, and the topic gets its tick. */
export function DsaQuiz({ topic, quiz, known }: { topic: string; quiz: Topic["quiz"]; known: boolean }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => quiz.map(() => null)), [saved, setSaved] = useState(known), { pending, run } = useAction();
  const pick = (q: number, o: number) => {
    const next = picked.map((x, i) => (i === q ? o : x)); setPicked(next);
    if (!saved && next.every((x, i) => x === quiz[i]!.right)) run(() => learnDsa({ topic, answers: next }), () => setSaved(true));
  };
  return (
    <div className="space-y-4">
      <ol className="grid grid-cols-1 gap-4 lg:grid-cols-2">{quiz.map((q, i) => { const mine = picked[i] ?? null, right = mine === q.right; return (
        <li key={q.q}><Panel className="h-full p-4 sm:p-5"><p id={`q${i}`} className="font-semibold">{q.q}</p>
          <div role="group" aria-labelledby={`q${i}`} className="mt-3 space-y-2">{q.options.map((o, j) => { const on = mine === j; return <button key={o} type="button" aria-pressed={on} disabled={right || pending} onClick={() => pick(i, j)} className={cx("flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition-colors", !on ? "border-line enabled:hover:border-brand" : right ? "border-brand bg-brand-soft text-brand-strong" : "border-danger bg-danger-soft text-danger")}>{o}{on && (right ? <Check filled aria-label="Right" className="size-5 shrink-0" /> : <X aria-label="Not this one" className="size-5 shrink-0" />)}</button>; })}</div>
          <p aria-live="polite" className="mt-3 min-h-[3em] text-muted">{mine === null ? "" : right ? q.why : "Not this one. Have another look, and try again."}</p>
        </Panel></li>); })}</ol>
      {saved && <p role="status" className="flex items-center gap-2 font-medium text-brand-strong"><Check filled aria-hidden className="size-5" />You know this one. It is ticked on your list.</p>}
    </div>
  );
}
