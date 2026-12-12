import { clock, span } from "@/lib/attendance";
import { plural } from "@/lib/format";
import type { TodayClass } from "@/server/attendance";
import { colorOf } from "./cover";
import { ArrowRight, Check } from "./icons";
import Link from "./link";
import { Badge, buttonClass, cx, LiveDot, Panel } from "./ui";

/** Today's batches in order. Staff can go straight to the register of each. */
export function Today({ items, staff, showTeacher }: { items: TodayClass[]; staff?: boolean; showTeacher?: boolean }) {
  return (
    <Panel className="overflow-hidden"><ol>{items.map((x) => {
      const off = x.register?.held === false, register = `/classes/${x.id}/attendance`;
      const about = [x.room && `Room ${x.room}`, showTeacher && x.teacher, !off && x.next && `Next: ${x.next}`].filter(Boolean).join(", ");
      return (
        <li key={x.key} className={cx("flex items-center gap-x-4 gap-y-3 border-t border-line p-4 first:border-0 max-sm:flex-wrap sm:px-5", x.phase === "over" && "bg-sunken/50")}>
          <span className="num w-19 shrink-0 leading-tight"><span className={cx("block font-semibold", off && "line-through")}>{clock(x.slot.start)}</span><span className="text-sm text-muted">{clock(x.slot.end)}</span></span>
          <span aria-hidden className={cx("size-3 shrink-0 rounded-full", x.phase === "over" && "opacity-40")} style={{ background: colorOf(x.id) }} />
          <Link href={x.live ? `/classes/${x.id}/live` : `/classes/${x.id}`} className="group min-w-0 flex-1 leading-snug"><span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><span className="font-semibold break-words group-hover:text-brand-strong">{x.name}</span>{off ? <Badge>No class</Badge> : x.live ? <Badge tone="danger"><LiveDot />Live</Badge> : x.phase === "now" ? <Badge tone="brand">Now</Badge> : null}</span><span className="block text-sm text-muted">{off && x.register!.note ? x.register!.note : about || plural(x.students, "student")}</span></Link>
          {staff && !off && (x.register ? <Link href={register} className={buttonClass("quiet", "sm", "max-sm:w-full max-sm:bg-brand-soft")}><Check filled />{x.register.here} of {x.register.of} came</Link>
            : x.students > 0 && <Link href={register} className={buttonClass(x.phase === "later" ? "secondary" : "primary", "sm", "max-sm:w-full")}>Take attendance<ArrowRight /></Link>)}
        </li>
      );
    })}</ol></Panel>
  );
}

/** One class in the week view, in the class's own colour. */
export function SlotCard({ id, name, sub, slot }: { id: string; name: string; sub: string; slot: { start: string; end: string } }) {
  const tint = colorOf(id);
  return <Link href={`/classes/${id}`} className="block rounded-xl p-3 leading-snug transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]" style={{ background: `color-mix(in oklab, ${tint} 12%, var(--surface))` }}><span className="num block text-sm" style={{ color: `color-mix(in oklab, ${tint} 60%, var(--ink))` }}>{span(slot)}</span><span className="mt-0.5 block font-semibold break-words">{name}</span>{sub && <span className="block text-sm text-muted">{sub}</span>}</Link>;
}
