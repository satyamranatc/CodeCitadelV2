import type { ReactNode } from "react";
import { dayKey, dayParts, fmtTimeShort, hourInIndia } from "@/lib/format";
import type { WeekItem } from "@/server/dashboard";
import { Cover } from "./cover";
import Link from "./link";
import { buttonClass, cx, LiveDot, Panel } from "./ui";

export function greeting(name: string) {
  const h = hourInIndia();
  return `Good ${h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"}, ${name.split(" ")[0]}`;
}

/** The one thing worth doing next, said once and large. Everything else on the page is quieter. */
export function Focus({ id = "brand", title, children, action, live }: { id?: string; title: string; children: ReactNode; action?: { href: string; label: string }; live?: boolean }) {
  return (
    <Cover id={id} className="flex min-h-44 flex-col items-start justify-end gap-5 rounded-3xl p-6 sm:min-h-52 sm:flex-row sm:items-end sm:justify-between sm:p-8">
      <div className="max-w-xl">{live && <p className="mb-3 inline-flex items-center gap-2 font-medium"><LiveDot />Live now</p>}<h2 className="text-2xl break-words sm:text-[2rem]">{title}</h2><p className="mt-2 text-lg">{children}</p></div>
      {action && <Link href={action.href} className={cx(buttonClass(), "bg-white! px-6! text-[#1e1b4b]! hover:bg-[#eef2ff]! max-sm:w-full")}>{action.label}</Link>}
    </Cover>
  );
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
