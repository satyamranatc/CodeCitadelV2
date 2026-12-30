"use client";
import * as m from "motion/react-m";
import { useState } from "react";
import { before, conceptOf, known, layout, nextUp, opens, proven, stateOf, type Evidence, type State } from "@/lib/knowledge";
import { doneStore } from "./done-store";
import { ArrowRight, Check } from "./icons";
import Link from "./link";
import { buttonClass, cx, Meter, Panel } from "./ui";

const useTicks = doneStore("codecitadel:knows"), ROW = 88, HALF = 24;
const LOOK: Record<State, string> = {
  known: "border-transparent bg-brand text-on-brand", going: "border-brand bg-surface text-ink", open: "border-brand bg-surface text-ink", later: "border-line bg-surface text-muted",
};
const SAY: Record<State, string> = { known: "You know this", going: "You have started this", open: "You can start this now", later: "This comes a little later" };

/** Every idea on the way to one goal, and how they lean on each other. Solved practice fills it in by itself. */
export function KnowledgeGraph({ goal, name, evidence }: { goal: string[]; name: string; evidence: Evidence }) {
  const [ticked, toggle] = useTicks(), [picked, setPicked] = useState<string | null>(null);
  const map = layout(goal), have = known(evidence, ticked), next = nextUp(map.inside, have, evidence);
  const id = picked && map.inside.has(picked) ? picked : (next ?? goal[0]!), at = new Map(map.placed.map((p) => [p.id, p])), near = new Set([...before([id]), ...opens(id, map.inside)]);
  const count = map.placed.filter((p) => have.has(p.id)).length, now = conceptOf(id)!, state = stateOf(id, have, evidence), shown = evidence[id], sure = proven(id, evidence), missing = now.needs.filter((n) => !have.has(n)), later = map.lines.filter((l) => l.from === id).map((l) => l.to);
  const chip = (x: string) => <li key={x}><button type="button" onClick={() => setPicked(x)} className={cx("flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors", have.has(x) ? "bg-brand-soft text-brand-strong" : "bg-sunken hover:bg-line")}>{have.has(x) && <Check className="size-3.5" aria-label="Known" />}{conceptOf(x)!.name}</button></li>;
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <Panel className="overflow-hidden">
        <div className="border-b border-line p-5 sm:px-6"><p className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-4" aria-live="polite"><span className="font-medium">{count === map.placed.length ? `You know everything on the way to ${name}` : next ? <>Next for you: {conceptOf(next)!.name}</> : null}</span><span className="num text-sm text-muted">{count} of {map.placed.length} known</span></p><Meter value={(count / map.placed.length) * 100} label={`${count} of ${map.placed.length} known`} /></div>
        <div className="px-2 py-4 sm:px-6"><div className="relative" style={{ height: map.rows * ROW }}>
          <svg aria-hidden viewBox={`0 0 100 ${map.rows * ROW}`} preserveAspectRatio="none" className="absolute inset-0 size-full">{map.lines.map(({ from, to }, i) => {
            const a = at.get(from)!, b = at.get(to)!, y1 = a.row * ROW + ROW / 2 + HALF, y2 = b.row * ROW + ROW / 2 - HALF, bend = Math.min(ROW, (y2 - y1) * 0.6), on = near.has(from) && near.has(to);
            return <m.path key={`${from}${to}`} d={`M${a.x} ${y1} C ${a.x} ${y1 + bend}, ${b.x} ${y2 - bend}, ${b.x} ${y2}`} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={on ? 2.5 : 1.5} className={cx("transition-[stroke,stroke-width] duration-300", on ? (have.has(from) ? "stroke-brand" : "stroke-brand-mid") : "stroke-line")} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.1 + i * 0.02 }} />;
          })}</svg>
          <ul>{map.placed.map((p) => {
            const s = stateOf(p.id, have, evidence), x = evidence[p.id], side = map.placed.filter((q) => q.row === p.row).length;
            return (
              <li key={p.id} className="absolute grid place-items-center px-0.5 sm:px-1.5" style={{ left: `${p.x - 50 / side}%`, width: `${100 / side}%`, top: p.row * ROW, height: ROW }}>
                <m.button type="button" aria-pressed={p.id === id} onClick={() => setPicked(p.id)} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 24, delay: p.row * 0.045 }}
                  className={cx("relative min-h-12 max-w-full overflow-hidden rounded-2xl border-2 px-2.5 py-1.5 text-center text-sm leading-tight font-medium transition-[background-color,border-color,box-shadow] sm:px-4 sm:text-base", LOOK[s], !near.has(p.id) && "opacity-60", p.id === id && "ring-4 ring-brand/25", p.id === next && p.id !== id && "ring-4 ring-gold-mark/40")}>
                  {conceptOf(p.id)!.name}<span className="sr-only">, {SAY[s].toLowerCase()}</span>
                  {s === "going" && x && <span aria-hidden className="absolute bottom-0 left-0 h-1 bg-brand" style={{ width: `${(x.done / x.total) * 100}%` }} />}
                </m.button>
              </li>);
          })}</ul>
        </div></div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 border-t border-line px-5 py-3.5 text-sm text-muted sm:px-6">{([["Known", "bg-brand"], ["Open to you", "border-2 border-brand"], ["Later", "border-2 border-line-strong/60"]] as const).map(([t, k]) => <li key={t} className="flex items-center gap-2"><span aria-hidden className={cx("size-3.5 rounded-[5px]", k)} />{t}</li>)}</ul>
      </Panel>

      <Panel aria-label="The chosen idea" className="p-4 max-lg:sticky max-lg:bottom-[calc(4.75rem+env(safe-area-inset-bottom))] max-lg:z-10 max-lg:shadow-[0_-12px_40px_-16px_rgb(15_23_42/0.35)] sm:p-6 lg:sticky lg:top-9">
        <m.div key={id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          <p className={cx("text-sm font-medium", state === "later" ? "text-muted" : "text-brand-strong")}>{SAY[state]}</p><h3 className="text-xl sm:mt-0.5 sm:text-2xl">{now.name}</h3><p className="mt-1.5 text-muted max-sm:text-sm">{now.plain}</p>
          {shown && <p className="num mt-2 text-sm">{shown.done} of {shown.total} solved in practice</p>}
          <div className="mt-4 flex flex-wrap gap-2">{now.learn.map((l, i) => <Link key={l.href} href={l.href} {...(l.href.startsWith("http") && { target: "_blank", rel: "noreferrer" })} className={buttonClass(i ? "secondary" : "primary", "sm")}>{l.label}{!i && <ArrowRight aria-hidden />}</Link>)}
            {sure ? null : <button type="button" aria-pressed={have.has(id)} disabled={have.has(id) && !ticked[id]} onClick={() => toggle(id)} className={cx(buttonClass("quiet", "sm"), "disabled:hidden")}>{ticked[id] ? "I don't know this yet" : "I know this"}</button>}</div>
          <div className="max-lg:hidden">
            {now.needs.length > 0 && <><h4 className="mt-6 text-sm font-medium text-muted">{missing.length ? "Learn first" : "It stands on"}</h4><ul className="mt-2 flex flex-wrap gap-1.5">{now.needs.map(chip)}</ul></>}
            {later.length > 0 && <><h4 className="mt-5 text-sm font-medium text-muted">It opens</h4><ul className="mt-2 flex flex-wrap gap-1.5">{later.map(chip)}</ul></>}
          </div>
        </m.div>
      </Panel>
    </div>
  );
}
