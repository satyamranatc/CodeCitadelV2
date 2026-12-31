"use client";
import { useEffect, useState } from "react";
import { mixed, QUOTES } from "@/lib/quotes";
import { warmFor, type Quiz } from "@/lib/warm-up";
import { QuoteLine } from "./quote-line";
import { Button, cx } from "./ui";

const LINE_MS = 12_000;
export const shuffled = <T,>(list: readonly T[]) => { const all = [...list]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j]!, all[i]!]; } return all; };

/** One small question after another. Nothing is marked or saved. */
export function QuickQuiz({ quizzes, title }: { quizzes: Quiz[]; title?: string }) {
  const [at, setAt] = useState(0), [picked, setPicked] = useState(-1), [right, setRight] = useState(0);
  const quiz = quizzes[at % quizzes.length]!, answered = picked >= 0, good = picked === quiz.right, score = at + Number(answered) > 0 && <p className="num rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand-strong">{right} right</p>;
  return (
    <>
      {(title || score) && <div className="mb-4 flex items-center justify-between gap-3">{title ? <h2 className="text-lg!">{title}</h2> : <span />}{score}</div>}
      <p className="text-lg font-medium">{quiz.q}</p>
      {quiz.code && <pre className="code-block mt-3">{quiz.code}</pre>}
      <div role="group" aria-label="Options" className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">{quiz.options.map((o, i) => { const is = answered && i === quiz.right, wrong = i === picked && !good; return (
        <button key={o} type="button" disabled={answered} onClick={() => { setPicked(i); if (i === quiz.right) setRight((n) => n + 1); }} className={cx("min-h-12 cursor-pointer rounded-2xl border px-4 py-2 text-left font-medium break-words transition-[background-color,border-color,scale] active:scale-98 disabled:cursor-default", is ? "border-brand bg-brand-soft text-brand-strong" : wrong ? "border-danger bg-danger-soft text-danger" : answered ? "border-line text-muted" : "border-line hover:border-brand hover:bg-brand-soft")}>{o}</button>); })}</div>
      <div role="status" className="mt-4 flex min-h-16 flex-wrap items-center justify-between gap-3">{answered && <><p className="min-w-0 flex-1 basis-56"><strong className="font-semibold">{good ? "Yes! 🎉" : "Not quite."}</strong> <span className="text-muted">{quiz.why}</span></p><Button onClick={() => { setAt(at + 1); setPicked(-1); }}>Next one</Button></>}</div>
    </>
  );
}

/** Quotes, facts and small quizzes about the subject, until the teacher starts. Drawn only in the browser, because the order is different each time. */
export function WarmUp({ subject }: { subject: string }) {
  const [set] = useState(() => { const w = warmFor(subject); return { lines: mixed(shuffled(QUOTES), shuffled(w.facts)), quizzes: shuffled(w.quizzes) }; }), [at, setAt] = useState(0), line = set.lines[at % set.lines.length]!;
  useEffect(() => { const t = setInterval(() => setAt((n) => n + 1), LINE_MS); return () => clearInterval(t); }, []);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section aria-label="Quick quiz" className="rounded-3xl border border-line bg-surface p-5 sm:p-6"><QuickQuiz quizzes={set.quizzes} title="Warm up while you wait" /></section>
      <section aria-label="Quotes and facts" className="flex flex-col rounded-3xl bg-brand-soft p-5 sm:p-6">
        <h2 className="text-lg! text-brand-strong">{"quote" in line ? "Something to think about" : "Did you know?"}</h2>
        <div key={at} className="my-auto animate-[fade_500ms_ease-out] py-5 motion-reduce:animate-none">{"quote" in line ? <QuoteLine quote={line.quote} /> : <p className="text-lg leading-relaxed">{line.fact}</p>}</div>
        <Button variant="secondary" className="self-start" onClick={() => setAt(at + 1)}>Another one</Button>
      </section>
    </div>
  );
}
