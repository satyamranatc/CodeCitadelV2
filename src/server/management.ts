import "server-only";
import { adminEmails } from "@/lib/admins";
import { addDays, indiaNow, isAttended, LOW as LOW_CAME, needsCall, splitOf, tally, type Mark } from "@/lib/attendance";
import { rangeOf, unmarkedDays, type AttendanceView } from "@/lib/attendance-view";
import { cached } from "@/lib/cached";
import { examPhase } from "@/lib/exam-core";
import { dayKey } from "@/lib/format";
import { Attempt, Batch, Classwork, Exam, LiveSession, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, ExamDoc, Id, RegisterDoc, UserDoc } from "@/lib/types";
import { dayOf, registerId } from "./attendance";
import { trackStudents } from "./track";

const DAY = 86_400_000, MONTH = 30 * DAY, LOW = 40, STRONG = 75, DAYS = 14;
type Papers = Omit<ExamSum, "_id"> & { _id: { student: Id; exam: Id }; score: number | null };
type ExamSum = { _id: Id; count: number; sum: number; strong: number; low: number };
type Class = Pick<BatchDoc, "_id" | "name" | "teacherId" | "students" | "slots" | "createdAt"> & { videos: number };

/** Everything the institute did in 30 days. The database does the counting, so no exam paper is ever loaded, and everyone who looks shares one answer for a minute. */
const institute = () => cached("institute", 60_000, async () => {
  const since = new Date(Date.now() - MONTH), handedIn = { status: { $ne: "in-progress" }, submittedAt: { $gt: since } }, sum = (when: object) => ({ $sum: { $cond: [when, 1, 0] } });
  const [people, waiting, classes, exams, perExam, perDay, perStudent, work, live] = await Promise.all([
    User.find({ $or: [{ role: "teacher", isApproved: true }, { role: "admin" }, { email: { $in: adminEmails() } }] }).select("name photo role").sort({ name: 1 }).lean<UserDoc[]>(),
    User.countDocuments({ role: "teacher", isApproved: false, email: { $nin: adminEmails() } }),
    Batch.aggregate<Class>([{ $match: { archivedAt: null } }, { $project: { name: 1, teacherId: 1, students: 1, slots: 1, createdAt: 1, videos: { $size: { $ifNull: ["$lectures", []] } } } }]),
    Exam.find({ selfPractice: { $ne: true }, status: { $ne: "draft" } }).select("title subject teacherId status startDate endDate duration batches").sort({ startDate: -1 }).lean<ExamDoc[]>(),
    Attempt.aggregate<ExamSum>([{ $match: handedIn }, { $group: { _id: "$examId", count: { $sum: 1 }, sum: { $sum: "$percentage" }, strong: sum({ $gte: ["$percentage", STRONG] }), low: sum({ $lt: ["$percentage", LOW] }) } }]),
    Attempt.aggregate<{ _id: { exam: Id; day: string }; count: number }>([{ $match: { ...handedIn, submittedAt: { $gt: new Date(Date.now() - DAYS * DAY) } } }, { $group: { _id: { exam: "$examId", day: { $dateToString: { date: "$submittedAt", format: "%Y-%m-%d", timezone: "Asia/Kolkata" } } }, count: { $sum: 1 } } }]),
    // A paper that still waits for the teacher counts as handed in, but not as somebody's score.
    Attempt.aggregate<Papers>([{ $match: handedIn }, { $group: { _id: { student: "$studentId", exam: "$examId" }, score: { $max: { $cond: [{ $in: [true, { $ifNull: ["$answers.needsReview", []] }] }, null, "$percentage"] } }, count: { $sum: 1 }, sum: { $sum: "$percentage" }, strong: sum({ $gte: ["$percentage", STRONG] }), low: sum({ $lt: ["$percentage", LOW] }) } }]),
    Classwork.aggregate<{ _id: Id; count: number }>([{ $match: { status: "published", createdAt: { $gt: since } } }, { $group: { _id: "$batch", count: { $sum: 1 } } }]),
    LiveSession.aggregate<{ _id: Id; count: number }>([{ $match: { startedAt: { $gt: since }, open: { $ne: true } } }, { $group: { _id: "$teacher", count: { $sum: 1 } } }]),
  ]);
  return { people, waiting, classes, exams, perExam, perDay, perStudent, work, live };
});

/** Every register of the last 30 days. Its id is the class and the day, so the ids are worked out here and nothing has to be searched. */
const registers = () => cached("institute:registers", 60_000, async () => {
  const { classes } = await institute(), today = dayKey(new Date()), days = Array.from({ length: 30 }, (_, i) => addDays(today, -i));
  return Register.find({ _id: { $in: classes.flatMap((c) => days.map((d) => registerId(String(c._id), d))) }, held: true }).select("marks.student marks.mark").sort({ _id: 1 }).lean<RegisterDoc[]>();
});
const came = (rows: RegisterDoc[]) => { let here = 0, of = 0; for (const r of rows) for (const m of r.marks) if (m.mark !== "off") { of++; if (isAttended(m.mark)) here++; } return { here, of, percent: of ? Math.round((here / of) * 100) : null }; };
const classIdOf = (r: Pick<RegisterDoc, "_id">) => r._id.slice(0, -11);

/** The teachers a page can be narrowed to: everyone who has a class. */
export async function teacherList() {
  const { people, classes } = await institute(), has = new Set(classes.map((c) => String(c.teacherId)));
  return people.filter((p) => has.has(String(p._id))).map((p) => ({ id: String(p._id), name: p.name, photo: p.photo }));
}

/** Attendance of the last 30 days for a home page, for the institute or one teacher: how many came, and who should get a call. */
export async function attendanceHome(teacher = "") {
  const [all, saved, teachers] = await Promise.all([institute(), registers(), teacherList()]), one = teachers.find((t) => t.id === teacher) ?? null;
  const classes = one ? all.classes.filter((c) => String(c.teacherId) === one.id) : all.classes, own = new Set(classes.map((c) => String(c._id))), rows = saved.filter((r) => own.has(classIdOf(r))), byClass = Map.groupBy(rows, classIdOf);
  const calls = classes.flatMap((c) => {
    const id = String(c._id), marks = new Map<string, Mark[]>(), members = new Set(c.students.map(String));
    for (const r of byClass.get(id) ?? []) for (const m of r.marks) { const s = String(m.student); if (members.has(s)) marks.set(s, [...(marks.get(s) ?? []), m.mark]); }
    return [...marks].flatMap(([student, list]) => { const t = tally(list); return needsCall(t) ? [{ id: student, classId: id, className: c.name, percent: t.percent ?? 0, missed: t.missedInARow }] : []; });
  });
  const names = new Map((await User.find({ _id: { $in: calls.map((c) => c.id) } }).select("name photo").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
  const known = calls.flatMap((c) => { const u = names.get(c.id); return u ? [{ ...c, name: u.name, photo: u.photo }] : []; }).sort((a, b) => b.missed - a.missed || a.percent - b.percent);
  // Someone who stays away from two classes is still one person to call.
  return { ...came(rows), held: rows.length, calls: known, away: new Set(known.map((c) => c.id)).size };
}

/** Every register from one day to another, also the days saved as "no class". Each class is one step along the id index. */
const registersBetween = (from: string, to: string) => cached(`institute:registers:${from}:${to}`, 60_000, async () => {
  const { classes } = await institute();
  return classes.length ? Register.find({ $or: classes.map((c) => ({ _id: { $gte: registerId(String(c._id), from), $lte: registerId(String(c._id), to) } })) }).select("held marks.student marks.mark").sort({ _id: 1 }).lean<RegisterDoc[]>() : [];
});
/** Names of everyone in a class, to search in and to sort by. Photos are read later, only for the page that is shown. */
const members = () => cached("institute:members", 60_000, async () => {
  const { classes } = await institute();
  return new Map((await User.find({ _id: { $in: [...new Set(classes.flatMap((c) => c.students.map(String)))] } }).select("name rollNumber").lean<UserDoc[]>()).map((u) => [String(u._id), { name: u.name, roll: u.rollNumber ?? "" }]));
});

export interface AttendanceStudent { id: string; name: string; roll: string; photo?: string; /** The class to open: the one that needs a call, if any. */ classId: string; classes: string[]; held: number; attended: number; absent: number; off: number; percent: number | null; missed: number; missedIn: string; call: boolean; mark: Mark | null }
/** The attendance page of management. Every number is counted from the saved registers, and follows the period, teacher, class and search together. */
export async function attendanceReport(v: AttendanceView, now = new Date()) {
  const today = dayKey(now), { from, to } = rangeOf(v, today);
  // A longer look back has nothing to be compared with, so it doesn't read twice as much.
  const compares = !v.day && (v.days === 7 || v.days === 30), before = compares ? addDays(from, -v.days) : from;
  const [all, saved, teachers, names] = await Promise.all([institute(), registersBetween(before, to), teacherList(), members()]);
  const teacher = teachers.find((t) => t.id === v.teacher) ?? null, taught = teacher ? all.classes.filter((c) => String(c.teacherId) === teacher.id) : all.classes, cls = taught.find((c) => String(c._id) === v.cls) ?? null;
  const said = v.q.toLowerCase(), found = said ? new Set([...names].filter(([, p]) => p.name.toLowerCase().includes(said) || p.roll.toLowerCase().includes(said)).map(([id]) => id)) : null;
  const classes = (cls ? [cls] : taught).filter((c) => !found || c.students.some((s) => found.has(String(s)))), own = new Set(classes.map((c) => String(c._id)));

  // With a search, only those students' marks are counted anywhere below.
  const scoped = saved.filter((r) => own.has(classIdOf(r))).map((r) => (found ? { ...r, marks: r.marks.filter((m) => found.has(String(m.student))) } : r));
  const inRange = scoped.filter((r) => dayOf(r) >= from), rows = inRange.filter((r) => r.held), byClass = Map.groupBy(rows, classIdOf), byDay = Map.groupBy(rows, dayOf), total = came(rows);
  const past = compares ? came(scoped.filter((r) => r.held && dayOf(r) < from)).percent : null;

  const people = new Map<string, { classId: string; name: string; marks: Mark[] }[]>();
  for (const c of classes) {
    const id = String(c._id), marks = new Map<string, Mark[]>();
    for (const r of byClass.get(id) ?? []) for (const m of r.marks) { const s = String(m.student), l = marks.get(s); if (l) l.push(m.mark); else marks.set(s, [m.mark]); }
    // Only who is in the class today. Someone who left doesn't need a call.
    for (const s of new Set(c.students.map(String))) if (names.has(s) && (!found || found.has(s))) people.set(s, [...(people.get(s) ?? []), { classId: id, name: c.name, marks: marks.get(s) ?? [] }]);
  }
  const students: AttendanceStudent[] = [...people].map(([id, list]) => {
    const each = list.map((l) => ({ ...l, t: tally(l.marks) })), t = tally(each.flatMap((e) => e.marks)), calls = v.days > 1 ? each.filter((e) => needsCall(e.t)) : [];
    const worst = [...(calls.length ? calls : each)].sort((a, b) => b.t.missedInARow - a.t.missedInARow || (a.t.percent ?? 101) - (b.t.percent ?? 101))[0]!, marks = each.flatMap((e) => e.marks);
    return { id, ...names.get(id)!, classId: worst.classId, classes: list.map((l) => l.name), held: t.held, attended: t.attended, absent: t.absent, off: t.off, percent: t.percent, missed: worst.t.missedInARow, missedIn: worst.name, call: calls.length > 0, mark: marks.length === 1 ? marks[0]! : null };
  }).sort((a, b) => Number(b.call) - Number(a.call) || (b.call ? b.missed - a.missed : 0) || (a.percent ?? 101) - (b.percent ?? 101) || b.absent - a.absent || a.name.localeCompare(b.name));

  const nameOf = new Map(all.people.map((p) => [String(p._id), p.name])), done = new Set(inRange.map((r) => r._id)), time = indiaNow(now).time;
  const perClass = classes.map((c) => {
    const id = String(c._id), list = byClass.get(id) ?? [];
    return { id, name: c.name, teacher: nameOf.get(String(c.teacherId)) ?? "", teacherId: String(c.teacherId), students: found ? c.students.filter((s) => found.has(String(s))).length : c.students.length, held: list.length, ...came(list), /** Who came on the last marked day, or on the one day that was asked for. */ last: list.length ? { day: dayOf(list.at(-1)!), ...splitOf(list.at(-1)!.marks) } : null, timed: Boolean(c.slots?.length),
      unmarked: c.students.length ? unmarkedDays(c.slots, { from, to, since: c.createdAt ? dayKey(c.createdAt) : from, today, time }, (d) => done.has(registerId(id, d))) : [] };
  }).sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101) || a.name.localeCompare(b.name));

  // Ninety bars are too thin to read or to tap, so a long look is drawn week by week.
  const step = v.days === 90 ? 7 : 1, chart: { from: string; to: string; here: number; of: number; percent: number | null }[] = [];
  if (v.days > 1) for (let end = to; end >= from; end = addDays(end, -step)) { const first = addDays(end, 1 - step), start = first > from ? first : from, days = Array.from({ length: step }, (_, i) => addDays(start, i)).filter((d) => d <= end); chart.unshift({ from: start, to: end, ...came(days.flatMap((d) => byDay.get(d) ?? [])) }); }
  return {
    today, from, to, teachers, teacher, cls: cls && { id: String(cls._id), name: cls.name }, options: taught.map((c) => ({ id: String(c._id), name: c.name })).sort((a, b) => a.name.localeCompare(b.name)), any: all.classes.length > 0,
    ...total, held: rows.length, split: splitOf(rows.flatMap((r) => r.marks)), change: total.percent !== null && past !== null ? total.percent - past : null, chart,
    students, calls: students.filter((s) => s.call).length, absent: students.filter((s) => s.absent > 0).length,
    classes: perClass, low: perClass.filter((c) => c.percent !== null && c.percent < LOW_CAME).length,
    unmarked: perClass.filter((c) => c.unmarked.length).sort((a, b) => b.unmarked.length - a.unmarked.length), missing: perClass.reduce((n, c) => n + c.unmarked.length, 0), /** Without timings nobody can say which days were forgotten. */ untimed: perClass.filter((c) => !c.timed && c.students > 0).length,
    byTeacher: teachers.flatMap((t) => { const mine = perClass.filter((c) => c.teacherId === t.id), sum = mine.reduce((n, c) => ({ here: n.here + c.here, of: n.of + c.of }), { here: 0, of: 0 }); return mine.length ? [{ ...t, classes: mine.length, held: mine.reduce((n, c) => n + c.held, 0), unmarked: mine.reduce((n, c) => n + c.unmarked.length, 0), percent: sum.of ? Math.round((sum.here / sum.of) * 100) : null }] : []; }).sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101) || a.name.localeCompare(b.name)),
  };
}
export type AttendanceReport = Awaited<ReturnType<typeof attendanceReport>>;
/** Photos of the few people on one page of a list. */
export const photosOf = async (ids: string[]) => new Map((await User.find({ _id: { $in: ids } }).select("photo").lean<UserDoc[]>()).map((u) => [String(u._id), u.photo]));

/** What management opens the app to: how teaching and learning go, for everyone or for one teacher. It only reads. */
export async function managementHome(user: ReadyUser, teacher: string) {
  const [all, tracked, saved] = await Promise.all([institute(), cached("institute:students", 60_000, () => trackStudents(user)), registers()]), quiet = new Map(tracked.rows.map((r) => [r.id, r.quiet])), byClass = Map.groupBy(saved, classIdOf);
  const cameIn = (list: Class[]) => came(list.flatMap((c) => byClass.get(String(c._id)) ?? [])).percent;
  const practising = (ids: Iterable<string>) => { const known = [...ids].filter((id) => quiet.has(id)); return known.length ? Math.round((known.filter((id) => !quiet.get(id)).length / known.length) * 100) : null; };
  const sums = new Map(all.perExam.map((e) => [String(e._id), e])), work = new Map(all.work.map((w) => [String(w._id), w.count])), live = new Map(all.live.map((l) => [String(l._id), l.count]));
  const total = (exams: ExamDoc[]) => exams.reduce((t, e) => { const s = sums.get(String(e._id)); return s ? { count: t.count + s.count, sum: t.sum + s.sum, strong: t.strong + s.strong, low: t.low + s.low } : t; }, { count: 0, sum: 0, strong: 0, low: 0 });
  const mean = (t: { count: number; sum: number }) => (t.count ? Math.round(t.sum / t.count) : null);
  const rows = all.people.map((p) => {
    const id = String(p._id), classes = all.classes.filter((c) => String(c.teacherId) === id), exams = all.exams.filter((e) => String(e.teacherId) === id), t = total(exams);
    return { id, name: p.name, photo: p.photo, role: p.role, classes: classes.length, students: new Set(classes.flatMap((c) => c.students.map(String))).size, exams: exams.filter((e) => +new Date(e.startDate) > Date.now() - MONTH).length, papers: t.count, average: mean(t), came: cameIn(classes), practising: practising(new Set(classes.flatMap((c) => c.students.map(String)))), live: live.get(id) ?? 0, shared: classes.reduce((n, c) => n + (work.get(String(c._id)) ?? 0), 0), videos: classes.reduce((n, c) => n + c.videos, 0) };
    // The Architect is a teacher here only when a class is theirs.
  }).filter((r) => r.role === "teacher" || r.classes > 0 || r.exams > 0);

  const one = rows.find((r) => r.id === teacher) ?? null, classes = one ? all.classes.filter((c) => String(c.teacherId) === one.id) : all.classes, exams = one ? all.exams.filter((e) => String(e.teacherId) === one.id) : all.exams;
  const examIds = new Set(exams.map((e) => String(e._id))), studentIds = new Set(classes.flatMap((c) => c.students.map(String))), marks = total(exams), perDay = new Map<string, number>();
  for (const d of all.perDay) if (examIds.has(String(d._id.exam))) perDay.set(d._id.day, (perDay.get(d._id.day) ?? 0) + d.count);
  const learners = tracked.rows.filter((r) => studentIds.has(r.id)), byId = new Map(learners.map((r) => [r.id, r]));
  const scores = Map.groupBy(all.perStudent.filter((s): s is Papers & { score: number } => s.score !== null && examIds.has(String(s._id.exam))), (s) => String(s._id.student));
  // Two exams or more, so one bad day doesn't put a name on this list.
  const low = [...scores].flatMap(([id, l]) => { const r = byId.get(id), average = Math.round(l.reduce((n, s) => n + s.score, 0) / l.length); return r && l.length > 1 && average < 50 ? [{ id, name: r.name, photo: r.photo, classId: r.classId, className: r.className, average, exams: l.length }] : []; }).sort((a, b) => a.average - b.average);
  return {
    teachers: rows, one, waiting: all.waiting, classes: classes.length, students: studentIds.size, papers: marks.count, average: mean(marks), came: cameIn(classes), practising: practising(studentIds),
    /** Each class of the one teacher being looked at. */ own: one ? classes.map((c) => ({ id: String(c._id), name: c.name, students: c.students.length, came: cameIn([c]), practising: practising(c.students.map(String)) })) : [],
    live: one ? one.live : all.live.reduce((n, l) => n + l.count, 0),
    open: exams.filter((e) => examPhase(e) === "open").length, practised: learners.filter((r) => !r.quiet).length, tracked: learners.length, low,
    quiet: learners.filter((r) => r.quiet), keen: [...learners].filter((r) => r.week > 0).sort((a, b) => b.week - a.week).slice(0, 5),
    bands: [{ label: `${STRONG}% or more`, count: marks.strong }, { label: `${LOW} to ${STRONG - 1}%`, count: marks.count - marks.strong - marks.low }, { label: `Below ${LOW}%`, count: marks.low }],
    days: Array.from({ length: DAYS }, (_, i) => { const at = new Date(Date.now() - (DAYS - 1 - i) * DAY); return { at: at.toISOString(), count: perDay.get(dayKey(at)) ?? 0 }; }),
    exams: exams.slice(0, 40).map((e) => { const s = sums.get(String(e._id)); return { id: String(e._id), title: e.title, subject: e.subject, at: new Date(e.startDate).toISOString(), phase: examPhase(e), papers: s?.count ?? 0, average: s ? mean(s) : null, teacher: rows.find((r) => r.id === String(e.teacherId))?.name ?? "" }; }),
  };
}

const NONE = { count: 0, sum: 0, strong: 0, low: 0 };
const add = (l: Omit<ExamSum, "_id">[]) => l.reduce((t, s) => ({ count: t.count + s.count, sum: t.sum + s.sum, strong: t.strong + s.strong, low: t.low + s.low }), NONE);
const mean = (t: { count: number; sum: number }) => (t.count ? Math.round(t.sum / t.count) : null);
/** How exams went in 30 days: the whole institute, then one teacher, then one of their classes. In a class only its own students count, also when two classes wrote the same exam. */
export async function examsReport(teacherId: string, classId: string) {
  const [all, teachers, names] = await Promise.all([institute(), teacherList(), members()]), since = Date.now() - MONTH;
  const known = new Map(all.classes.map((c) => [String(c._id), c])), nameOf = new Map(all.people.map((p) => [String(p._id), p]));
  // Somebody without a class can still have set an exam.
  const setters = [...new Set([...teachers.map((t) => t.id), ...all.exams.map((e) => String(e.teacherId))])].flatMap((id) => { const p = nameOf.get(id); return p ? [{ id, name: p.name, photo: p.photo }] : []; }).sort((a, b) => a.name.localeCompare(b.name));
  const cls = known.get(classId) ?? null, teacher = setters.find((t) => t.id === (cls ? String(cls.teacherId) : teacherId)) ?? null;
  const papersOf = Map.groupBy(all.perStudent, (p) => String(p._id.exam)), forClass = (e: ExamDoc, id: string) => (e.batches ?? []).some((b) => String(b) === id);
  const papers = (exams: ExamDoc[], only?: Set<string>) => exams.flatMap((e) => (papersOf.get(String(e._id)) ?? []).filter((p) => !only || only.has(String(p._id.student))));
  const recent = (l: ExamDoc[]) => l.filter((e) => +new Date(e.startDate) > since && examPhase(e) !== "upcoming"), open = (l: ExamDoc[]) => l.filter((e) => examPhase(e) === "open").length;
  const place = (exams: ExamDoc[], only?: Set<string>) => { const t = add(papers(exams, only)); return { exams: recent(exams).length, open: open(exams), papers: t.count, average: mean(t) }; };
  const inClass = (c: Class) => new Set(c.students.map(String)), worst = <T extends { average: number | null; name: string }>(l: T[]) => l.sort((a, b) => (a.average ?? 101) - (b.average ?? 101) || a.name.localeCompare(b.name));

  const exams = all.exams.filter((e) => (cls ? forClass(e, classId) : !teacher || String(e.teacherId) === teacher.id)), only = cls ? inClass(cls) : undefined, own = papers(exams, only), total = add(own);
  const scores = Map.groupBy(own.filter((p) => p.score !== null), (p) => String(p._id.student)), averageOf = (id: string) => { const l = scores.get(id); return l ? Math.round(l.reduce((n, p) => n + p.score!, 0) / l.length) : null; };
  const given = new Set(recent(exams).map((e) => String(e._id))), taken = Map.groupBy(own.filter((p) => given.has(String(p._id.exam))), (p) => String(p._id.student));
  const list = (l: ExamDoc[]) => l.slice(0, 40).map((e) => { const t = add(papers([e], only)); return { id: String(e._id), title: e.title, subject: e.subject, at: new Date(e.startDate).toISOString(), phase: examPhase(e), papers: t.count, average: mean(t), teacher: nameOf.get(String(e.teacherId))?.name ?? "" }; });
  const taught = teacher ? all.classes.filter((c) => String(c.teacherId) === teacher.id) : [];
  return {
    teacher, cls: cls && { id: classId, name: cls.name }, papers: total.count, average: mean(total), given: given.size, open: open(exams),
    bands: [{ label: `${STRONG}% or more`, count: total.strong }, { label: `${LOW} to ${STRONG - 1}%`, count: total.count - total.strong - total.low }, { label: `Below ${LOW}%`, count: total.low }],
    // Two exams or more, so one bad day doesn't put a name on this list.
    low: [...scores].flatMap(([id, l]) => { const average = averageOf(id)!, p = names.get(id), at = all.classes.find((c) => (!teacher || String(c.teacherId) === teacher.id) && c.students.some((s) => String(s) === id)); return p && at && l.length > 1 && average < 50 ? [{ id, name: p.name, classId: String(at._id), className: at.name, average, exams: l.length }] : []; }).sort((a, b) => a.average - b.average || a.name.localeCompare(b.name)),
    teachers: teacher ? [] : worst(setters.map((t) => ({ ...t, ...place(all.exams.filter((e) => String(e.teacherId) === t.id)) }))),
    classes: worst(taught.map((c) => ({ id: String(c._id), name: c.name, students: c.students.length, ...place(all.exams.filter((e) => forClass(e, String(c._id))), inClass(c)) }))),
    students: cls ? worst([...inClass(cls)].flatMap((id) => { const p = names.get(id); return p ? [{ id, name: p.name, taken: taken.get(id)?.length ?? 0, average: averageOf(id) }] : []; })) : [],
    exams: cls ? list(exams) : [],
    /** Open to everyone, or for a class that is closed by now: they belong to no card. */ others: teacher && !cls ? list(exams.filter((e) => !(e.batches ?? []).some((b) => known.has(String(b))))) : [],
  };
}
