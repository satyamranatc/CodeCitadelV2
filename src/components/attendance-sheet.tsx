"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { atNoon, clock, LOW } from "@/lib/attendance";
import { daysOf, isSunday, PLAIN_WORD, share, sheetUrl, type Letter, type MonthSheet, type SheetView } from "@/lib/attendance-sheet";
import { dayParts, plural } from "@/lib/format";
import { cx } from "./ui";

const LOOK: Record<Letter, [short: string, look: string]> = { p: ["P", "bg-brand-soft text-brand-strong"], o: ["O", "bg-gold-soft text-gold"], a: ["A", "bg-danger-soft text-danger"], f: ["Off", "bg-sunken text-muted"], "-": ["-", "text-muted"], " ": ["", ""] };
const LEGEND: Letter[] = ["p", "o", "a", "f", "-"];

/** Teacher and class. A choice opens the page again with it in the address. */
export function SheetChoices({ view, teachers, classes }: { view: SheetView; teachers: { id: string; name: string }[]; classes: { id: string; name: string }[] }) {
  const router = useRouter(), [pending, start] = useTransition();
  const go = (change: Partial<SheetView>) => start(() => router.push(sheetUrl({ ...view, ...change }), { scroll: false }));
  return (
    <div className="grid min-w-[min(100%,20rem)] flex-1 grid-cols-2 gap-2" aria-busy={pending}>
      {pending && <div role="progressbar" aria-label="Updating" className="going fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-brand" />}
      <select key={`t${view.teacher}`} aria-label="Teacher" defaultValue={view.teacher} onChange={(e) => go({ teacher: e.target.value, cls: "" })} className="field"><option value="">All teachers</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
      <select key={`c${view.cls}`} aria-label="Class" defaultValue={view.cls} onChange={(e) => go({ cls: e.target.value })} className="field"><option value="">All classes</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    </div>
  );
}

/** The month like a spreadsheet: dates on top, a coloured row for each class, its students under it. Names and dates stay in view, and it opens at the newest day. */
export function AttendanceSheet({ sheet, today }: { sheet: MonthSheet; today: string }) {
  const box = useRef<HTMLDivElement>(null), days = daysOf(sheet.month).filter((d) => d <= today);
  useEffect(() => { const b = box.current; if (b) b.scrollLeft = b.scrollWidth; }, [sheet.month]);
  const line = "border-r border-b border-line", pin = "sticky -left-px z-10";
  return (
    <>
      <div ref={box} tabIndex={0} role="region" aria-label="Attendance sheet" className="max-h-[75dvh] overflow-auto overscroll-x-contain rounded-2xl border border-line bg-surface">
        <table className="border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-20"><tr>
            <th scope="col" className={cx(line, pin, "min-w-44 bg-sunken px-3 py-2 text-left font-medium sm:min-w-64")}><span className="flex justify-between gap-3">Name<span className="font-normal text-muted">Came</span></span></th>
            {days.map((d) => <th key={d} scope="col" className={cx(line, "num min-w-11 bg-sunken py-1.5 leading-tight font-medium", d === today && "text-brand-strong")}><span className="block text-xs font-normal text-muted">{dayParts(atNoon(d)).weekday}</span>{Number(d.slice(8))}</th>)}
          </tr></thead>
          {sheet.classes.map((c) => {
            const all = share(c.students.reduce((t, s) => ({ came: t.came + s.came, of: t.of + s.of }), { came: 0, of: 0 }));
            return (
              <tbody key={c.id}>
                <tr className="bg-brand text-on-brand">
                  <th scope="rowgroup" className={cx(pin, "max-w-44 bg-brand px-3 py-2 text-left leading-tight sm:max-w-64")}><span className="flex items-center justify-between gap-3"><span className="min-w-0"><span className="block font-semibold break-words">{c.name}</span><span className="block font-normal">{[c.start && clock(c.start), c.teacher].filter(Boolean).join(", ")}</span></span>{all !== null && <span className="num font-semibold">{all}%</span>}</span></th>
                  {days.map((d, i) => <td key={d} className="num px-0.5 text-center text-xs">{c.days[i] === "n" ? <><span className="block">No</span>class</> : c.days[i] === " " ? "" : <>{c.days[i] === "t" && <span className="block">Test</span>}{c.came[i]}/{c.of[i]}</>}</td>)}
                </tr>
                {c.students.map((s) => {
                  const percent = share(s);
                  return (
                    <tr key={s.id}>
                      <th scope="row" className={cx(line, pin, "max-w-44 bg-surface px-3 py-2 text-left font-medium sm:max-w-64")} title={s.roll ? `${s.name}, ${s.roll}` : s.name}><span className="flex justify-between gap-3"><span className="truncate">{s.name}</span>{percent !== null && <span className={cx("num", percent < LOW ? "font-semibold text-danger" : "font-normal text-muted")}>{percent}%</span>}</span></th>
                      {days.map((d, i) => { const l = s.row[i] as Letter; return <td key={d} className={cx(line, "text-center font-medium", l === " " && isSunday(d) ? "bg-sunken" : LOOK[l][1])}>{LOOK[l][0]}</td>; })}
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
      <ul aria-label="What the letters mean" className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">{LEGEND.map((l) => <li key={l} className="flex items-center gap-2"><span aria-hidden className={cx("grid h-6 min-w-6 place-items-center rounded px-1 font-medium", LOOK[l][1])}>{LOOK[l][0]}</span>{PLAIN_WORD[l]}</li>)}</ul>
      <p className="mt-2 text-sm text-muted">The numbers beside a class say how many came, such as 18/24. Not marked doesn&rsquo;t count as absent. {plural(sheet.classes.length, "class", "classes")} shown.</p>
    </>
  );
}
