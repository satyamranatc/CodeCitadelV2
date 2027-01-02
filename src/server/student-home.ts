import "server-only";
import { addDays, atNoon, clock, slotsOn, weekdayOf, WEEKDAYS, type Slot } from "@/lib/attendance";
import { dayKey, dayParts, plural } from "@/lib/format";
import { COUNTS } from "@/lib/labs";
import { Attempt, AttemptArchive } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import { myAttendanceIn, type TodayClass } from "./attendance";
import { classesOf } from "./once";
import type { studentHome } from "./dashboard";
import { labDays } from "./labs";

type Home = Awaited<ReturnType<typeof studentHome>>;
export interface NextUp { label: string; title: string; text: string; href: string; cta: string; live?: boolean }
export interface Course { id: string; name: string; teacher: string; next: string; percent: number | null; live: boolean; meets: { today: boolean; day: string; slot: Slot } | null }
export interface MonthDay { day: string; n: number; today: boolean; past: boolean; came: boolean; missed: boolean; due: string[] }
export interface Soon { href: string; title: string; kind: string; what: string; at: Date | string | null; urgent: string }

/** What matters most right now: a running class, an unfinished exam, a class on the timetable, then work that is due. */
export function nextUp({ classes, todo }: Pick<Home, "classes" | "todo">, now: TodayClass[]): NextUp {
  const live = classes.find((c) => c.live), writing = todo.find((t) => t.urgent === "In progress"), held = now.filter((x) => x.register?.held !== false), on = held.find((x) => x.phase === "now"), later = held.find((x) => x.phase === "later"), first = todo.find((t) => t !== writing);
  const work = (t: Home["todo"][number]): NextUp => ({ label: t.urgent === "Late" ? "Still to turn in" : t.due ? "Due next" : "Ready for you", title: t.title, text: [t.kind, t.where].filter(Boolean).join(" in "), href: t.href, cta: t.kind === "Assignment" ? "Open assignment" : `Start ${t.kind.toLowerCase()}` });
  const topic = (x: TodayClass) => [x.room && `Room ${x.room}.`, x.next && `Topic: ${x.next}.`].filter(Boolean).join(" ");
  if (writing) return { label: "Your exam is running", title: writing.title, text: "Go back and finish it.", href: writing.href, cta: "Continue exam" };
  if (live) return { label: "Live now", title: live.name, text: "Your class has started.", href: `/classes/${live.id}/live`, cta: "Join live class", live: true };
  if (on) return { label: `In class until ${clock(on.slot.end)}`, title: on.name, text: topic(on), href: `/classes/${on.id}`, cta: "Open class" };
  if (first?.due && +new Date(first.due) - Date.now() < 86_400_000) return work(first);
  if (later) return { label: `Today at ${clock(later.slot.start)}`, title: later.name, text: topic(later), href: `/classes/${later.id}`, cta: "Open class" };
  if (first) return work(first);
  return { label: "All caught up", title: "One question a day?", text: "Nothing is due. Solve the next question in your workbook.", href: "/problems", cta: "Practise" };
}

/** A teacher's next step: what is running, then attendance for the class that is on, then today's next class, then marking. */
export function teacherNext({ classes, running, review }: { classes: { id: string; name: string; live: boolean }[]; running: { id: string; title: string; working: number }[]; review: { href: string; title: string; count: number }[] }, now: TodayClass[]): NextUp {
  const live = classes.find((c) => c.live), busy = running.find((e) => e.working), held = now.filter((x) => x.register?.held !== false), open = (x: TodayClass) => !x.register && x.students > 0;
  const on = held.find((x) => x.phase === "now"), missed = held.findLast((x) => x.phase === "over" && open(x)), later = held.find((x) => x.phase === "later"), waiting = review.reduce((n, r) => n + r.count, 0);
  const about = (x: TodayClass) => [x.room && `Room ${x.room}.`, x.next && `Next topic: ${x.next}.`].filter(Boolean).join(" ");
  if (live) return { label: "Live now", title: live.name, text: "Your class is running.", href: `/classes/${live.id}/live`, cta: "Go to live class", live: true };
  if (busy) return { label: `${plural(busy.working, "student")} writing now`, title: busy.title, text: "Watch how the exam is going.", href: `/exams/${busy.id}/monitor`, cta: "Open monitor" };
  if (on) return { label: `In class until ${clock(on.slot.end)}`, title: on.name, text: about(on), ...(open(on) ? { href: `/classes/${on.id}/attendance`, cta: "Take attendance" } : { href: `/classes/${on.id}`, cta: "Open class" }) };
  if (missed) return { label: "Attendance not taken", title: missed.name, text: `This class ended at ${clock(missed.slot.end)}.`, href: `/classes/${missed.id}/attendance`, cta: "Take attendance" };
  if (later) return { label: `Today at ${clock(later.slot.start)}`, title: later.name, text: about(later), href: `/classes/${later.id}`, cta: "Open class" };
  if (waiting) return { label: "Ready to mark", title: review[0]!.title, text: waiting > review[0]!.count ? `${plural(waiting, "item")} waiting for you in all.` : `${plural(waiting, "item")} waiting for you.`, href: review[0]!.href, cta: "Open" };
  return { label: "All caught up", title: "Set a problem that marks itself", text: "Add a coding problem to a class. Students solve it in Labs and see their marks at once.", href: classes[0] ? `/classes/${classes[0].id}/classwork` : "/classes", cta: "Open classwork" };
}

/** The next time a class meets, within a week. */
function meeting(slots: Slot[], today: string, time: string): Course["meets"] {
  for (let i = 0; i < 8; i++) {
    const day = addDays(today, i), slot = slotsOn(slots, day).find((s) => i > 0 || s.end > time);
    if (slot) return { today: i === 0, day: i === 1 ? "Tomorrow" : WEEKDAYS.find((w) => w.n === weekdayOf(day))!.name, slot };
  }
  return null;
}

/** The month today falls in, Monday first. Blank cells before the first are null. */
export function monthOf(today: string, marks: { day: string; came: boolean }[], due: { at: Date | string; text: string }[]): (MonthDay | null)[] {
  const first = `${today.slice(0, 8)}01`, blank = (weekdayOf(first) + 6) % 7, days: MonthDay[] = [];
  for (let day = first; day.slice(0, 7) === today.slice(0, 7); day = addDays(day, 1)) {
    const own = marks.filter((m) => m.day === day);
    // With two classes on one day, missing either is worth showing.
    days.push({ day, n: Number(day.slice(8)), today: day === today, past: day < today, came: own.length > 0 && own.every((m) => m.came), missed: own.some((m) => !m.came), due: due.filter((d) => dayKey(d.at) === day).map((d) => d.text) });
  }
  return [...Array.from({ length: blank }, () => null), ...days];
}

/** One block of the citadel for each class attended, exam finished and day of coding. */
const blocksFrom = (attended: number, finished: number, days: { seconds: number }[]) => attended + finished + days.filter((d) => d.seconds >= COUNTS).length;
/** The same number by itself, for the moment an exam adds one. Only counts are read, because a whole class opens its exam at once. */
export async function blocksOf(userId: string) {
  const own = { studentId: userId, status: { $ne: "in-progress" as const } }, classes = (await classesOf(userId)).filter((b) => !b.archivedAt);
  const [days, came, now, before] = await Promise.all([labDays(userId), myAttendanceIn(classes.slice(0, 12).map((b) => String(b._id)), userId), Attempt.countDocuments(own), AttemptArchive.countDocuments(own)]);
  return blocksFrom(came.reduce((n, a) => n + a.attended, 0), now + before, days);
}

export async function studentBoard(user: ReadyUser, home: Home, now: TodayClass[]) {
  const { classes, todo, upcoming, week, finished } = home, today = dayKey(new Date()), time = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(11, 16);
  const [days, came] = await Promise.all([labDays(user.id), myAttendanceIn(classes.slice(0, 12).map((c) => c.id), user.id)]);
  const seconds = new Map(days.map((d) => [d.day, d.seconds])), sum = (from: number) => Array.from({ length: 7 }, (_, i) => seconds.get(addDays(today, i - from)) ?? 0).reduce((a, b) => a + b, 0);
  const held = came.reduce((n, a) => n + a.held, 0), attended = came.reduce((n, a) => n + a.attended, 0), p = dayParts(new Date());
  const next = nextUp(home, now);
  const courses: Course[] = classes.map((c) => ({ id: c.id, name: c.name, teacher: c.teacher, next: c.plan?.next ?? "", percent: c.plan ? (c.plan.done / Math.max(1, c.plan.total)) * 100 : null, live: c.live, meets: meeting(c.slots, today, time) }));
  const soon: Soon[] = [
    ...todo.map((t) => ({ href: t.href, title: t.title, kind: t.kind, what: t.kind === "Assignment" ? "due" : "closes", at: t.due, urgent: t.urgent })),
    ...upcoming.map(({ exam: e }) => ({ href: `/exams/${e._id}`, title: e.title, kind: e.kind === "quiz" ? "Quiz" : "Exam", what: "opens", at: e.startDate, urgent: "" })),
  ];
  return {
    next, blocks: blocksFrom(attended, finished, days),
    courses: courses.sort((a, b) => Number(b.live) - Number(a.live) || Number(b.meets?.today ?? false) - Number(a.meets?.today ?? false)).slice(0, 5),
    coding: { before: sum(13), days: Array.from({ length: 7 }, (_, i) => { const day = addDays(today, i - 6); return { day, at: atNoon(day), seconds: seconds.get(day) ?? 0 }; }) },
    month: { title: `${new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date())}`, days: monthOf(today, came.flatMap((a) => a.days.filter((d) => d.mark).map((d) => ({ day: d.day, came: d.mark !== "absent" }))), week.map((w) => ({ at: w.at, text: `${w.title}, ${w.what.toLowerCase()}` }))) },
    // What the banner already says isn't said again beside it.
    soon: soon.filter((s) => s.href !== next.href).sort((a, b) => +new Date(a.at ?? 8e15) - +new Date(b.at ?? 8e15)).slice(0, 5),
    came: held ? { held, attended } : null, day: `${p.weekday}, ${p.day} ${p.month}`, lead: todo.length ? `You have ${plural(todo.length, "thing")} to do.` : "You're all caught up.",
  };
}
