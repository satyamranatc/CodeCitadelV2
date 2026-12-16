"use client";
import { useState, type ReactNode } from "react";
import { Check, X } from "./icons";
import { cx, Panel } from "./ui";

/** How an answer went. `given` is for an exam whose answers aren't open yet: it says only that something was written. */
export type Kind = "right" | "part" | "wrong" | "skipped" | "marking" | "given";
const LOOK: Record<Kind, { name: string; box: string; line: string }> = {
  right: { name: "Right", box: "bg-brand text-on-brand", line: "stroke-brand" },
  part: { name: "Partly right", box: "bg-gold-mark text-[#1f1300]", line: "stroke-gold-mark" },
  wrong: { name: "Wrong", box: "bg-danger-soft text-danger", line: "stroke-danger" },
  skipped: { name: "Skipped", box: "bg-sunken text-muted", line: "stroke-line-strong" },
  marking: { name: "Being marked", box: "bg-warn-soft text-warn", line: "stroke-gold-mark" },
  given: { name: "Answered", box: "bg-brand-soft text-brand-strong", line: "stroke-brand-mid" },
};
const ORDER: Kind[] = ["right", "part", "wrong", "given", "marking", "skipped"];

/** A little citadel with a face. It is glad, calm or kind, and never sad at a student. */
export function Buddy({ mood, className = "size-24" }: { mood: "great" | "good" | "kind"; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden>
      <ellipse cx="48" cy="89" rx="30" ry="4" className="fill-brand-pale opacity-60" />
      <g className="animate-[drift_5s_ease-in-out_infinite] motion-reduce:animate-none">
        <path d="M48 22V7" strokeWidth="3" strokeLinecap="round" className="stroke-brand-strong" /><path d="M49.5 7.5h17l-5 5.5 5 5.5h-17z" className="fill-gold-mark" />
        <path d="M20 86V31a4 4 0 0 1 4-4h6v7h9v-7h18v7h9v-7h6a4 4 0 0 1 4 4v55a1 1 0 0 1-1 1H21a1 1 0 0 1-1-1z" className="fill-brand" />
        <path d="M40 87V76a8 8 0 0 1 16 0v11z" className="fill-brand-strong" />
        {mood === "great" ? <path d="M32 50q4-6 8 0M56 50q4-6 8 0" fill="none" strokeWidth="3.2" strokeLinecap="round" className="stroke-white" /> : <><circle cx="36" cy="49" r="3.6" className="fill-white" /><circle cx="60" cy="49" r="3.6" className="fill-white" /></>}
        <path d={mood === "great" ? "M41 56q7 10 14 0z" : mood === "good" ? "M42 57q6 5 12 0" : "M43 58.5q5 2.5 10 0"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={cx("stroke-white", mood === "great" ? "fill-white" : "fill-none")} />
        <circle cx="29" cy="57" r="3.4" className="fill-white opacity-30" /><circle cx="67" cy="57" r="3.4" className="fill-white opacity-30" />
      </g>
    </svg>
  );
}

/** The score in the middle, and around it what happened to every question. */
export function AnswerRing({ percent, kinds }: { percent: number; kinds: Kind[] }) {
  const parts = ORDER.map((k) => ({ k, n: kinds.filter((x) => x === k).length })).filter((p) => p.n), total = kinds.length || 1, gap = parts.length > 1 ? 2.5 : 0;
  const placed = parts.map((p, i) => ({ ...p, from: (parts.slice(0, i).reduce((n, x) => n + x.n, 0) / total) * 100, size: (p.n / total) * 100 }));
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
      <div className="relative grid size-40 shrink-0 place-items-center" role="img" aria-label={`${Math.round(percent)} percent. ${parts.map((p) => `${LOOK[p.k].name}: ${p.n}`).join(", ")}`}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden><circle cx="50" cy="50" r="43" fill="none" strokeWidth="11" className="stroke-sunken" />{placed.map((p) => <circle key={p.k} cx="50" cy="50" r="43" fill="none" strokeWidth="11" pathLength={100} strokeDasharray={`${Math.max(0.8, p.size - gap)} 100`} strokeDashoffset={-(p.from + gap / 2)} className={cx("ring-fill", LOOK[p.k].line)} />)}</svg>
        <span className="relative text-center"><strong className="num block text-4xl leading-none font-semibold">{Math.round(percent)}%</strong></span>
      </div>
      <ul className="min-w-40 flex-1 space-y-1.5">{parts.map((p) => <li key={p.k} className="flex items-center gap-3"><span className={cx("grid size-7 place-items-center rounded-lg", LOOK[p.k].box)}><Mark kind={p.k} /></span><span className="flex-1">{LOOK[p.k].name}</span><span className="num font-semibold">{p.n}</span></li>)}</ul>
    </div>
  );
}
const Mark = ({ kind }: { kind: Kind }) => kind === "right" || kind === "given" ? <Check className="size-4" aria-hidden /> : kind === "wrong" ? <X className="size-4" aria-hidden /> : kind === "part" ? <span aria-hidden className="text-sm leading-none font-semibold">½</span> : kind === "marking" ? <span aria-hidden className="leading-none">…</span> : <span aria-hidden className="h-0.5 w-3 rounded-full bg-current" />;

/** This exam beside the ones before it in the same subject. */
export function ExamBars({ rows }: { rows: { id: string; title: string; percent: number; now: boolean }[] }) {
  return (
    <ol className="flex h-44 items-end gap-2 sm:gap-4">{rows.map((r) => (
      <li key={r.id} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center" title={r.title}><span className={cx("num mb-1.5", r.now ? "text-lg font-semibold" : "text-muted")}>{r.percent}%</span>
        <span aria-hidden className={cx("mx-auto block w-full max-w-14 rounded-t-lg [animation:grow-y_550ms_cubic-bezier(0.2,0.8,0.2,1)_backwards] origin-bottom", r.now ? "bg-brand" : "bg-brand-pale")} style={{ height: `${Math.max(3, r.percent * 0.62)}%` }} /><span className={cx("mt-2 block truncate text-sm", r.now ? "font-medium" : "text-muted")}>{r.now ? "This one" : r.title}</span></li>))}</ol>
  );
}

/** Every answer, with a map on top: press a number to go to it, or show one kind at a time. */
export function Answers({ kinds, children }: { kinds: Kind[]; children: ReactNode }) {
  const [show, setShow] = useState<"all" | Kind>("all"), have = ORDER.filter((k) => kinds.includes(k));
  const pick = (on: boolean) => cx("min-h-11 shrink-0 rounded-lg px-4 font-medium whitespace-nowrap transition-colors", on ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink");
  return (
    <section aria-labelledby="answers">
      <h2 id="answers" className="mb-4">Your answers, one by one</h2>
      <Panel className="mb-5 p-4 sm:p-5">
        <ul className="flex flex-wrap gap-2">{kinds.map((k, i) => <li key={i}><a href={`#q${i + 1}`} onClick={() => setShow("all")} aria-label={`Question ${i + 1}, ${LOOK[k].name.toLowerCase()}`} title={LOOK[k].name} className={cx("num relative grid size-11 place-items-center rounded-xl font-semibold transition-transform hover:-translate-y-0.5", LOOK[k].box)}>{i + 1}</a></li>)}</ul>
        {have.length > 1 && <div role="group" aria-label="Answers to show" className="mt-4 flex gap-1 overflow-x-auto rounded-xl bg-sunken p-1 [scrollbar-width:none] print:hidden"><button type="button" aria-pressed={show === "all"} className={pick(show === "all")} onClick={() => setShow("all")}>All <span className="num">{kinds.length}</span></button>{have.map((k) => <button key={k} type="button" aria-pressed={show === k} className={pick(show === k)} onClick={() => setShow(k)}>{LOOK[k].name} <span className="num">{kinds.filter((x) => x === k).length}</span></button>)}</div>}
      </Panel>
      <ol data-show={show} className="exam-answers space-y-4">{children}</ol>
    </section>
  );
}
