"use client";
import { useState, type ReactNode } from "react";
import { fmtDate } from "@/lib/format";
import { cx } from "./ui";

const Tip = ({ at, children }: { at: number; children: ReactNode }) => <span role="status" className="pointer-events-none absolute -top-2 z-10 w-max max-w-56 -translate-y-full rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm shadow-lg" style={{ left: `${at}%`, transform: `translate(${-at}%, -100%)` }}>{children}</span>;
const Grid = ({ marks, most }: { marks: number[]; most: number }) => <>{marks.map((m) => <span key={m} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(m / most) * 100}%` }}><span className="num absolute -left-8 w-6 -translate-y-1/2 text-right text-xs text-muted">{m}</span></span>)}</>;

/** Marks out of 10 for each question, in the order they were asked. */
export function QuestionChart({ turns }: { turns: { topic: string; score: number; followUp: boolean }[] }) {
  const [on, setOn] = useState<number | null>(null), seen = on === null ? null : turns[on];
  return (
    <div className="pt-2 pl-8"><div className="relative h-44" onMouseLeave={() => setOn(null)}><Grid marks={[0, 5, 10]} most={10} />
      <ol className="absolute inset-0 flex justify-around gap-0.5">{turns.map((t, i) => (
        <li key={i} className="flex h-full min-w-0 flex-1 justify-center"><a href={`#q${i + 1}`} aria-label={`Question ${i + 1}, ${t.topic}: ${t.score} of 10`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} className="flex h-full w-full items-end justify-center"><span className={cx("w-full max-w-6 rounded-t bg-brand transition-opacity", on !== null && on !== i && "opacity-40")} style={{ height: `max(${t.score * 10}%, 3px)` }} /></a></li>
      ))}</ol>
      {seen && on !== null && <Tip at={((on + 0.5) / turns.length) * 100}><span className="num block font-semibold">{seen.score} of 10</span><span className="block text-muted first-letter:uppercase">{seen.topic}{seen.followUp && ", follow-up"}</span></Tip>}</div>
      <div aria-hidden className="mt-2 flex justify-around gap-0.5">{turns.map((_, i) => <span key={i} className="num flex-1 text-center text-xs text-muted">{i + 1}</span>)}</div>
    </div>
  );
}

export interface Past { id: string; role: string; level: string; lang: string; at: string; overall: number }
/** Overall score from one interview to the next, oldest first. */
export function ProgressChart({ rows, now }: { rows: Past[]; now?: string }) {
  const [on, setOn] = useState<number | null>(null), x = (i: number) => (rows.length === 1 ? 50 : (i / (rows.length - 1)) * 100), seen = on === null ? null : rows[on];
  return (
    <div className="pt-2 pr-3 pl-8"><div className="relative h-44" onMouseMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setOn(Math.max(0, Math.min(rows.length - 1, Math.round(((e.clientX - b.left) / b.width) * (rows.length - 1))))); }} onMouseLeave={() => setOn(null)}><Grid marks={[0, 50, 100]} most={100} />
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible"><polyline points={rows.map((r, i) => `${x(i)},${100 - r.overall}`).join(" ")} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
      {on !== null && <span aria-hidden className="absolute inset-y-0 w-px bg-line-strong" style={{ left: `${x(on)}%` }} />}
      <ol>{rows.map((r, i) => <li key={r.id}><a href={`/career/interview/${r.id}`} aria-label={`${fmtDate(r.at)}, ${r.role}, ${r.level}: ${r.overall} of 100`} aria-current={r.id === now ? "true" : undefined} onFocus={() => setOn(i)} onBlur={() => setOn(null)} className="absolute grid size-7 -translate-x-1/2 translate-y-1/2 place-items-center" style={{ left: `${x(i)}%`, bottom: `${r.overall}%` }}><span className={cx("rounded-full bg-brand ring-2 ring-surface", r.id === now || on === i ? "size-3.5" : "size-2.5")} /></a></li>)}</ol>
      {seen && on !== null && <Tip at={x(on)}><span className="num block font-semibold">{seen.overall} of 100</span><span className="block text-muted">{seen.role}</span><span className="block text-muted">{seen.level}, {seen.lang}, {fmtDate(seen.at)}</span></Tip>}</div>
      <p aria-hidden className="mt-2 flex justify-between gap-3 text-xs text-muted"><span>{fmtDate(rows[0]!.at)}</span>{rows.length > 1 && <span>{fmtDate(rows.at(-1)!.at)}</span>}</p>
    </div>
  );
}
