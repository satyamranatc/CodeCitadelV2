import "server-only";
import { addDays, atNoon, computeClassEndMarks, isAttended, overlaps, slotsOn, tally, type Here, type Mark, type SessionKind, type Slot } from "@/lib/attendance";
import { dayKey } from "@/lib/format";
import { AutoRoll, Batch, LiveSession, Register, User } from "@/lib/models";
import type { BatchDoc, Id, LiveSessionDoc, RegisterDoc, UserDoc } from "@/lib/types";
import type { ClassCard } from "./classes";
import { writersAmong } from "./community";

export const registerId = (classId: string, day: string) => `${classId.toLowerCase()}:${day}`;
export const dayOf = (r: Pick<RegisterDoc, "_id">) => r._id.slice(-10);
/** Every register of a class. "~" sorts after any date. */
const ofClass = (classId: string) => ({ _id: { $gt: registerId(classId, ""), $lt: registerId(classId, "~") } });

/** The names on a day's register with the marks already saved, if any. */
export async function registerFor(batch: Pick<BatchDoc, "_id" | "students">, day: string) {
  const [saved, people] = await Promise.all([
    Register.findById(registerId(String(batch._id), day)).lean<RegisterDoc>(),
    User.find({ _id: { $in: batch.students } }).select("name rollNumber photo").sort({ name: 1 }).lean<UserDoc[]>(),
  ]);
  const marks = new Map(saved?.marks.map((m) => [String(m.student), m.mark]));
  return {
    taken: Boolean(saved), held: saved?.held ?? true, kind: (saved?.kind ?? "class") as SessionKind, note: saved?.note ?? "",
    // Someone who joined after the register was taken has no mark until the teacher gives one.
    students: people.map((p) => ({ id: String(p._id), name: p.name, photo: p.photo, roll: p.rollNumber ?? "", mark: marks.get(String(p._id)) ?? (saved?.held ? null : "offline" as Mark) })),
  };
}

/** Each student's attendance over a class's whole life, and the dates held. For the teacher. */
export async function classAttendance(batch: Pick<BatchDoc, "_id" | "students">) {
  const [registers, people] = await Promise.all([
    Register.find({ ...ofClass(String(batch._id)) }).sort({ _id: 1 }).lean<RegisterDoc[]>(),
    User.find({ _id: { $in: batch.students } }).select("name rollNumber photo").sort({ name: 1 }).lean<UserDoc[]>(),
  ]);
  const held = registers.filter((r) => r.held), marks = new Map<string, Map<string, Mark>>();
  for (const r of held) for (const m of r.marks) { const s = String(m.student); if (!marks.has(s)) marks.set(s, new Map()); marks.get(s)!.set(dayOf(r), m.mark); }
  return {
    days: registers.map((r) => {
      const active = r.marks.filter((m) => m.mark !== "off");
      return { day: dayOf(r), held: r.held, kind: (r.kind ?? "class") as SessionKind, note: r.note, here: active.filter((m) => isAttended(m.mark)).length, of: active.length };
    }),
    students: people.map((p) => { const own = marks.get(String(p._id)) ?? new Map<string, Mark>(); return { id: String(p._id), name: p.name, photo: p.photo, roll: p.rollNumber ?? "", marks: Object.fromEntries(own) as Record<string, Mark>, ...tally([...own.values()]) }; }),
  };
}

/** One student's own days in a class, newest first. Nobody else's marks are read. */
export async function myAttendance(classId: string, studentId: string) {
  return (await myAttendanceIn([classId], studentId))[0]!;
}
/** The same for several classes, in one read however many there are. */
export async function myAttendanceIn(classIds: string[], studentId: string) {
  if (!classIds.length) return [];
  const all = await Register.find({ $or: classIds.map(ofClass) }).select({ held: 1, kind: 1, note: 1, marks: { $elemMatch: { student: studentId } } }).sort({ _id: 1 }).lean<RegisterDoc[]>(), byClass = Map.groupBy(all, (r) => r._id.slice(0, -11));
  return classIds.map((id) => mine(byClass.get(id.toLowerCase()) ?? []));
}
function mine(rows: RegisterDoc[]) {
  const days = rows.map((r) => ({ day: dayOf(r), held: r.held, kind: (r.kind ?? "class") as SessionKind, note: r.note, mark: r.held ? r.marks?.[0]?.mark ?? null : null })).filter((d) => !d.held || d.mark);
  return { days: days.reverse(), ...tally(rows.flatMap((r) => (r.held && r.marks?.[0] ? r.marks[0].mark : []))) };
}

export interface TodayClass { key: string; id: string; name: string; teacher: string; room: string; next: string; slot: Slot; phase: "later" | "now" | "over"; live: boolean; students: number; register: { held: boolean; note: string; here: number; of: number } | null }
/** The classes on today's timetable, in order. */
export async function today(classes: ClassCard[]): Promise<TodayClass[]> {
  const day = dayKey(new Date()), time = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(11, 16);
  const own = classes.flatMap((c) => slotsOn(c.slots, day).map((slot) => ({ c, slot }))).sort((a, b) => a.slot.start.localeCompare(b.slot.start) || a.c.name.localeCompare(b.c.name));
  if (!own.length) return [];
  const saved = new Map((await Register.find({ _id: { $in: [...new Set(own.map((o) => registerId(o.c.id, day)))] } }).lean<RegisterDoc[]>()).map((r) => [r._id, r]));
  return own.map(({ c, slot }) => {
    const r = saved.get(registerId(c.id, day));
    return {
      key: `${c.id}${slot.start}`, id: c.id, name: c.name, teacher: c.teacher, room: c.room, next: c.plan?.next ?? "", slot, live: c.live, students: c.students,
      phase: time < slot.start ? "later" : time < slot.end ? "now" : "over", register: r ? { held: r.held, note: r.note, here: r.marks.filter((m) => isAttended(m.mark)).length, of: r.marks.filter((m) => m.mark !== "off").length } : null,
    };
  });
}

/** Students of these classes who have missed the last three classes in a row, from the past month. */
export async function missing(classes: ClassCard[]) {
  const from = addDays(dayKey(new Date()), -30);
  const perClass = await Promise.all(classes.slice(0, 30).map(async (c) => {
    const rows = await Register.find({ _id: { $gte: registerId(c.id, from), $lt: `${c.id}:~` }, held: true }).sort({ _id: -1 }).limit(12).lean<RegisterDoc[]>();
    const marks = new Map<string, Mark[]>();
    for (const r of rows.reverse()) for (const m of r.marks) marks.set(String(m.student), [...(marks.get(String(m.student)) ?? []), m.mark]);
    return [...marks].map(([student, l]) => ({ student, classId: c.id, className: c.name, missed: tally(l).missedInARow })).filter((x) => x.missed >= 3);
  }));
  const all = perClass.flat().sort((a, b) => b.missed - a.missed).slice(0, 8);
  if (!all.length) return [];
  const members = new Set((await Batch.find({ _id: { $in: all.map((x) => x.classId) } }).select("students").lean<BatchDoc[]>()).flatMap((b) => b.students.map((s) => `${b._id}${s}`)));
  const names = new Map((await User.find({ _id: { $in: all.map((x) => x.student) } }).select("name photo").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
  return all.filter((x) => names.has(x.student) && members.has(x.classId + x.student)).map((x) => ({ ...x, name: names.get(x.student)!.name, photo: names.get(x.student)!.photo }));
}

/** Other current classes that need the same room or the same teacher at the same time. */
export async function clashes(batch: { _id: Id; teacherId: Id; room?: string }, slots: Slot[]) {
  const room = batch.room?.trim().toLowerCase();
  const others = await Batch.find({ _id: { $ne: batch._id }, archivedAt: null, "slots.0": { $exists: true } }).select("name room teacherId slots").lean<BatchDoc[]>();
  return others.flatMap((o) => {
    if (!o.slots?.some((a) => slots.some((b) => overlaps(a, b)))) return [];
    const same = String(o.teacherId) === String(batch.teacherId) ? "teacher" as const : room && o.room?.trim().toLowerCase() === room ? "room" as const : null;
    return same ? [{ name: o.name, same }] : [];
  });
}

/** The seven days from today, each with its classes. */
export const weekOf = (classes: ClassCard[]) => {
  const first = dayKey(new Date());
  return Array.from({ length: 7 }, (_, i) => { const day = addDays(first, i); return { day, at: atNoon(day), items: classes.flatMap((c) => slotsOn(c.slots, day).map((slot) => ({ c, slot }))).sort((a, b) => a.slot.start.localeCompare(b.slot.start)) }; });
};

/**
 * Marks one student as here in today's register, and says how it stands there. A whole class can tap in the same second, so every step
 * is one write that loses nobody else's mark. Someone the register already has as here keeps that mark.
 */
export async function markHere(classId: string, student: string, teacher: Id | string, how: Here): Promise<Here> {
  const _id = registerId(classId, dayKey(new Date())), CAME = ["offline", "online", "present", "late"];
  // Two people can be first at once. The database lets one of them start the page, and the other finds it there.
  await Register.updateOne({ _id }, { $setOnInsert: { held: true, kind: "class", note: "", by: teacher, marks: [] } }, { upsert: true }).catch((e: { code?: number }) => { if (e.code !== 11000) throw e; });
  await Register.updateOne({ _id, held: false }, { $set: { held: true, note: "", by: teacher, marks: [] } });
  const added = await Register.updateOne({ _id, "marks.student": { $ne: student } }, { $push: { marks: { student, mark: how } } } as object);
  if (added.modifiedCount) return how;
  const turned = await Register.updateOne({ _id, marks: { $elemMatch: { student, mark: { $nin: CAME } } } }, { $set: { "marks.$.mark": how } } as object);
  if (turned.modifiedCount) return how;
  const kept = await Register.findById(_id).select({ marks: { $elemMatch: { student } } }).lean<RegisterDoc>();
  return kept?.marks?.[0]?.mark === "online" ? "online" : "offline";
}
/** A student who comes into the live class is marked online by itself, unless they have answered the teacher already or the teacher has marked them since asking. */
export async function markLiveAttendance(session: Pick<LiveSessionDoc, "_id" | "batch" | "teacher">, student: string) {
  if (await LiveSession.exists({ _id: session._id, $or: [{ "roll.marks.student": student }, { "roll.shut": student }] } as object)) return;
  await markHere(String(session.batch), student, session.teacher, "online");
}

/**
 * Automatically marks enrolled students who neither joined online nor tapped attendance
 * as "absent" once a live class ends. Never overwrites existing marks, never overrides a
 * "No class" day, and skips empty test sessions where 0 students attended.
 */
export async function finalizeSessionAttendance(
  session: Pick<LiveSessionDoc, "_id" | "batch" | "teacher" | "startedAt" | "attendance" | "roll">,
) {
  const classId = String(session.batch);
  const day = dayKey(new Date(session.startedAt));
  const _id = registerId(classId, day);

  const [batch, register] = await Promise.all([
    Batch.findById(session.batch).select("students teacherId").lean<Pick<BatchDoc, "students" | "teacherId"> | null>(),
    Register.findById(_id).lean<RegisterDoc | null>(),
  ]);
  if (!batch?.students?.length) return;
  if (register && !register.held) return;

  const enrolled = batch.students.map(String);
  const existingMarks = (register?.marks ?? []).map((m) => ({ student: String(m.student), mark: m.mark }));
  const alreadyMarked = new Set(existingMarks.map((m) => m.student));
  const unmarked = enrolled.filter((sid) => !alreadyMarked.has(sid));
  const busy = unmarked.length ? await writersAmong(unmarked) : new Set<string>();

  const { presentToAdd, absentToAdd } = computeClassEndMarks({
    enrolledStudentIds: enrolled,
    existingMarks,
    onlineStudentIds: (session.attendance ?? []).map((a) => String(a.student)),
    tappedMarks: (session.roll?.marks ?? []).map((m) => ({ student: String(m.student), how: m.how })),
    shutStudentIds: (session.roll?.shut ?? []).map(String),
    excludedStudentIds: [...busy],
  });

  if (!presentToAdd.length && !absentToAdd.length) return;

  await Register.updateOne(
    { _id },
    { $setOnInsert: { held: true, kind: "class", note: "", by: session.teacher ?? batch.teacherId, marks: [] } },
    { upsert: true },
  ).catch((e: { code?: number }) => {
    if (e.code !== 11000) throw e;
  });

  const ops = [
    ...presentToAdd.map(({ student, mark }) => ({
      updateOne: {
        filter: { _id, held: true, "marks.student": { $ne: student } },
        update: { $push: { marks: { student, mark } } },
      },
    })),
    ...absentToAdd.map((student) => ({
      updateOne: {
        filter: { _id, held: true, "marks.student": { $ne: student } },
        update: { $push: { marks: { student, mark: "absent" as const } } },
      },
    })),
  ];

  if (ops.length) {
    await Register.bulkWrite(ops as never, { ordered: false });
  }
  await AutoRoll.updateOne({ _id, status: { $in: ["waiting", "open"] } }, { $set: { status: "done" }, $unset: { claimedAt: 1 } });
}
