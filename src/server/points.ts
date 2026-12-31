import "server-only";
import { Types } from "mongoose";
import { isAttended, MARKS, type Mark } from "@/lib/attendance";
import { TASKS as DESIGNS } from "@/lib/design/tasks";
import { dayKey } from "@/lib/format";
import { Attempt, AttemptArchive, DataLab, Design, Exam, LabDay, LiveResponse, OUR_POST, Post, ReadDay, Register, Reply, Solve } from "@/lib/models";
import { passed } from "@/lib/path/rules";
import { designPoints, noWork, stagePoints, WORTH, type Work } from "@/lib/points";
import type { DataLabDoc, DesignDoc, ExamDoc, LabDayDoc, ReadDayDoc } from "@/lib/types";
import { findTask, pointsOf } from "./data-lab";
import { problemOf } from "./logic";
import { Journey } from "./path";

type Id = Types.ObjectId;
const LEVEL = new Map(DESIGNS.map((t) => [t.id, t.level])), CAME: Mark[] = [...MARKS.map((m) => m.id), "present" as const, "late" as const].filter(isAttended);
const dayIn = (field: string) => ({ $dateToString: { format: "%Y-%m-%d", date: field, timezone: "Asia/Kolkata" } });

/**
 * Everything that earns points, for one person or for hundreds, read straight from what they did. Nothing is kept as a running total, so
 * a new kind of practice added here counts for everyone from their very first question. `from` leaves out what was done before that day.
 */
export async function workOf(people: string[], from = ""): Promise<Map<string, Work>> {
  const all = new Map(people.map((id) => [id, noWork()]));
  if (!people.length) return all;
  const ids = people.map((id) => new Types.ObjectId(id)), start = from ? new Date(`${from}T00:00:00+05:30`) : new Date(0), when = { $ne: null, $gte: start };
  /** Ids that begin with the person's own. ";" is the character after ":". */
  const theirs = (day = "") => ({ $or: people.map((id) => ({ _id: { $gte: `${id}:${day}`, $lt: `${id};` } })) });
  const levels = (await Exam.find({ selfPractice: true }).select("_id").lean<ExamDoc[]>()).map((e) => e._id);
  type Sat = { _id: { s: Id; e: Id }; right: number; at: Date };
  // The best try at each practice exam, on the day it was reached. A worse one later takes nothing away.
  const best = [{ $match: { studentId: { $in: ids }, examId: { $in: levels }, status: { $ne: "in-progress" }, submittedAt: { $ne: null } } }, { $sort: { correctCount: -1 as const, submittedAt: 1 as const } }, { $group: { _id: { s: "$studentId", e: "$examId" }, right: { $first: "$correctCount" }, at: { $first: "$submittedAt" } } }];
  const said = (field: string) => [{ $group: { _id: { u: field, day: dayIn("$createdAt") }, n: { $sum: 1 } } }];
  type Said = { _id: { u: Id; day: string }; n: number };
  const [solves, data, designs, journeys, now, before, live, code, read, came, posts, replies] = await Promise.all([
    // A question counts once, on the day it was first solved, however many languages it was solved in.
    Solve.aggregate<{ _id: { u: Id; p: string }; at: Date }>([{ $match: { user: { $in: ids }, solvedAt: { $ne: null } } }, { $group: { _id: { u: "$user", p: "$problem" }, at: { $min: "$solvedAt" } } }, { $match: { at: { $gte: start } } }]),
    DataLab.find({ user: { $in: ids }, solvedAt: when }).select("user track task solvedAt").batchSize(5000).lean<DataLabDoc[]>(), Design.find({ user: { $in: ids }, solvedAt: when }).select("user task solvedAt").batchSize(5000).lean<DesignDoc[]>(),
    Journey.find(theirs()).select("done days at").lean(), Attempt.aggregate<Sat>(best), AttemptArchive.aggregate<Sat>(best),
    LiveResponse.aggregate<Said>([{ $match: { student: { $in: ids }, isCorrect: true, open: { $ne: true }, submittedAt: { $gte: start } } }, { $group: { _id: { u: "$student", day: dayIn("$submittedAt") }, n: { $sum: 1 } } }]),
    LabDay.find(theirs(from)).select("seconds").batchSize(5000).lean<LabDayDoc[]>(), ReadDay.find(theirs(from)).select("seconds").batchSize(5000).lean<ReadDayDoc[]>(),
    // A register's id is the class, a colon and the day.
    Register.aggregate<{ _id: { u: Id; day: string } }>([{ $match: { held: true, "marks.student": { $in: ids } } }, { $unwind: "$marks" }, { $match: { "marks.student": { $in: ids }, "marks.mark": { $in: CAME } } }, { $group: { _id: { u: "$marks.student", day: { $substrBytes: ["$_id", 25, 10] } } } }, { $match: { "_id.day": { $gte: from } } }]),
    Post.aggregate<Said>([{ $match: { author: { $in: ids }, createdAt: { $gte: start }, ...OUR_POST } }, ...said("$author")]), Reply.aggregate<Said>([{ $match: { author: { $in: ids }, createdAt: { $gte: start } } }, ...said("$author")]),
  ]);
  // A question that was taken off the site later was still solved, so it stays, as an easy one.
  for (const r of solves) all.get(String(r._id.u))!.solved.push({ branch: "code", day: dayKey(r.at), points: stagePoints(problemOf(r._id.p)?.stage ?? 0) });
  for (const r of data) { const f = findTask(r.task); all.get(String(r.user))!.solved.push({ branch: r.track === "javascript" ? "js" : r.track === "sql" || r.track === "react" ? r.track : "python", day: dayKey(r.solvedAt!), points: f ? pointsOf(f.track, f.task.level) : stagePoints(0) }); }
  for (const r of designs) all.get(String(r.user))!.solved.push({ branch: "design", day: dayKey(r.solvedAt!), points: designPoints(LEVEL.get(r.task) ?? 1) });
  for (const j of journeys) {
    const [who, what] = j._id.split(":"), dsa = what === "dsa";
    // Tests passed before the day was written down go to the last day something was done in that course.
    for (const key of Object.keys(j.done ?? {})) if (passed(j.done, key)) { const day = dayKey(j.days?.[key] ?? j.at); if (day >= from) all.get(who!)!.solved.push({ branch: dsa ? "dsa" : "course", day, points: dsa ? WORTH.topic : key.startsWith("level-") ? WORTH.levelTest : WORTH.chapter }); }
  }
  const sat = new Map<string, Sat>(); for (const r of [...before, ...now]) { const k = `${r._id.s}${r._id.e}`, old = sat.get(k); if (!old || r.right > old.right) sat.set(k, r); }
  for (const r of sat.values()) if (r.right && r.at >= start) all.get(String(r._id.s))!.solved.push({ branch: "quiz", day: dayKey(r.at), n: r.right, points: r.right * WORTH.quiz });
  for (const r of live) all.get(String(r._id.u))!.solved.push({ branch: "quiz", day: r._id.day, n: r.n, points: r.n * WORTH.quiz });
  for (const r of [...code, ...read]) all.get(r._id.slice(0, -11))!.time.push({ day: r._id.slice(-10), seconds: r.seconds ?? 0 });
  for (const r of came) all.get(String(r._id.u))!.came.push(r._id.day);
  for (const r of posts) all.get(String(r._id.u))!.talk.push({ day: r._id.day, posts: r.n, replies: 0 });
  for (const r of replies) all.get(String(r._id.u))!.talk.push({ day: r._id.day, posts: 0, replies: r.n });
  return all;
}
