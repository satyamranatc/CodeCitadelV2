import type { Metadata } from "next";
import { AutoRollNote, DayPicker, RegisterForm } from "@/components/attendance";
import { CsvButton } from "@/components/csv-button";
import { FileButtons } from "@/components/file-buttons";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import Link from "@/components/link";
import { Avatar, Badge, cx, Empty, LinkButton, Meter, Panel, Ring, Section, TableWrap, td, th } from "@/components/ui";
import { addDays, atNoon, BACK_DAYS, isDay, LOW, needsCall, slotsOn, span, type Mark } from "@/lib/attendance";
import { dayKey, dayParts, fmtDay, plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { classAttendance, myAttendance, registerFor } from "@/server/attendance";
import { autoRollToday } from "@/server/auto-roll";
import { classForPage, type ClassDoc } from "@/server/classes";
export const metadata: Metadata = { title: "Attendance" };
const LABEL: Record<Mark, [string, "brand" | "gold" | "warn" | "danger" | "neutral"]> = {
  offline: ["Offline", "brand"],
  online: ["Online", "gold"],
  absent: ["Absent", "danger"],
  off: ["Off", "neutral"],
  present: ["Present", "brand"],
  late: ["Late", "warn"],
};

export default async function Attendance({ params, searchParams }: PageProps<"/classes/[id]/attendance">) {
  const user = await requirePageUser();
  const { id } = await params, { batch, canTeach } = await classForPage(id, user);
  if (!canTeach) return <Mine id={id} studentId={user.id} />;
  const asked = (await searchParams).day, today = dayKey(new Date()), first = addDays(today, -BACK_DAYS);
  return <Taking id={id} batch={batch} today={today} first={first} day={isDay(asked) && asked <= today && asked >= first ? asked : today} />;
}

async function Taking({ id, batch, today, first, day }: { id: string; batch: ClassDoc; today: string; first: string; day: string }) {
  const base = `/classes/${id}/attendance`, slots = batch.slots ?? [];
  if (!batch.students.length) return <Empty title="No students yet" action={<LinkButton href={`/classes/${id}/people`}>Add students</LinkButton>}>Once students join, you can take attendance here.</Empty>;
  const [register, all, auto] = await Promise.all([registerFor(batch, day), classAttendance(batch), day === today ? autoRollToday(batch) : null]);
  const p = dayParts(atNoon(day)), time = slotsOn(slots, day), held = all.days.filter((d) => d.held && d.of).slice(-24), when = day === today ? "today" : `on ${fmtDay(atNoon(day))}`;
  // With timings set, the arrows skip the days this class never meets, unless attendance was taken then.
  const known = new Set(all.days.map((d) => d.day)), meets = (d: string) => !slots.length || d === today || known.has(d) || slotsOn(slots, d).length > 0;
  const step = (n: 1 | -1) => { for (let d = addDays(day, n); d >= first && d <= today; d = addDays(d, n)) if (meets(d)) return d; return null; };
  const arrow = (to: string | null, label: string, left: boolean) => { const I = left ? ChevronLeft : ChevronRight, c = "grid size-11 place-items-center rounded-full border border-line bg-surface"; return to ? <Link scroll={false} href={`${base}?day=${to}`} aria-label={label} className={cx(c, "transition-[background-color,scale] hover:bg-sunken active:scale-95")}><I className="size-5" /></Link> : <span aria-hidden className={cx(c, "opacity-40")}><I className="size-5" /></span>; };
  const students = [...all.students].sort((a, b) => Number(needsCall(b)) - Number(needsCall(a)) || (a.percent ?? 101) - (b.percent ?? 101) || a.name.localeCompare(b.name));
  return (
    <div className="space-y-12">
      <section className="max-w-3xl">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {arrow(step(-1), "Earlier day", true)}
          <div className="min-w-0 flex-1 leading-tight sm:flex-none sm:px-2"><h2>{day === today ? "Today" : p.weekday}, {p.day} {p.month}</h2><p className="text-sm text-muted">{time.length ? time.map(span).join(" and ") : slots.length ? "Not a usual class day" : <Link href={`/classes/${id}/settings#timings`} className="text-brand-strong hover:underline">Add this class&rsquo;s timings</Link>}</p></div>
          {arrow(step(1), "Later day", false)}
          <span className="max-sm:hidden sm:ml-auto"><DayPicker base={base} day={day} min={first} max={today} /></span>
        </div>
        {auto && <AutoRollNote auto={auto} />}
        <RegisterForm key={`${day}${register.taken}${register.held}${register.kind}${auto?.state === "open"}`} id={id} day={day} when={when} students={auto?.state === "open" && !register.taken ? register.students.map((x) => ({ ...x, mark: null })) : register.students} taken={register.taken} held={register.held} kind={register.kind} note={register.note} />
        <p className="mt-4 flex items-center justify-between gap-3 text-muted sm:hidden">Go to another date<DayPicker base={base} day={day} min={first} max={today} /></p>
      </section>
      {held.length > 0 && <Section title="So far" end={<div className="flex flex-wrap gap-2"><FileButtons cls={id} csv={false} /><CsvButton name={`${batch.name} attendance`} rows={all.students.map((s) => ({ Student: s.name, "Roll number": s.roll, "Attendance %": s.percent ?? "", Offline: s.offline, Online: s.online, Absent: s.absent, Off: s.off, ...Object.fromEntries(all.days.filter((d) => d.held).map((d) => [`${d.day} (${d.kind === "test" ? "Test" : "Class"})`, s.marks[d.day] ?? ""])) }))} /></div>}>
        <Panel className="mb-5 p-5 sm:p-6"><p className="mb-4 text-muted">How many came, in the last {plural(held.length, "session")}</p><ol className="flex h-28 items-end gap-0.5">{held.map((d, i) => { const v = Math.round((d.here / d.of) * 100); return <li key={d.day} className="group relative flex h-full max-w-12 flex-1 items-end"><Link scroll={false} href={`${base}?day=${d.day}`} aria-label={`${fmtDay(atNoon(d.day))} (${d.kind}): ${d.here} of ${d.of} came`} className="flex size-full items-end"><span className={cx("grow-y block w-full rounded-t-sm transition-colors group-hover:bg-brand-strong", d.day === day ? "bg-brand" : "bg-brand-mid")} style={{ height: `${Math.max(v, 3)}%` }} /></Link><span aria-hidden className={cx("pointer-events-none absolute bottom-full z-10 mb-1 w-max rounded-md bg-ink px-2 py-1 text-sm text-bg opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100", i > held.length / 2 ? "right-0" : "left-0")}>{fmtDay(atNoon(d.day))} · {d.kind === "test" ? "Test" : "Class"} · {d.here} of {d.of}</span></li>; })}</ol></Panel>
        <TableWrap pin>
          <thead><tr>{["Student", "Attendance", "Offline", "Online", "Absent", "Off"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{students.map((s) => <tr key={s.id}><th scope="row" className={cx(td, "text-left font-medium")}><span className="flex items-center gap-3"><Avatar name={s.name} photo={s.photo} className="size-9 text-sm max-sm:hidden" /><span className="leading-snug"><span className="block">{s.name}</span>{s.missedInARow >= 3 && <span className="block text-sm font-medium text-danger">Missed the last {s.missedInARow}</span>}</span></span></th><td className={td}>{s.percent === null ? <span className="text-muted">Not marked yet</span> : <span className="flex min-w-32 items-center gap-3"><span className={cx("num w-11 font-semibold", s.percent < LOW && "text-danger")}>{s.percent}%</span><Meter value={s.percent} tone={s.percent < LOW ? "danger" : "brand"} label={`${s.percent}% attendance`} /></span>}</td><td className={cx(td, "num")}>{s.offline}</td><td className={cx(td, "num")}>{s.online}</td><td className={cx(td, "num")}>{s.absent}</td><td className={cx(td, "num")}>{s.off}</td></tr>)}</tbody>
        </TableWrap>
      </Section>}
    </div>
  );
}

async function Mine({ id, studentId }: { id: string; studentId: string }) {
  const a = await myAttendance(id, studentId);
  if (!a.days.length) return <Empty title="No attendance yet">Your days show up here once your teacher starts taking attendance.</Empty>;
  return (
    <div className="space-y-10">
      {a.percent !== null && <Panel className="flex items-center gap-5 p-5 sm:gap-7 sm:p-7"><Ring value={a.percent} className="size-24 text-xl sm:size-28 sm:text-2xl" /><div><h2>You came to {a.attended} of {plural(a.held, "class", "classes")}</h2><p className="mt-1 text-muted">{[a.late && `Late ${plural(a.late, "time")}`, a.absent && `Absent ${plural(a.absent, "time")}`].filter(Boolean).join(". ") || "You haven't missed one."}</p></div></Panel>}
      <Section title="Day by day"><ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">{a.days.slice(0, 90).map((d) => { const p = dayParts(atNoon(d.day)); return <li key={d.day}><Panel className="p-4"><p className="num text-lg font-semibold">{p.day} {p.month}</p><p className="mb-3 text-sm text-muted">{p.weekday}{d.held && ` · ${d.kind === "test" ? "Test" : "Class"}`}</p>{d.mark ? <Badge tone={LABEL[d.mark][1]}>{LABEL[d.mark][0]}</Badge> : <><Badge>No class</Badge>{d.note && <p className="mt-1.5 text-sm break-words text-muted">{d.note}</p>}</>}</Panel></li>; })}</ul></Section>
    </div>
  );
}
