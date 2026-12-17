import { COUNTS, DAX, labWeeks, langOf, shade, spent, type LabDay } from "@/lib/labs";
import { fmtDay } from "@/lib/format";
import { cx } from "./ui";

export function LangMark({ lang, className = "size-11 text-base" }: { lang: string; className?: string }) {
  const l = lang === DAX.key ? DAX : langOf(lang), tint = l?.tint ?? "#4f46e5";
  return <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-xl font-semibold", className)} style={{ background: `color-mix(in oklab, ${tint} 13%, var(--surface))`, color: `color-mix(in oklab, ${tint} 70%, var(--ink))` }}>{l?.short ?? "?"}</span>;
}

const SHADES = ["bg-line", "bg-brand-pale", "bg-brand-mid", "bg-brand"];
/** One square for each day, darker for more coding. */
export function CodingDays({ days, today, weeks = 18 }: { days: LabDay[]; today: string; weeks?: number }) {
  const grid = labWeeks(days, today, weeks), coded = grid.flat().filter((d) => d && d.seconds >= COUNTS).length;
  return (
    <figure>
      <div role="img" aria-label={`Coded on ${coded} of the last ${weeks * 7} days`} className="flex gap-[3px]">
        {grid.map((week, w) => <div key={w} className="flex flex-1 flex-col gap-[3px]">{week.map((d, i) => <span key={i} title={d ? `${fmtDay(d.day)}: ${spent(d.seconds)}` : undefined} className={cx("aspect-square rounded-[3px]", d ? SHADES[shade(d.seconds)] : "bg-transparent", d?.day === today && "outline-2 outline-offset-1 outline-brand")} />)}</div>)}
      </div>
      <figcaption className="mt-2.5 flex items-center justify-between gap-3 text-sm text-muted"><span>{fmtDay(grid[0]![0]!.day)} to today</span><span className="flex items-center gap-1">Less{SHADES.map((s) => <span key={s} aria-hidden className={cx("size-2.5 rounded-[3px]", s)} />)}More</span></figcaption>
    </figure>
  );
}
