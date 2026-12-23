"use client";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { oldest, viewUrl, type AttendanceView } from "@/lib/attendance-view";
import { Button, cx } from "./ui";

interface Option { id: string; name: string }
/** Teacher, class and student. A choice opens the page again with it in the address. Without JavaScript the same form still works with its button. */
export function AttendanceFilters({ view, teachers, classes }: { view: AttendanceView; teachers: Option[]; classes: Option[] }) {
  const router = useRouter(), [pending, start] = useTransition(), [now, choose] = useOptimistic(view), [text, setText] = useState(view.q), [was, setWas] = useState(view.q);
  // Back, or "Clear filters", changes the search from outside.
  if (was !== view.q) { setWas(view.q); setText(view.q); }
  const go = (change: Partial<AttendanceView>) => start(() => { const next = { ...now, q: text.trim(), page: 1, ...change }; choose(next); router.push(viewUrl(next), { scroll: false }); });
  return (
    <form role="search" action="/attendance" aria-label="Filter attendance" aria-busy={pending} onSubmit={(e) => { e.preventDefault(); go({}); }} className="grid grid-cols-2 gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.6fr)]">
      {pending && <div role="progressbar" aria-label="Updating" className="going fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-brand" />}
      {view.day ? <input type="hidden" name="day" value={view.day} /> : <input type="hidden" name="days" value={view.days} />}<input type="hidden" name="view" value={view.view} />{view.status && <input type="hidden" name="status" value={view.status} />}
      {/* A teacher's classes are different ones, so the class is chosen again. */}
      <select name="teacher" aria-label="Teacher" value={now.teacher} onChange={(e) => go({ teacher: e.target.value, cls: "", ...(now.view === "teachers" && { view: "students" }) })} className="field"><option value="">All teachers</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
      <select name="class" aria-label="Class" value={now.cls} onChange={(e) => go({ cls: e.target.value, ...(now.view === "teachers" && { view: "students" }) })} className="field"><option value="">All classes</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <div className="col-span-2 flex gap-2 lg:col-span-1"><input type="search" name="q" value={text} maxLength={80} onChange={(e) => setText(e.target.value)} aria-label="Find a student" placeholder="Student name or roll number" className="field min-w-0 flex-1" /><Button type="submit" variant="secondary">Search</Button></div>
    </form>
  );
}
/** Any day of the last three months. */
export function OneDay({ view, today }: { view: AttendanceView; today: string }) {
  const router = useRouter(), [pending, start] = useTransition(), min = oldest(today), value = view.day || today;
  return <input type="date" key={value} aria-label="Go to a date" aria-busy={pending} defaultValue={value} min={min} max={today} onChange={(e) => { const day = e.target.value; if (day >= min && day <= today) start(() => router.push(viewUrl(view, { days: 1, day: day === today ? "" : day }), { scroll: false })); }} className={cx("field w-auto!", pending && "opacity-60")} />;
}
