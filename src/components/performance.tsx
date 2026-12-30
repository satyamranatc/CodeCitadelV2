import { fmtDate, fmtDay, plural } from "@/lib/format";
import { labWeeks, langOf, spent } from "@/lib/labs";
import type { Points } from "@/lib/points";
import { dayText, gradeOf, kindsOf, type Lately, type PartKey, type PartScore, type Performance } from "@/lib/performance";
import { ArrowRight, BookOpen, CalendarClock, ClipboardList, Dumbbell, Flame, Layers, UsersRound, type Icon } from "./icons";
import Link from "./link";
import { SkillWeb } from "./report";
import { cx, LinkButton, Meter, Panel } from "./ui";

const ICON: Record<PartKey, Icon> = { homework: BookOpen, attendance: CalendarClock, practice: Dumbbell, live: Layers, study: Flame, community: UsersRound };
const WHAT: Record<Lately["kind"], Icon> = { exam: ClipboardList, homework: BookOpen, practice: Dumbbell };

/** How the parts compare. With fewer than three there is no shape to draw, so the list below is enough. */
export function PartsWeb({ parts }: { parts: PartScore[] }) {
  const known = parts.filter((p) => p.value !== null);
  return known.length >= 3 ? <SkillWeb skills={known.map((p) => ({ name: p.name, value: p.value!, note: p.detail }))} /> : <p className="text-muted">The shape of the work appears here once three of the parts below have a score.</p>;
}

export function PartCards({ parts, linked }: { parts: PartScore[]; linked: boolean }) {
  const share = parts.filter((p) => p.value !== null).reduce((n, p) => n + p.weight, 0);
  return <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{parts.map((p) => {
    const I = ICON[p.key], on = p.value !== null, body = <><span className="flex items-center gap-2.5"><I className={cx("size-5 shrink-0", on ? "text-brand" : "text-muted")} /><span className="min-w-0 font-medium leading-snug">{p.name}</span></span>
      <span className="num mt-3 block text-3xl font-semibold [font-stretch:112%]">{on ? `${p.value}%` : <span className="text-muted">–</span>}</span><span className="mt-0.5 mb-3 block flex-1 text-sm leading-snug text-muted">{p.detail}</span><Meter value={p.value ?? 0} label={on ? `${p.name}: ${p.value}%` : `${p.name}: no score yet`} /><span className="mt-2 block text-sm text-muted">{on ? `Counts ${Math.round((p.weight / share) * 100)}%` : "Not counted yet"}</span></>;
    const box = "flex h-full flex-col rounded-2xl border border-line bg-surface p-4 sm:p-5";
    return <li key={p.key}>{linked ? <Link href={p.href} className={cx(box, "transition-[border-color,translate] duration-150 hover:-translate-y-0.5 hover:border-brand")}>{body}</Link> : <div className={box}>{body}</div>}</li>;
  })}</ul>;
}
export const HowItCounts = ({ parts }: { parts: PartScore[] }) => (
  <details className="mt-3 rounded-2xl border border-line bg-surface print:hidden"><summary className="min-h-12 px-5 py-3 font-medium">How the overall score is worked out</summary><dl className="grid grid-cols-1 gap-x-10 gap-y-4 border-t border-line p-5 sm:grid-cols-2">{parts.map((p) => <div key={p.key}><dt className="font-medium">{p.name} <span className="num font-normal text-muted">{p.weight} of 100</span></dt><dd className="text-muted">{p.how}</dd></div>)}</dl><p className="px-5 pb-5 text-muted">A part with nothing in it yet is left out, and the others share its weight. Exams have an average of their own and don’t change this score.</p></details>
);

/** What has been solved, branch by branch, and the points it earned. The same count as the leaderboard, so the two always agree. */
export function PointsPanel({ points: p, own }: { points: Points; own: boolean }) {
  const most = Math.max(1, ...p.branches.map((b) => b.points)), from: [string, number, string][] = [["Questions", p.questions, `${p.solved} solved`], ["Time", p.time, `${spent(p.seconds)} studied`], ["Attendance", p.attendance, `${plural(p.days, "day")} in class`], ["Community", p.community, plural(p.posts, "post or reply", "posts and replies")]];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-12">
      <Panel className="p-5 sm:p-7 lg:col-span-7"><h2>Questions solved</h2><p className="mt-1 mb-6 text-muted">In every subject, from the first day until now.</p>
        {p.branches.length ? <ul className="space-y-4">{p.branches.map((b) => { const body = <><span className="mb-1.5 flex justify-between gap-4"><span className="min-w-0 font-medium leading-snug">{b.name}</span><span className="num shrink-0"><span className="font-semibold">{b.n}</span> <span className="text-muted">solved, {plural(b.points, "point")}</span></span></span><Meter value={(b.points / most) * 100} label={`${b.name}: ${b.n} solved, ${b.points} points`} /></>; return <li key={b.key}>{own ? <Link href={b.href} className="block hover:text-brand-strong">{body}</Link> : body}</li>; })}</ul>
          : <div className="flex flex-wrap items-center justify-between gap-4"><p>Nothing solved yet. The first one appears here right away.</p>{own && <LinkButton href="/problems" variant="secondary" size="sm" className="print:hidden">Solve one</LinkButton>}</div>}</Panel>
      <Panel className="flex flex-col p-5 sm:p-7 lg:col-span-5"><h2>Points</h2><p className="mt-3 leading-tight"><span className="num block text-4xl font-semibold [font-stretch:112%]">{p.total}</span><span className="text-muted">in all, as on the leaderboard</span></p>
        <dl className="mt-5 divide-y divide-line">{from.map(([name, n, what]) => <div key={name} className="flex items-baseline justify-between gap-4 py-2.5"><dt className="min-w-0"><span className="font-medium">{name}</span><span className="block text-sm text-muted">{what}</span></dt><dd className="num text-lg font-semibold">{n}</dd></div>)}</dl>
        {own && <Link href="/leaderboard" className="mt-auto inline-flex min-h-11 items-center pt-2 font-medium text-brand-strong print:hidden">Open the leaderboard</Link>}</Panel>
    </div>
  );
}

const SHADES = ["bg-line", "bg-brand-pale", "bg-brand-mid", "bg-brand"];
/** One square for each day, darker when more kinds of work were done on it. */
export function ActivityMap({ p, today, weeks = 26 }: { p: Performance; today: string; weeks?: number }) {
  const by = new Map(p.days.map((d) => [d.day, d])), grid = labWeeks(p.days.map((d) => ({ day: d.day, seconds: kindsOf(d), runs: 0, lines: 0, langs: {} })), today, weeks), on = grid.flat().filter((d) => d && d.seconds > 0).length;
  return (
    <figure>
      <div role="img" aria-label={`Active on ${on} of the last ${weeks * 7} days`} className="flex gap-[3px]">{grid.map((week, w) => <div key={w} className={cx("flex flex-1 flex-col gap-[3px]", w < weeks - 18 && "max-sm:hidden")}>{week.map((d, i) => <span key={i} title={d ? `${fmtDay(d.day)}: ${by.has(d.day) ? dayText(by.get(d.day)!) : "nothing recorded"}` : undefined} className={cx("aspect-square rounded-[3px]", d ? SHADES[Math.min(3, d.seconds)] : "bg-transparent", d?.day === today && "outline-2 outline-offset-1 outline-brand")} />)}</div>)}</div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-muted"><span>Classes, code, practice, notes, lessons, exams, homework, interviews and posts</span><span className="flex items-center gap-1">Less{SHADES.map((s) => <span key={s} aria-hidden className={cx("size-2.5 rounded-[3px]", s)} />)}More</span></figcaption>
    </figure>
  );
}
/** The last 30 days beside the 30 before them. */
export const Months = ({ month }: { month: Performance["month"] }) => (
  <dl className="divide-y divide-line">{month.map((m) => { const up = m.now - m.before, part = m.before ? Math.round((Math.abs(up) / m.before) * 100) : 0; return <div key={m.name} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0"><dt className="text-muted">{m.name}</dt><dd className="text-right"><span className="num text-lg font-semibold">{m.text}</span>{m.before > 0 && part > 0 && <span className={cx("num block text-sm", up > 0 ? "text-brand-strong" : "text-muted")}>{part > 300 ? "far more" : `${part}% ${up > 0 ? "more" : "less"}`} than before</span>}</dd></div>; })}</dl>
);
export const NextSteps = ({ next }: { next: Performance["next"] }) => (
  <ol className="grid grid-cols-1 gap-3 lg:grid-cols-3">{next.map((n) => { const I = ICON[n.key]; return <li key={n.key}><Link href={n.href} className="group flex h-full flex-col rounded-2xl bg-brand-soft p-5"><I filled className="mb-3 size-6 text-brand" /><span className="font-semibold">{n.title}</span><span className="mt-1 flex-1">{n.text}</span><span className="mt-3 flex items-center gap-1.5 font-medium text-brand-strong">{n.cta}<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" /></span></Link></li>; })}</ol>
);
/** The strongest and the weakest part in one sentence, for whoever reads nothing else. */
export function InShort({ parts, own }: { parts: PartScore[]; own: boolean }) {
  const known = parts.filter((p) => p.value !== null).sort((a, b) => b.value! - a.value!), top = known[0], low = known.at(-1);
  if (!top || !low || top.value === low.value) return <>Questions, attendance, study days, homework and the rest, side by side.</>;
  return <>{own ? "Your" : "Their"} strongest part is <strong className="font-semibold text-ink">{top.name.toLowerCase()} ({top.value}%)</strong>. The one with most room to grow is <strong className="font-semibold text-ink">{low.name.toLowerCase()} ({low.value}%)</strong>.</>;
}
/** Kept apart from the score, because nobody does an interview every day. */
export const Interviews = ({ talks, linked }: { talks: NonNullable<Performance["interviews"]>; linked: boolean }) => (
  <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-6 md:grid-cols-[15rem_minmax(0,1fr)]">
    <div><p className="leading-tight"><span className="num block text-4xl font-semibold [font-stretch:112%]">{talks.average}%</span>{talks.last.length > 1 ? `average of the last ${talks.last.length}` : "in the first one"}</p><p className="mt-2 font-medium">{gradeOf(talks.average)}</p><p className="num mt-1 text-muted">{talks.count} in all, best {talks.best}%</p></div>
    <ul className="space-y-1">{talks.last.map((t) => { const body = <><span className="mb-1.5 flex justify-between gap-4"><span className="min-w-0 truncate font-medium">{t.title}<span className="font-normal text-muted">, {fmtDay(t.at)}</span></span><span className="num font-medium">{t.overall}%</span></span><Meter value={t.overall} label={`${t.title}: ${t.overall}%`} /></>; return <li key={t.href}>{linked ? <Link href={t.href} className="block py-2 hover:text-brand-strong">{body}</Link> : <div className="py-2">{body}</div>}</li>; })}</ul>
  </div>
);
/** Where someone is in the workbook, stage by stage. */
export function Stages({ logic, linked }: { logic: Performance["logic"]; linked: boolean }) {
  return (
    <div>
      <ol className="grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2">{logic.stages.map((s) => <li key={s.name}><p className="mb-1.5 flex justify-between gap-4"><span className="min-w-0 truncate font-medium">{s.name}</span><span className="num shrink-0 text-muted">{s.done} of {s.total}</span></p><Meter value={(s.done / s.total) * 100} label={`${s.done} of ${s.total} solved`} /></li>)}</ol>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">{logic.langs.length > 0 ? <p className="text-muted">Solved in {logic.langs.map(([k, n]) => `${langOf(k)?.name ?? k} (${n})`).join(", ")}.</p> : <span />}{linked && <LinkButton href="/problems" variant="secondary" size="sm" className="print:hidden">Open practice</LinkButton>}</div>
    </div>
  );
}
export const LatelyList = ({ items, linked }: { items: Lately[]; linked: boolean }) => (
  <ul className="divide-y divide-line">{items.map((x) => { const I = WHAT[x.kind], row = <><I className="size-5 shrink-0 text-muted" /><span className="min-w-0 flex-1 leading-snug"><span className="block truncate font-medium">{x.title}</span><span className="text-sm text-muted">{fmtDate(x.at)}</span></span><span className="num shrink-0 text-right font-medium">{x.text}</span></>; return <li key={x.href + x.at}>{linked ? <Link href={x.href} className="flex min-h-14 items-center gap-3 py-2.5 hover:text-brand-strong">{row}</Link> : <div className="flex min-h-14 items-center gap-3 py-2.5">{row}</div>}</li>; })}</ul>
);
export const Totals = ({ totals }: { totals: Performance["totals"] }) => <Panel className="overflow-hidden"><dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-5">{totals.map((t) => <div key={t.name} className="flex flex-col-reverse justify-end bg-surface p-4 sm:p-5"><dt className="text-sm text-muted">{t.name}</dt><dd className="num text-2xl font-semibold">{t.value}</dd></div>)}</dl></Panel>;
