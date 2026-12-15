import "server-only";
import mongoose from "mongoose";
import { dayKey } from "@/lib/format";
import { Classwork, Interview, LiveActivity, LiveResponse, OUR_POST, Post, Reply, Submission } from "@/lib/models";
import { buildPerformance, type Lately } from "@/lib/performance";
import type { ReadyUser } from "@/lib/session";
import type { ClassworkDoc, InterviewDoc, LiveActivityDoc, LiveResponseDoc, PostDoc, ReplyDoc, SubmissionDoc } from "@/lib/types";
import { myAttendance } from "./attendance";
import { listClasses } from "./classes";
import { resultsForStudent } from "./dashboard";
import { closeOverdue } from "./feedback";
import { labDays } from "./labs";
import { logicSummary } from "./logic";
import { readingOf } from "./reading";

const day = (d: Date | string | null | undefined) => (d ? dayKey(new Date(d)) : null), iso = (d: Date | string) => new Date(d).toISOString();
/** Reads everything one student has done, all at once, and turns it into one picture. Every number on the page comes from here. */
export async function performanceOf(student: ReadyUser) {
  const id = student.id, [classes] = await Promise.all([listClasses(student), closeOverdue(id)]), ids = classes.map((c) => c.id);
  const [results, work, subs, came, { rows: answers, marks }, logic, code, reading, interviews, posts, replies] = await Promise.all([
    resultsForStudent(id),
    Classwork.find({ batch: { $in: ids }, type: "assignment", status: "published" }).select("title batch points dueAt createdAt").lean<ClassworkDoc[]>(),
    Submission.find({ student: id, status: { $ne: "draft" } }).select("classwork batch status grade turnedInAt returnedAt").lean<SubmissionDoc[]>(),
    Promise.all(ids.slice(0, 12).map((c) => myAttendance(c, id))),
    LiveResponse.find({ student: id }).select("activity isCorrect marksEarned pendingReview").batchSize(2000).lean<LiveResponseDoc[]>().then(async (rows) => ({ rows, marks: new Map((await LiveActivity.find({ _id: { $in: rows.map((a) => a.activity) } }).select("marks").lean<LiveActivityDoc[]>()).map((a) => [String(a._id), a.marks])) })),
    logicSummary(id), labDays(id), readingOf(id),
    Interview.find({ _id: { $gte: `${id}:`, $lt: `${id};` }, status: "done" }).select("role createdAt report.overall").sort({ _id: -1 }).lean<InterviewDoc[]>(),
    Post.find({ author: id, ...OUR_POST }).select("createdAt").sort({ _id: -1 }).limit(500).lean<PostDoc[]>(), Reply.find({ author: id }).select("createdAt").sort({ _id: -1 }).limit(500).lean<ReplyDoc[]>(),
  ]);
  const turned = new Map(subs.map((s) => [String(s.classwork), s])), done = work.flatMap((w) => { const s = turned.get(String(w._id)); return s ? [{ w, s }] : []; }), now = Date.now();
  // Marks still to come don't count against anyone, and neither does work that was due before they joined.
  const judged = answers.filter((a) => !a.pendingReview && marks.has(String(a.activity))), marked = results.filter((r) => r.exam && !r.pending), held = came.reduce((n, a) => n + a.held, 0), talks = interviews.filter((i) => i.report);
  const joined = +new mongoose.Types.ObjectId(id).getTimestamp();
  const lately: Lately[] = [
    ...marked.slice(0, 6).filter((r) => r.attempt.submittedAt).map((r) => ({ at: iso(r.attempt.submittedAt!), kind: "exam" as const, title: r.exam!.title, text: `${Math.round(r.attempt.percentage)}%, ${r.attempt.score} of ${r.attempt.totalMarks}`, href: `/attempts/${r.attempt._id}` })),
    ...done.filter(({ s }) => s.returnedAt || s.turnedInAt).map(({ w, s }) => ({ at: iso((s.returnedAt ?? s.turnedInAt)!), kind: "homework" as const, title: w.title, text: s.status === "returned" ? (s.grade !== null && w.points ? `${s.grade} of ${w.points}` : "Checked") : "Turned in", href: `/classes/${w.batch}/classwork/${w._id}` })),
    ...talks.slice(0, 6).map((i) => ({ at: iso(i.createdAt), kind: "interview" as const, title: `${i.role} interview`, text: `${i.report!.overall}%`, href: `/career/interview/${i._id.split(":")[1]}` })),
  ];
  return buildPerformance({
    today: dayKey(new Date()), exams: marked.map((r) => ({ percentage: r.attempt.percentage, at: day(r.attempt.submittedAt) })), waiting: results.filter((r) => r.pending).length,
    homework: done.map(({ w, s }) => ({ score: s.status === "returned" && s.grade !== null && w.points ? Math.min(100, (s.grade / w.points) * 100) : 100, at: day(s.turnedInAt) })),
    missed: work.filter((w) => !turned.has(String(w._id)) && w.dueAt && +new Date(w.dueAt) < now && +new Date(w.dueAt) > joined).length,
    came: held ? { held, attended: came.reduce((n, a) => n + a.attended, 0) } : null, cameDays: came.flatMap((a) => a.days.filter((d) => d.mark && d.mark !== "absent").map((d) => d.day)),
    live: { answered: answers.length, right: answers.filter((a) => a.isCorrect).length, earned: judged.reduce((n, a) => n + a.marksEarned, 0), marks: judged.reduce((n, a) => n + marks.get(String(a.activity))!, 0) },
    logic, code: code.map(({ day, seconds }) => ({ day, seconds })), read: reading.days, pages: reading.pages,
    interviews: talks.map((i) => ({ overall: i.report!.overall, at: day(i.createdAt)! })), posts: posts.map((p) => day(p.createdAt)!), replies: replies.map((p) => day(p.createdAt)!), lately,
  });
}
