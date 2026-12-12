import type { HomeCard, Insights } from "@/lib/app-api";
import type { ClassCard } from "@/server/classes";
import { dayParts, fmtAgo, fmtDateTime, fmtDay, initials, plural } from "@/lib/format";
import { colorOf } from "./cover";
import { ScoreBars } from "./home";
import { ArrowRight, CalendarClock, ClipboardList, Clock, Layers, TrendUp, Trophy, type Icon } from "./icons";
import Link from "./link";
import { TopicList } from "./report";
import { Avatar, Badge, cx, Panel, Ring } from "./ui";

/** Classes as a row of circles, like stories. A live one has a moving ring and opens the class. */
export function ClassRow({ classes, end }: { classes: ClassCard[]; end?: React.ReactNode }) {
  return (
    <ul aria-label="Your classes" className="-mx-4 flex gap-4 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {[...classes].sort((a, b) => Number(b.live) - Number(a.live)).map((c) => (
        <li key={c.id} className="w-19 shrink-0"><Link href={c.live ? `/classes/${c.id}/live` : `/classes/${c.id}`} className="group block text-center">
          <span className={cx("relative mx-auto grid size-18 place-items-center rounded-full p-1 transition-transform duration-200 group-hover:scale-105 group-active:scale-95", c.live ? "bg-danger" : "bg-line")}>
            {c.live && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-danger opacity-25 [animation-duration:2s]" />}
            <span className="relative grid size-full place-items-center rounded-full border-3 border-bg text-lg font-semibold text-white" style={{ background: colorOf(c.id) }}>{initials(c.name)}</span>
            {c.live && <span className="absolute -bottom-1.5 rounded-md bg-danger px-1.5 text-xs leading-5 font-semibold text-bg">Live</span>}
          </span>
          <span className="mt-2 line-clamp-2 text-sm leading-tight">{c.name}</span>
        </Link></li>
      ))}
      {end && <li className="w-19 shrink-0 text-center">{end}</li>}
    </ul>
  );
}

function Head({ icon: I, title, sub, tone }: { icon: Icon; title: string; sub?: React.ReactNode; tone?: "warn" | "danger" }) {
  return <div className="mb-4 flex items-center gap-3"><span className={cx("grid size-11 shrink-0 place-items-center rounded-full", tone === "danger" ? "bg-danger-soft text-danger" : tone === "warn" ? "bg-warn-soft text-warn" : "bg-brand-soft text-brand-strong")}><I filled className="size-5.5" /></span><div className="min-w-0 leading-snug"><p className="truncate font-semibold">{title}</p>{sub && <p className="text-sm text-muted">{sub}</p>}</div></div>;
}
const Go = ({ href, children, strong }: { href: string; children: React.ReactNode; strong?: boolean }) => <Link href={href} className={cx("group mt-5 flex min-h-11 items-center justify-between rounded-xl px-4 font-medium transition-colors", strong ? "bg-brand text-on-brand hover:bg-brand-strong" : "bg-brand-soft text-brand-strong hover:bg-brand-pale")}>{children}<ArrowRight className="size-5 transition-transform group-hover:translate-x-1" /></Link>;

export function FeedCard({ card: c }: { card: HomeCard }) {
  const box = "p-4 sm:p-5";
  if (c.kind === "todo") return <Panel className={box}><Head icon={c.what === "Assignment" ? Layers : ClipboardList} tone={c.urgent === "Late" ? "danger" : c.urgent ? "warn" : undefined} title={c.urgent === "In progress" ? `${c.what} in progress` : c.urgent === "Late" ? `${c.what} is late` : `${c.what} for you`} sub={c.where} /><h3 className="text-xl">{c.title}</h3><p className="mt-1 text-muted">{c.urgent === "In progress" ? "Your timer is running." : c.due ? `Due ${fmtDateTime(c.due)}` : "No due date"}</p><Go strong href={c.href}>{c.urgent === "In progress" ? "Continue" : c.what === "Assignment" ? "Open assignment" : `Start ${c.what.toLowerCase()}`}</Go></Panel>;
  if (c.kind === "result") return <Panel className={box}><Head icon={Trophy} title={c.pending ? "Being marked" : "Your result is here"} sub={[c.subject, c.at && fmtAgo(c.at)].filter(Boolean).join(", ")} /><div className="flex items-center gap-5">{!c.pending && <Ring value={c.percentage} className="size-24 text-2xl" />}<div className="min-w-0"><h3 className="text-xl">{c.title}</h3><p className="num mt-1 text-muted">{c.pending ? "Your score will show here soon." : `${c.score} out of ${c.total} marks`}</p></div></div><Go href={c.href}>{c.pending ? "See your answers" : "See feedback and your plan"}</Go></Panel>;
  if (c.kind === "notice") return <Panel className={box}><div className="mb-3 flex items-center gap-3"><Avatar name={c.author} className="size-11 text-base" /><div className="min-w-0 flex-1 leading-snug"><p className="flex items-center gap-2"><span className="truncate font-semibold">{c.author}</span><Badge tone="brand">Teacher</Badge></p><p className="truncate text-sm text-muted">{c.className}, {fmtAgo(c.at)}</p></div></div>{c.title && <h3 className="mb-1 text-lg">{c.title}</h3>}<p className="prose-text text-[1.0625rem]">{c.text}</p><Link href={c.href} className="mt-3 inline-flex min-h-11 items-center font-medium text-brand-strong hover:underline">Open class</Link></Panel>;
  if (c.kind === "opens") return <Panel className={box}><Head icon={CalendarClock} title="Coming up" sub={c.where} /><h3 className="text-xl">{c.title}</h3><p className="mt-1 text-muted">Opens {fmtDateTime(c.at)}. {plural(c.questions, "question")}, {c.minutes} minutes.</p><Go href={c.href}>See details</Go></Panel>;
  if (c.kind === "practise") return <Panel className={box}><Head icon={Clock} title="Good to practise next" sub="From your exam feedback" /><TopicList topics={c.topics} showSubject /><Go href="/results">Open report card</Go></Panel>;
  return <Panel className={box}><Head icon={TrendUp} title="Your last exams" sub={`${c.average}% on average`} /><div className="pt-6"><ScoreBars scores={c.scores.map((s) => ({ href: `/attempts/${s.id}`, title: s.title, value: s.percentage }))} /></div><Go href="/results">Open report card</Go></Panel>;
}

/** How many exams were handed in each day. */
export function DayBars({ days }: { days: Insights["days"] }) {
  const top = Math.max(...days.map((d) => d.count), 1);
  return (
    <div><ol className="flex h-40 items-end gap-1 border-b border-line sm:gap-2" aria-label="Exams handed in each day">{days.map((d, i) => { const p = dayParts(d.at); return <li key={d.at} tabIndex={0} aria-label={`${p.weekday} ${p.day} ${p.month}: ${d.count}`} className="group relative flex h-full flex-1 items-end justify-center rounded-t-md outline-offset-2"><span className={cx("grow-y block w-full max-w-9 rounded-t-md transition-colors", d.count ? i === days.length - 1 ? "bg-brand" : "bg-brand-mid group-hover:bg-brand" : "bg-line")} style={{ height: d.count ? `${(d.count / top) * 88}%` : "3px", animationDelay: `${i * 25}ms` }} /><span aria-hidden className={cx("num pointer-events-none absolute bottom-full z-10 mb-1 w-max rounded-md bg-ink px-2 py-1 text-sm text-bg opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100", i > 10 && "right-0")}>{d.count} on {p.day} {p.month}</span>{d.count === top && <span aria-hidden className="num absolute text-sm text-muted transition-opacity group-hover:opacity-0" style={{ bottom: "90%" }}>{d.count}</span>}</li>; })}</ol>
      <p className="num mt-2 flex justify-between text-sm text-muted"><span>{fmtDay(days[0]!.at)}</span><span>Today</span></p></div>
  );
}
