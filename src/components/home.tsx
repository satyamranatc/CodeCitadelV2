import type { TodayClass } from "@/server/attendance";
import { dayKey, dayParts, fmtTimeShort, hourInIndia } from "@/lib/format";
import type { WeekItem } from "@/server/dashboard";
import Link from "./link";
import { cx, Panel } from "./ui";

export function greeting(name: string) {
  const h = hourInIndia();
  return `Good ${h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"}, ${name.split(" ")[0]}`;
}

/** How today went so far, beside a teacher's next step. */
export function TodayCount({ items, students }: { items: TodayClass[]; students: number }) {
  const held = items.filter((x) => x.register?.held !== false), over = held.filter((x) => x.phase === "over").length, taken = held.flatMap((x) => (x.register ? [x.register] : [])), here = taken.reduce((n, r) => n + r.here, 0), of = taken.reduce((n, r) => n + r.of, 0);
  const rows: [string, string][] = held.length ? [[`${over} of ${held.length}`, held.length === 1 ? "class done today" : "classes done today"], ...(of ? [[`${here} of ${of}`, "students came"] as [string, string]] : [])] : [[String(students), students === 1 ? "student" : "students"]];
  /* Room below for the season button on a phone. */
  return <dl className="flex w-full flex-wrap gap-x-8 gap-y-4 text-left @max-xl:pb-5 @xl:flex-col @xl:border-l @xl:border-white/25 @xl:pl-7">{rows.map(([n, what]) => <div key={what} className="flex flex-col-reverse"><dt>{what}</dt><dd className="num text-3xl font-semibold [font-stretch:112%]">{n}</dd></div>)}</dl>;
}

/** Seven days from today. Days with something on them name it on wide screens and show dots on phones. */
export function Week({ items }: { items: WeekItem[] }) {
  const days = Array.from({ length: 7 }, (_, i) => new Date(new Date().getTime() + i * 86_400_000));
  return (
    <Panel className="grid grid-cols-7 overflow-hidden">
      {days.map((d, i) => {
        const p = dayParts(d), own = items.filter((x) => dayKey(x.at) === dayKey(d)).sort((a, b) => +new Date(a.at) - +new Date(b.at));
        return (
          <div key={i} className="min-w-0 border-l border-line px-1 py-3 text-center first:border-0 lg:min-h-36 lg:p-3 lg:text-left">
            <p className={cx("text-sm", i ? "text-muted" : "font-semibold text-brand-strong")}>{i ? p.weekday : "Today"}</p>
            <p className={cx("num mx-auto mt-1 grid size-9 place-items-center rounded-full text-lg font-semibold lg:mx-0", i === 0 ? "bg-brand text-on-brand" : "lg:-ml-2")}>{p.day}</p>
            <p className="mt-1.5 flex h-2 justify-center gap-1 lg:hidden">{own.slice(0, 3).map((x) => <span key={x.href + x.what} className="size-1.5 rounded-full bg-brand" />)}</p>
            {own.length > 0 && <span className="sr-only lg:hidden">{own.map((x) => `${x.what}: ${x.title}`).join(", ")}</span>}
            <ul className="mt-2 hidden space-y-1 lg:block">{own.slice(0, 2).map((x) => <li key={x.href + x.what}><Link href={x.href} title={x.title} className="block rounded-lg bg-brand-soft px-2 py-1.5 text-sm leading-tight text-brand-strong transition-colors hover:bg-brand hover:text-on-brand"><span className="block truncate font-medium">{x.title}</span><span>{x.what} {fmtTimeShort(x.at)}</span></Link></li>)}{own.length > 2 && <li className="px-2 text-sm text-muted">{own.length - 2} more</li>}</ul>
          </div>
        );
      })}
    </Panel>
  );
}

/** Recent scores, oldest first, as towers of a wall. Each opens its result. */
export function ScoreBars({ scores }: { scores: { href: string; title: string; value: number }[] }) {
  return (
    <ol className="flex h-32 items-end gap-0.5" aria-label="Your recent scores, oldest first">
      {scores.map((s, i) => (
        <li key={s.href} className="group relative flex h-full max-w-12 flex-1 items-end">
          <Link href={s.href} aria-label={`${s.title}: ${s.value}%`} className="flex size-full items-end"><span className={cx("grow-y block w-full rounded-t-sm transition-colors group-hover:bg-brand-strong", i === scores.length - 1 ? "bg-brand" : "bg-brand-mid")} style={{ height: `${Math.max(s.value, 3)}%`, animationDelay: `${i * 60}ms` }} /></Link>
          <span aria-hidden className={cx("pointer-events-none absolute bottom-full z-10 mb-1 w-max max-w-44 truncate rounded-md bg-ink px-2 py-1 text-sm text-bg opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100", i > scores.length / 2 ? "right-0" : "left-0")}>{s.value}% {s.title}</span>
        </li>
      ))}
    </ol>
  );
}
