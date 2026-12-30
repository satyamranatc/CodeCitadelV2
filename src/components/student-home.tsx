import type { ReactNode } from "react";
import { span, WEEKDAYS } from "@/lib/attendance";
import { FULL, progressOf, stoodAt } from "@/lib/citadel";
import { dayParts, fmtAgo, fmtDateTime, initials, plural } from "@/lib/format";
import { spent } from "@/lib/labs";
import { domainOf } from "@/lib/news";
import type { NewsVibe } from "@/lib/news-vibe";
import type { HourlyNews } from "@/server/news";
import type { Course, MonthDay, NextUp, Soon } from "@/server/student-home";
import { MyCitadel } from "./my-citadel";
import { colorOf } from "./cover";
import { HeroVibeCover } from "./hero-vibe";
import { ArrowRight, ExternalLink } from "./icons";
import Link from "./link";
import { RoadArt } from "./roadmap-art";
import { Badge, buttonClass, cx, DateTile, LiveDot, Meter, Panel, Ring } from "./ui";

/** The one thing to do next, with something beside it. Where the card itself is narrow, that something goes below. */
export function Hero({ next, vibe, children }: { next: NextUp; vibe?: NewsVibe | null; children: ReactNode }) {
  return (
    <div className="@container grid"><HeroVibeCover id="brand" vibe={vibe} className="grid grid-cols-1 items-center gap-x-4 rounded-3xl @xl:grid-cols-[minmax(0,1fr)_13rem] @2xl:grid-cols-[minmax(0,1fr)_15.5rem]">
      <div className="flex h-full w-full flex-col items-start justify-center p-6 @xl:py-9 @xl:pr-0 @xl:pl-9">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium">{next.live && <LiveDot />}{next.label}</p>
        <h2 className="mt-4 text-[1.75rem] leading-tight break-words @xl:text-[2.125rem]">{next.title}</h2>
        {next.text && <p className="mt-2 max-w-[42ch] text-lg leading-snug">{next.text}</p>}
        <Link href={next.href} className={cx(buttonClass(), "group mt-6 bg-white! px-6! text-[#1e1b4b]! hover:bg-[#eef2ff]! @max-xl:w-full")}>{next.cta}<ArrowRight className="transition-transform group-hover:translate-x-0.5" /></Link>
      </div>
      <div className="px-6 pb-6 text-center @max-xl:flex @max-xl:items-center @max-xl:gap-5 @max-xl:self-end @max-xl:border-t @max-xl:border-white/20 @max-xl:pt-5 @max-xl:text-left @xl:py-6 @xl:pr-8 @xl:pl-0">
        {children}
      </div>
    </HeroVibeCover></div>
  );
}
/** A student's next step, beside the citadel they are building. */
export function NextStep({ next, blocks, seen, me, vibe }: { next: NextUp; blocks: number; /** How many blocks this device has shown before. */ seen: number | null; me: string; vibe?: NewsVibe | null }) {
  const c = progressOf(blocks), fresh = c.built - stoodAt(blocks, seen);
  return (
    <Hero next={next} vibe={vibe}>
        <MyCitadel blocks={blocks} seen={seen} me={me} className="mx-auto w-full @max-xl:mx-0 @max-xl:w-28 @max-xl:shrink-0" />
        {/* Room below for the season button. */}
        <p className="pb-5 leading-snug text-balance @xl:mt-2"><span className="num block font-semibold">{c.number > 1 ? `Citadel ${c.number}` : "Your citadel"}: {c.built === FULL ? "complete" : `${c.built} of ${FULL} blocks`}</span><span className="text-sm">{fresh ? `${plural(fresh, "new block")} since your last visit.` : "Each class, exam and coding day adds one."}</span></p>
    </Hero>
  );
}

/** Every class with how far its syllabus is and when it meets next. */
export function Courses({ items }: { items: Course[] }) {
  return (
    <Panel className="overflow-hidden"><h2 className="px-5 pt-5 pb-2 text-base! sm:px-6">Your classes</h2><ul>{items.map((c) => (
      <li key={c.id} className="border-t border-line first:border-0"><Link href={c.live ? `/classes/${c.id}/live` : `/classes/${c.id}`} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-sunken sm:px-6">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl font-semibold text-white transition-transform duration-200 group-hover:scale-105" style={{ background: colorOf(c.id) }}>{initials(c.name)}</span>
        <span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold break-words">{c.name}</span><span className="line-clamp-2 text-sm text-muted">{c.next ? `Next: ${c.next}` : c.teacher}</span>{c.meets && <span className="block text-sm text-muted">{c.meets.today ? "Today" : c.meets.day}, {span(c.meets.slot)}</span>}</span>
        {c.live ? <Badge tone="danger"><LiveDot />Live</Badge> : c.percent !== null && <Ring value={c.percent} className="size-13 text-sm" />}
      </Link></li>
    ))}</ul></Panel>
  );
}

/** How it is going, in up to three lines: marks, attendance and coding. Each opens the page behind it. */
export function Progress({ marks, came, attendance, coding: { days, before } }: { marks: { average: number; of: number } | null; came: { held: number; attended: number } | null; attendance: string; coding: { days: { day: string; at: Date; seconds: number }[]; before: number } }) {
  const total = days.reduce((n, d) => n + d.seconds, 0), top = Math.max(...days.map((d) => d.seconds), 1), diff = total - before;
  const share = came && Math.round((came.attended / came.held) * 100), line = "group block px-5 py-4 transition-colors hover:bg-sunken";
  const head = (name: string, value: string) => <span className="flex items-baseline justify-between gap-3"><span className="font-medium group-hover:text-brand-strong">{name}</span><span className="num text-lg font-semibold">{value}</span></span>;
  return (
    <Panel className="overflow-hidden"><h2 className="px-5 pt-5 pb-1 text-base!">How you&rsquo;re doing</h2><ul className="divide-y divide-line">
      {marks && <li><Link href="/results" className={line}>{head("Report card", `${Math.round(marks.average)}%`)}<span className="my-2 block"><Meter value={marks.average} label={`${Math.round(marks.average)}% on average`} /></span><span className="text-sm text-muted">{marks.of > 1 ? `Average of your last ${marks.of} exams` : "From your first exam"}</span></Link></li>}
      {came && <li><Link href={attendance} className={line}>{head("Attendance", `${share}%`)}<span className="my-2 block"><Meter value={share!} label={`${share}% attendance`} /></span><span className="text-sm text-muted">Came to {came.attended} of {came.held} classes</span></Link></li>}
      <li><Link href="/labs" className={line}>{head("Coding this week", total ? spent(total) : "None yet")}
        {total > 0 && <><span className="mt-3 flex h-12 items-end gap-1.5 border-b border-line">{days.map((d, i) => { const p = dayParts(d.at); return <span key={d.day} role="img" title={`${p.weekday}: ${spent(d.seconds)}`} aria-label={`${p.weekday}: ${spent(d.seconds)}`} className="flex h-full flex-1 items-end"><span className={cx("grow-y block w-full rounded-t-[4px]", i === 6 ? "bg-brand" : "bg-brand-mid")} style={{ height: d.seconds ? `${Math.max((d.seconds / top) * 100, 6)}%` : 0, animationDelay: `${i * 40}ms` }} /></span>; })}</span><span aria-hidden className="mt-1 mb-1.5 flex gap-1.5 text-center text-sm">{days.map((d, i) => <span key={d.day} className={cx("flex-1", i === 6 ? "font-semibold text-brand-strong" : "text-muted")}>{dayParts(d.at).weekday[0]}</span>)}</span></>}
        <span className="text-sm text-muted">{total + before === 0 ? "Write your first program in Labs." : Math.abs(diff) < 60 ? "About the same as the week before" : `${spent(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than the week before`}</span></Link></li>
    </ul></Panel>
  );
}

/** This month: days attended, days missed, and what is still to come. */
export function Month({ title, days }: { title: string; days: (MonthDay | null)[] }) {
  const seen = { came: days.some((d) => d?.came), missed: days.some((d) => d?.missed), due: days.some((d) => d?.due.length) };
  return (
    <Panel className="p-5">
      <h2 className="mb-4 text-base!">{title}</h2>
      <div aria-hidden className="mb-1 grid grid-cols-7 text-center text-sm text-muted">{WEEKDAYS.map((w) => <span key={w.n}>{w.short[0]}</span>)}</div>
      <ol className="grid grid-cols-7 gap-y-1">{days.map((d, i) => d ? (
        <li key={d.day} title={[d.came && "You came to class", d.missed && "You missed class", ...d.due].filter(Boolean).join(", ") || undefined} className="relative grid h-10 place-items-center">
          <span className={cx("num grid size-9 place-items-center rounded-full", d.today ? "bg-brand font-semibold text-on-brand" : d.missed ? "bg-danger-soft font-medium text-danger line-through" : d.came ? "bg-brand-soft font-medium text-brand-strong" : d.past ? "text-muted" : "")}>{d.n}</span>
          {d.due.length > 0 && <span aria-hidden className={cx("absolute bottom-0.5 size-1.5 rounded-full", d.today ? "bg-on-brand" : "bg-gold-mark")} />}
          <span className="sr-only">{[d.today && "today", d.came && "came", d.missed && "missed", ...d.due].filter(Boolean).join(", ")}</span>
        </li>) : <li key={i} aria-hidden />)}</ol>
      {(seen.came || seen.missed || seen.due) && <p aria-hidden className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">{seen.came && <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-brand-pale" />Came</span>}{seen.missed && <span className="flex items-center gap-1.5"><span className="size-3 rounded-full border border-danger bg-danger-soft" />Missed</span>}{seen.due && <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-gold-mark" />Due or exam</span>}</p>}
    </Panel>
  );
}

export function ComingUp({ items }: { items: Soon[] }) {
  return (
    <Panel className="overflow-hidden"><h2 className="px-5 pt-5 pb-2 text-base!">Coming up</h2>{items.length ? <ul className="pb-2">{items.slice(0, 4).map((x) => (
      <li key={x.href}><Link href={x.href} className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-sunken"><DateTile date={x.at} /><span className="min-w-0 flex-1 leading-snug"><span className="line-clamp-2 font-medium break-words">{x.title}</span><span className="text-sm text-muted">{x.kind}{x.at && `, ${x.what} ${fmtDateTime(x.at)}`}</span></span>{x.urgent && <Badge tone={x.urgent === "Late" ? "danger" : "brand"}>{x.urgent}</Badge>}</Link></li>
    ))}</ul> : <p className="px-5 pb-5 text-muted">Nothing else is due. Enjoy the quiet.</p>}</Panel>
  );
}

/** The single peak, most important tech story from the last 2 hours, linked straight to the Tech news page. */
export function NewsOfTheHour({ item }: { item: HourlyNews | null }) {
  if (!item) {
    return (
      <Panel className="flex flex-col justify-between overflow-hidden p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base!">News of the hour</h2>
            <Link href="/news" className="tap text-sm font-medium text-brand-strong hover:underline">All news</Link>
          </div>
          <p className="mt-2 text-sm text-muted">Aethria scans trusted tech newsrooms for the top story of the last 2 hours. Check back shortly.</p>
        </div>
        <Link href="/news" className="tap mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-strong hover:underline">Open Tech news<ArrowRight className="size-4" aria-hidden /></Link>
      </Panel>
    );
  }
  const { story, inWindow } = item;
  const d = domainOf(story.domain);
  const sources = story.also.length + 1;
  return (
    <Panel className="flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-2">
        <h2 className="flex items-center gap-2 text-base!">{inWindow && <LiveDot />}News of the hour</h2>
        <Link href="/news" className="tap text-sm font-medium text-brand-strong hover:underline">All news</Link>
      </div>
      <Link href={`/news?about=${story.domain}`} className="group block flex-1 px-5 py-2 transition-colors hover:bg-sunken">
        <div className="flex items-center gap-2.5">
          <RoadArt name={d.art} className="size-9 shrink-0" />
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-xs font-medium text-muted">{d.name}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              {inWindow && <Badge tone="brand">Last 2 hrs</Badge>}
              {!inWindow && (story.official ? <Badge tone="brand">Official</Badge> : sources > 1 && <Badge tone="brand">{sources} sites</Badge>)}
              <span>{fmtAgo(story.at)}</span>
            </span>
          </div>
        </div>
        <h3 className="mt-3 line-clamp-3 text-[1rem] leading-snug font-semibold break-words group-hover:text-brand-strong">{story.title}</h3>
        <p className="mt-1.5 line-clamp-3 text-sm leading-snug text-muted">{story.summary}</p>
        {story.why && <p className="mt-2 line-clamp-2 text-xs leading-snug text-muted"><span className="font-medium text-ink">Why it matters: </span>{story.why}</p>}
      </Link>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line px-5 py-2.5 text-sm">
        <a href={story.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-brand-strong hover:underline">
          <span className="truncate">{story.from}</span>
          <ExternalLink aria-hidden className="size-3.5 shrink-0" />
        </a>
        <Link href="/news" className="inline-flex shrink-0 items-center gap-1 font-medium text-muted hover:text-ink">
          More<ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </div>
    </Panel>
  );
}
