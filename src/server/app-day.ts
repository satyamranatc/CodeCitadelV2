import "server-only";
import { withKind } from "@/lib/announcement";
import type * as A from "@/lib/app-api";
import { addDays, atNoon, BACK_DAYS, clock, isDay, LOW, needsCall, slotsOn, span } from "@/lib/attendance";
import { dayKey, fmtTimeShort, plural } from "@/lib/format";
import { LANGS, labStats, langOf, spent } from "@/lib/labs";
import { Announcement, Classwork, Submission } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AnnouncementDoc, ClassworkDoc, SubmissionDoc } from "@/lib/types";
import { isStaffRole } from "@/lib/rbac";
import { classAttendance, missing, myAttendance, registerFor, today, weekOf, type TodayClass } from "./attendance";
import { listClasses, type ClassCard, type ClassDoc } from "./classes";
import { inExam } from "./community";
import { resultsForStudent, studentHome, type teacherHome } from "./dashboard";
import { labDays, labProblems, labTasks, labWork } from "./labs";
import { studentBoard, teacherNext } from "./student-home";

/** The parts of the phone app that follow the day: home, timetable, attendance, Labs and reminders. Times are written out here, so the phone only shows them. */
const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);

/* ---- Home ---- */
export async function studentDay(user: ReadyUser, home: Awaited<ReturnType<typeof studentHome>>): Promise<A.StudentDay> {
  const b = await studentBoard(user, home, await today(home.classes)), total = b.coding.days.reduce((n, d) => n + d.seconds, 0), diff = total - b.coding.before;
  return {
    next: { ...b.next, live: Boolean(b.next.live) }, blocks: b.blocks, lead: b.lead,
    coding: { total: spent(total), compare: Math.abs(diff) < 60 ? "About the same as the week before" : `${spent(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than the week before`, any: total + b.coding.before > 0, days: b.coding.days.map((d) => ({ day: d.day, at: d.at.toISOString(), seconds: d.seconds, text: spent(d.seconds) })) },
    soon: b.soon.map((s) => ({ ...s, at: iso(s.at) })), came: b.came,
  };
}
const row = (x: TodayClass): A.TodayRow => ({ key: x.key, id: x.id, name: x.name, teacher: x.teacher, time: span(x.slot), room: x.room, phase: x.phase, students: x.students, register: x.register });
export async function teacherDay(user: ReadyUser, home: Awaited<ReturnType<typeof teacherHome>>): Promise<A.TeacherDay> {
  const [now, away] = await Promise.all([today(home.classes), missing(home.classes)]), next = teacherNext(home, now);
  return { next: { ...next, live: Boolean(next.live) }, today: now.map(row), timed: home.classes.some((c) => c.slots.length), away: away.map((s) => ({ student: s.student, classId: s.classId, name: s.name, photo: s.photo, className: s.className, missed: s.missed })) };
}

/* ---- Timetable ---- */
export async function timetable(user: ReadyUser): Promise<A.Timetable> {
  const classes = await listClasses(user);
  return {
    days: weekOf(classes).map(({ day, at, items }) => ({ day, at: at.toISOString(), items: items.map(({ c, slot }) => ({ key: c.id + slot.start, id: c.id, name: c.name, time: span(slot), sub: [c.room && `Room ${c.room}`, user.role !== "teacher" && c.teacher].filter(Boolean).join(", ") })) })),
    without: !isStaffRole(user.role) ? [] : classes.filter((c) => !c.slots.length).map((c) => ({ id: c.id, name: c.name })), classes: classes.length,
  };
}

/* ---- Attendance ---- */
/** Phones with an older app know only present, late and absent, and stop on any other word. Newer ones read `how`. */
const marked = (m: A.Mark | null | undefined) => ({ mark: m === "offline" || m === "online" ? "present" as const : m === "off" ? null : m ?? null, how: m ?? null });
export async function attendance(user: ReadyUser, batch: ClassDoc, canTeach: boolean, asked: string | null): Promise<A.Attendance> {
  const id = String(batch._id);
  if (!canTeach) { const { days, held, attended, late, absent, percent } = await myAttendance(id, user.id); return { kind: "mine", held, attended, late, absent, percent, days: days.slice(0, 90).map((d) => ({ day: d.day, at: atNoon(d.day).toISOString(), ...marked(d.mark), note: d.note ?? "" })) }; }
  const now = dayKey(new Date()), first = addDays(now, -BACK_DAYS), day = isDay(asked) && asked <= now && asked >= first ? asked : now;
  const [register, all] = await Promise.all([registerFor(batch, day), classAttendance(batch)]), slots = batch.slots ?? [], time = slotsOn(slots, day), known = new Set(all.days.map((d) => d.day));
  // With timings set, the arrows skip the days this class never meets, unless attendance was taken then.
  const meets = (d: string) => !slots.length || d === now || known.has(d) || slotsOn(slots, d).length > 0;
  const step = (n: 1 | -1) => { for (let d = addDays(day, n); d >= first && d <= now; d = addDays(d, n)) if (meets(d)) return d; return null; };
  const { kind: _sessionKind, ...reg } = register;
  void _sessionKind;
  return {
    kind: "take", day, at: atNoon(day).toISOString(), today: day === now, time: time.length ? time.map(span).join(" and ") : slots.length ? "Not a usual class day" : "", before: step(-1), after: step(1), ...reg, students: reg.students.map((s) => ({ ...s, ...marked(s.mark) })),
    all: all.students.filter((s) => s.percent !== null).sort((a, b) => Number(needsCall(b)) - Number(needsCall(a)) || a.percent! - b.percent! || a.name.localeCompare(b.name)).map((s) => ({ id: s.id, name: s.name, photo: s.photo, percent: s.percent!, low: s.percent! < LOW, sub: s.missedInARow >= 3 ? `Missed the last ${s.missedInARow}` : `Came to ${s.attended} of ${s.held}` })),
  };
}

/* ---- Labs. The code itself is written on the website, which the app opens. ---- */
export async function labs(user: ReadyUser): Promise<A.Labs> {
  if (await inExam(user)) return { closed: true };
  const [days, work, tasks, problems] = await Promise.all([labDays(user.id), labWork(user), labTasks(user), labProblems(user)]), s = labStats(days, dayKey(new Date()));
  const look = (key: string) => { const l = langOf(key); return { lang: l?.name ?? key, short: l?.short ?? "", tint: l?.tint ?? "#475569" }; };
  return {
    closed: false, week: spent(s.week), today: spent(s.today), streak: s.streak,
    langs: LANGS.map((l) => ({ ...look(l.key), about: l.about, href: `/labs/new?lang=${l.key}` })),
    problems: problems.map((p) => ({ ...look(p.lang), id: p.id, title: p.title, where: p.where, due: iso(p.due), points: p.points ?? null, href: `/labs/${p.id}` })),
    tasks: tasks.map((t) => ({ ...look(t.lang), id: t.day, title: t.title, text: t.text, where: t.where, href: `/labs/new?class=${t.class}&day=${t.day}` })),
    work: work.slice(0, 12).map((w) => ({ ...look(w.lang), id: w.id, title: w.title, at: w.at, href: `/labs/${w.id}` })),
  };
}

/* ---- Reminders ---- */
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** A phone shouldn't buzz at night: anything between 10 pm and 8 am moves back to 8 the evening before. */
export function awake(at: number) {
  const day = dayKey(new Date(at)), h = new Date(at + 5.5 * HOUR).getUTCHours();
  if (h >= 8 && h < 22) return at;
  return +new Date(`${h < 8 ? addDays(day, -1) : day}T20:00:00+05:30`);
}
/** Each class of the coming week: one reminder before it starts and, for its teacher, one to take attendance when it ends. */
export function classReminders(classes: (Pick<ClassCard, "id" | "name" | "room" | "plan" | "slots" | "students"> & { autoRoll?: boolean })[], teaches: boolean, marked: Map<string, boolean>, from: Date): A.Reminder[] {
  const first = dayKey(from);
  return classes.flatMap((c) => Array.from({ length: 7 }, (_, i) => addDays(first, i)).flatMap((day) => slotsOn(c.slots, day).flatMap((s) => {
    const at = (t: string) => +new Date(`${day}T${t}:00+05:30`), register = day === first ? marked.get(c.id) : undefined;
    if (register === false) return []; // The teacher already said there is no class today.
    return [
      { key: `c:${c.id}:${day}:${s.start}`, at: at(s.start) - 15 * MIN, title: `${c.name} starts at ${clock(s.start)}`, body: [c.room && `Room ${c.room}.`, day === first && c.plan?.next && `Topic: ${c.plan.next}.`].filter(Boolean).join(" ") || "See you in 15 minutes.", href: `/classes/${c.id}` },
      ...(teaches && c.students > 0 && register === undefined ? [{ key: `t:${c.id}:${day}:${s.start}`, at: at(s.end), title: `${c.autoRoll ? "Check" : "Take"} attendance for ${c.name}`, body: c.autoRoll ? "It takes itself. A quick look is enough." : "It takes a few seconds.", href: `/classes/${c.id}/attendance` }] : []),
    ];
  })));
}
/** What the phone should say and when, so the words and rules can change without a new version of the app. */
export async function reminders(user: ReadyUser): Promise<A.Reminders> {
  const now = new Date(), later = (l: A.Reminder[]) => l.filter((r) => r.at > +now).sort((a, b) => a.at - b.at).slice(0, 50);
  const marks = (l: TodayClass[]) => new Map(l.flatMap((x) => (x.register ? [[x.id, x.register.held] as const] : [])));
  if (isStaffRole(user.role)) {
    const classes = user.role === "teacher" ? await listClasses(user) : [];
    return { later: later(classReminders(classes, true, marks(await today(classes)), now)), news: [] };
  }
  const home = await studentHome(user), since = new Date(+now - 3 * DAY), ids = home.classes.map((c) => c.id), nameOf = new Map(home.classes.map((c) => [c.id, c.name]));
  const [results, back, posts] = await Promise.all([
    resultsForStudent(user.id),
    Submission.find({ student: user.id, status: "returned", auto: { $ne: true }, returnedAt: { $gt: since } }).select("classwork batch grade returnedAt").sort({ returnedAt: -1 }).limit(10).lean<SubmissionDoc[]>(),
    /* A Resource or a Casual one never makes a phone ring. It is in the app when they open it. */ Announcement.find({ batchId: { $in: ids }, createdAt: { $gt: since }, kind: { $nin: ["resource", "casual"] } }).select("title message batchId kind").sort({ createdAt: -1 }).limit(10).lean<AnnouncementDoc[]>(),
  ]);
  const titles = new Map((await Classwork.find({ _id: { $in: back.map((b) => b.classwork) } }).select("title").lean<ClassworkDoc[]>()).map((w) => [String(w._id), w.title]));
  const due = home.todo.filter((t) => t.due && +new Date(t.due) > +now).map((t): A.Reminder => { const at = new Date(t.due!); return { key: `d:${t.key}`, at: awake(+at - 3 * HOUR), title: `${t.title} ${t.kind === "Assignment" ? "is due" : "closes"} ${dayKey(at) === dayKey(new Date(awake(+at - 3 * HOUR))) ? "today" : "tomorrow"} at ${fmtTimeShort(at)}`, body: t.where || t.kind, href: t.href }; });
  const opens = home.upcoming.map(({ exam: e }): A.Reminder => ({ key: `o:${e._id}`, at: +new Date(e.startDate), title: `${e.title} is open`, body: `${plural(e.questionCount, "question")}, ${e.duration} minutes.`, href: `/exams/${e._id}` }));
  return {
    later: later([...classReminders(home.classes, false, marks(await today(home.classes)), now), ...due, ...opens]),
    news: [
      ...results.filter((r) => !r.pending && r.exam).slice(0, 20).map(({ attempt: a, exam: e }) => ({ key: `r:${a._id}:${a.attemptNo ?? 1}`, title: "Your result is ready", body: e!.title, href: `/attempts/${a._id}` })),
      ...back.map((b) => ({ key: `b:${b.classwork}:${+new Date(b.returnedAt ?? 0)}`, title: "Your work was returned", body: titles.get(String(b.classwork)) ?? "Open it to see your marks.", href: `/classes/${b.batch}/classwork/${b.classwork}` })),
      ...posts.map((p) => ({ key: `n:${p._id}`, title: withKind(nameOf.get(String(p.batchId)) ?? "New announcement", p.kind), body: p.message.slice(0, 160), href: `/classes/${p.batchId}` })),
    ],
  };
}
