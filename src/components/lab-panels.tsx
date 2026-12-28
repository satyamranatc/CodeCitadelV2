"use client";
import { tidy, type CheckRow } from "@/lib/checks";
import { fmtAgo, fmtDateTime, plural } from "@/lib/format";
import { PARTS, type Review } from "@/lib/review";
import type { Problem } from "@/server/labs";
import { ArrowRight, Check, Play } from "./icons";
import { Score, TestResults } from "./test-results";
import { Button, cx, Meter, Ring } from "./ui";

const SHELL = "overflow-y-auto rounded-2xl border border-line bg-surface p-5 max-sm:absolute max-sm:inset-0 max-sm:z-10 sm:w-80 sm:shrink-0 xl:w-[26rem]";
export interface Found { rows: CheckRow[]; passed: number; total: number; marks: number | null; given: boolean }
const Example = ({ label, text }: { label: string; text: string }) => <div><dt className="text-sm text-muted">{label}</dt><dd><pre className="overflow-x-auto font-mono text-sm">{tidy(text)}</pre></dd></div>;
export const Busy = ({ children }: { children: React.ReactNode }) => <p role="status" className="mb-5 flex items-center gap-3 rounded-xl bg-sunken p-4"><span aria-hidden className="size-5 shrink-0 animate-spin rounded-full border-2 border-line-strong border-t-brand" />{children}</p>;

/** A teacher's problem: the score first once there is one, then the question it belongs to. */
export function ProblemPanel({ p, lang, found, grade, checking, ready, onTurnIn, className }: { p: Problem; lang: string; found: Found | null; grade: number | null; checking: string; ready: boolean; onTurnIn: () => void; className?: string }) {
  const shown = p.tests.filter((t) => !t.hidden), hidden = p.tests.length - shown.length, lower = found && !found.given && grade !== null && found.marks !== null && found.marks < grade;
  return (
    <section aria-label="Problem" className={cx(SHELL, className)}>
      <div aria-live="polite">
        {checking ? <Busy>Running your program against {plural(p.tests.length, "test")}</Busy> : found ? <div className="mb-6 space-y-4 border-b border-line pb-6">
          <Score passed={found.passed} total={found.total} marks={found.marks} points={p.points} note={found.given ? "Turned in and marked." : p.closed ? "Just for practice." : "Not turned in yet."} />
          {!p.closed && !found.given && <div><Button className="w-full" disabled={!ready} onClick={onTurnIn}>{lower ? "Turn in anyway" : "Turn in"}</Button>{lower ? <p className="mt-2 text-sm text-warn">You already have {grade}. Turning this in would lower it to {found.marks}.</p> : found.passed < found.total && <p className="mt-2 text-sm text-muted">You can turn it in now and improve it later.</p>}</div>}
          <TestResults fresh rows={found.rows} />
        </div> : grade !== null && p.points ? <div className="mb-6 flex items-center gap-4 border-b border-line pb-6"><Ring value={(grade / p.points) * 100} className="size-20"><strong className="block text-xl leading-none font-semibold">{grade}</strong><span className="text-xs text-muted">of {p.points}</span></Ring><div><h2 className="text-xl">Your marks</h2><p className="text-muted">{p.closed ? "This problem has closed." : "Improve it and turn it in again."}</p></div></div> : null}
      </div>
      <p className="text-sm text-muted">{[p.points && plural(p.points, "point"), p.due && `due ${fmtDateTime(p.due)}`].filter(Boolean).join(", ")}</p>
      {p.closed && <p className="mt-2 rounded-xl bg-warn-soft p-3 text-warn">This closed on {fmtDateTime(p.due!)}. You can still practise.</p>}
      {p.text && <p className="prose-text mt-2">{p.text}</p>}
      <div className="mt-5 space-y-3">{shown.map((t, i) => <div key={i} className="rounded-xl bg-sunken p-3.5"><h3 className="text-base">Example {i + 1}</h3><dl className="mt-1.5 space-y-2">{t.input.trim() && <Example label="Given" text={t.input} />}<Example label="Should print" text={t.output} /></dl></div>)}</div>
      <p className="mt-4 text-sm text-muted">{hidden > 0 && `${plural(hidden, "more test")} ${hidden === 1 ? "is" : "are"} hidden. `}{lang === "python" ? "Print only the answer. Words inside input() are fine." : "Print only the answer, without words like “Enter a number”."}</p>
    </section>
  );
}

/** Points out of 10, what is good, and the one thing to fix first. */
export function ReviewBody({ review }: { review: Review }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4"><Ring key={review.at} value={review.points * 10} className="size-20"><strong className="block text-xl leading-none font-semibold">{review.points}</strong><span className="text-xs text-muted">of 10</span></Ring><div><h2 className="text-xl">{review.points >= 9 ? "Excellent work" : review.points >= 7 ? "Good, nearly there" : review.points >= 4 ? "A good start" : "Keep going"}</h2><p className="text-sm text-muted">Checked {fmtAgo(review.at)}</p></div></div>
      <ul className="space-y-3">{review.parts.map((p) => { const [name, max] = PARTS[p.part]; return <li key={p.part}><span className="mb-1 flex justify-between gap-3"><span>{name}</span><span className="num text-muted"><span className="font-semibold text-ink">{p.points}</span> of {max}</span></span><Meter value={(p.points / max) * 100} tone={p.points >= max * 0.6 ? "brand" : "gold"} label={`${name}: ${p.points} of ${max}`} /></li>; })}</ul>
      {review.good.length > 0 && <ul className="space-y-2 border-t border-line pt-4">{review.good.map((g) => <li key={g} className="flex gap-2.5"><Check aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />{g}</li>)}</ul>}
      {review.fix && <div className="rounded-xl bg-warn-soft p-4"><h3 className="text-base text-warn">Fix this first{review.fix.line && `, line ${review.fix.line}`}</h3><p className="mt-1">{review.fix.text}</p></div>}
      {review.next && <p className="flex gap-2.5"><ArrowRight aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" /><span><span className="font-medium">Try next. </span>{review.next}</span></p>}
      <p className="text-sm text-muted">AI wrote this from your code and what it printed, so it can be wrong. These points are for practice only.</p>
    </div>
  );
}
/** A class task or a program of their own: no tests exist for these, so this is a practice check. */
export function ReviewPanel({ task, review, checking, className }: { task: string; review: Review | null; checking: string; className?: string }) {
  return (
    <section aria-label="Task and check" className={cx(SHELL, className)}>
      {task && <div className="mb-6 rounded-xl bg-brand-soft p-4"><h2 className="text-base text-brand-strong">Your task</h2><p className="prose-text mt-1">{task}</p></div>}
      <div aria-live="polite">
        {checking ? <Busy>Running and reading your program. It takes a few seconds.</Busy> : review ? <ReviewBody review={review} /> : <div className="text-center"><Play filled aria-hidden className="mx-auto mb-3 size-8 text-brand-mid" /><p className="text-muted">Write your program and run it. Then press Check to get points out of 10 and one thing to improve.</p></div>}
      </div>
    </section>
  );
}
