import "server-only";
import { adminEmails } from "@/lib/admins";
import { addDays, atNoon, isAttended, needsCall, tally, type Mark } from "@/lib/attendance";
import { cached } from "@/lib/cached";
import { examPhase } from "@/lib/exam-core";
import { dayKey } from "@/lib/format";
import { Attempt, Batch, Classwork, Exam, LiveSession, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, ExamDoc, Id, RegisterDoc, UserDoc } from "@/lib/types";
import { dayOf, registerId } from "./attendance";
import { trackStudents } from "./track";

const DAY = 86_400_000, MONTH = 30 * DAY, LOW = 40, STRONG = 75, DAYS = 14;
type ExamSum = { _id: Id; count: number; sum: number; strong: number; low: number };
type Class = Pick<BatchDoc, "_id" | "name" | "teacherId" | "students"> & { videos: number };

/** Everything the institute did in 30 days. The database does the counting, so no exam paper is ever loaded, and everyone who looks shares one answer for a minute. */
const institute = () => cached("institute", 60_000, async () => {
  const since = new Date(Date.now() - MONTH), handedIn = { status: { $ne: "in-progress" }, submittedAt: { $gt: since } }, sum = (when: object) => ({ $sum: { $cond: [when, 1, 0] } });
  const [people, waiting, classes, exams, perExam, perDay, perStudent, work, live] = await Promise.all([
    User.find({ $or: [{ role: "teacher", isApproved: true }, { role: "admin" }, { email: { $in: adminEmails() } }] }).select("name photo role").sort({ name: 1 }).lean<UserDoc[]>(),
    User.countDocuments({ role: "teacher", isApproved: false, email: { $nin: adminEmails() } }),
    Batch.aggregate<Class>([{ $match: { archivedAt: null } }, { $project: { name: 1, teacherId: 1, students: 1, videos: { $size: { $ifNull: ["$lectures", []] } } } }]),
    Exam.find({ selfPractice: { $ne: true }, status: { $ne: "draft" } }).select("title subject teacherId status startDate endDate duration").sort({ startDate: -1 }).lean<ExamDoc[]>(),
    Attempt.aggregate<ExamSum>([{ $match: handedIn }, { $group: { _id: "$examId", count: { $sum: 1 }, sum: { $sum: "$percentage" }, strong: sum({ $gte: ["$percentage", STRONG] }), low: sum({ $lt: ["$percentage", LOW] }) } }]),
    Attempt.aggregate<{ _id: { exam: Id; day: string }; count: number }>([{ $match: { ...handedIn, submittedAt: { $gt: new Date(Date.now() - DAYS * DAY) } } }, { $group: { _id: { exam: "$examId", day: { $dateToString: { date: "$submittedAt", format: "%Y-%m-%d", timezone: "Asia/Kolkata" } } }, count: { $sum: 1 } } }]),
    Attempt.aggregate<{ _id: { student: Id; exam: Id }; score: number }>([{ $match: { ...handedIn, "answers.needsReview": { $ne: true } } }, { $group: { _id: { student: "$studentId", exam: "$examId" }, score: { $max: "$percentage" } } }]),
    Classwork.aggregate<{ _id: Id; count: number }>([{ $match: { status: "published", createdAt: { $gt: since } } }, { $group: { _id: "$batch", count: { $sum: 1 } } }]),
    LiveSession.aggregate<{ _id: Id; count: number }>([{ $match: { startedAt: { $gt: since } } }, { $group: { _id: "$teacher", count: { $sum: 1 } } }]),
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

/** Attendance of the last 30 days, for the institute or one teacher: by day, by teacher, by class, and who should get a call. */
export async function attendanceHome(teacher = "") {
  const [all, saved, teachers] = await Promise.all([institute(), registers(), teacherList()]), one = teachers.find((t) => t.id === teacher) ?? null;
  const classes = one ? all.classes.filter((c) => String(c.teacherId) === one.id) : all.classes, own = new Map(classes.map((c) => [String(c._id), c])), rows = saved.filter((r) => own.has(classIdOf(r))), byClass = Map.groupBy(rows, classIdOf);
  const calls = classes.flatMap((c) => {
    const id = String(c._id), marks = new Map<string, Mark[]>(), members = new Set(c.students.map(String));
    for (const r of byClass.get(id) ?? []) for (const m of r.marks) { const s = String(m.student); if (members.has(s)) marks.set(s, [...(marks.get(s) ?? []), m.mark]); }
    return [...marks].flatMap(([student, list]) => { const t = tally(list); return needsCall(t) ? [{ id: student, classId: id, className: c.name, percent: t.percent ?? 0, missed: t.missedInARow }] : []; });
  });
  const names = new Map((await User.find({ _id: { $in: calls.map((c) => c.id) } }).select("name photo").lean<UserDoc[]>()).map((u) => [String(u._id), u])), today = dayKey(new Date()), byDay = Map.groupBy(rows, dayOf);
  return {
    teachers, one, ...came(rows), held: rows.length,
    days: Array.from({ length: DAYS }, (_, i) => { const day = addDays(today, i - DAYS + 1); return { at: atNoon(day).toISOString(), ...came(byDay.get(day) ?? []) }; }),
    byTeacher: teachers.map((t) => { const mine = all.classes.filter((c) => String(c.teacherId) === t.id).map((c) => String(c._id)), list = saved.filter((r) => mine.includes(classIdOf(r))); return { ...t, classes: mine.length, held: list.length, percent: came(list).percent }; }),
    byClass: classes.map((c) => { const list = byClass.get(String(c._id)) ?? []; return { id: String(c._id), name: c.name, students: c.students.length, held: list.length, percent: came(list).percent }; }).sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101)),
    calls: calls.flatMap((c) => { const u = names.get(c.id); return u ? [{ ...c, name: u.name, photo: u.photo }] : []; }).sort((a, b) => b.missed - a.missed || a.percent - b.percent),
  };
}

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
  const scores = Map.groupBy(all.perStudent.filter((s) => examIds.has(String(s._id.exam))), (s) => String(s._id.student));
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
