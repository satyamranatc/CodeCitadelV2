import "server-only";
import mongoose from "mongoose";
import { dayKey } from "@/lib/format";
import { Batch, Classwork, CourseProgress, DataLab, Design, Interview, LiveActivity, LiveResponse, OUR_POST, Post, Reply, Submission, Talk, Watch } from "@/lib/models";
import { bestTries } from "@/lib/report-core";
import { buildPerformance, type Lately, type Task } from "@/lib/performance";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, ClassworkDoc, CourseProgressDoc, DataLabDoc, DesignDoc, InterviewDoc, LiveActivityDoc, LiveResponseDoc, PostDoc, ReplyDoc, SubmissionDoc, TalkDoc, WatchDoc } from "@/lib/types";
import { myAttendanceIn } from "./attendance";
import { resultsForStudent } from "./dashboard";
import { closeOverdue } from "./feedback";
import { labDays } from "./labs";
import { logicSummary } from "./logic";
import { classesOf } from "./once";
import { readingOf } from "./reading";

const day = (d: Date | string | null | undefined) => (d ? dayKey(new Date(d)) : null), iso = (d: Date | string) => new Date(d).toISOString();
/** Reads everything one student has done, all at once, and turns it into one picture. Every number on the page comes from here. */
export async function performanceOf(student: ReadyUser) {
  // Classes that have ended count too: what was done in them was still done.
  const id = student.id, [classes] = await Promise.all([classesOf(id), closeOverdue(id)]), ids = classes.map((c) => String(c._id)), mine = { $gte: `${id}:`, $lt: `${id};` };
  const [results, subs, came, { rows: answers, marks }, logic, code, reading, interviews, posts, replies, syllabus, designs, data, talks, courses, watched] = await Promise.all([
    resultsForStudent(id),
    Submission.find({ student: id, status: { $ne: "draft" } }).select("classwork batch status grade turnedInAt returnedAt").lean<SubmissionDoc[]>(),
    myAttendanceIn(ids, id),
    LiveResponse.find({ student: id }).select("activity isCorrect marksEarned pendingReview").batchSize(2000).lean<LiveResponseDoc[]>().then(async (rows) => ({ rows, marks: new Map((await LiveActivity.find({ _id: { $in: rows.map((a) => a.activity) } }).select("marks").lean<LiveActivityDoc[]>()).map((a) => [String(a._id), a.marks])) })),
    logicSummary(id), labDays(id), readingOf(id),
    Interview.find({ _id: mine, status: "done" }).select("role createdAt report.overall").sort({ _id: -1 }).lean<InterviewDoc[]>(),
    Post.find({ author: id, ...OUR_POST }).select("createdAt").sort({ _id: -1 }).limit(500).lean<PostDoc[]>(), Reply.find({ author: id }).select("createdAt").sort({ _id: -1 }).limit(500).lean<ReplyDoc[]>(),
    // Assignments from the syllabus live inside the class itself, not with the homework.
    Batch.find({ _id: { $in: ids } }).select({ studentProgress: { $elemMatch: { studentId: id } } }).lean<Pick<BatchDoc, "_id" | "studentProgress">[]>(),
    Design.find({ _id: mine, solvedAt: { $ne: null } }).select("solvedAt").lean<DesignDoc[]>(), DataLab.find({ _id: mine, solvedAt: { $ne: null } }).select("solvedAt").lean<DataLabDoc[]>(),
    Talk.find({ _id: mine }).select("at").lean<TalkDoc[]>(), CourseProgress.find({ user: id }).select("at doneAt done").lean<CourseProgressDoc[]>(), Watch.find({ user: id }).select("at percent").lean<WatchDoc[]>(),
  ]);
  const work = await Classwork.find({ type: "assignment", status: "published", $or: [{ batch: { $in: ids } }, { _id: { $in: subs.map((s) => s.classwork) } }] }).select("title batch points dueAt createdAt").lean<ClassworkDoc[]>();
  const turned = new Map(subs.map((s) => [String(s.classwork), s])), done = work.flatMap((w) => { const s = turned.get(String(w._id)); return s ? [{ w, s }] : []; }), now = Date.now();
  // Marks still to come don't count against anyone, and neither does work that was due before they joined.
  const judged = answers.filter((a) => !a.pendingReview && marks.has(String(a.activity))), held = came.reduce((n, a) => n + a.held, 0), spoken = interviews.filter((i) => i.report);
  const joined = +new mongoose.Types.ObjectId(id).getTimestamp();
  // Nobody writes down when someone joins a class. The first register they are in is the nearest thing to it.
  const from = new Map(ids.map((c, i) => [c, came[i]!.days.flatMap((d) => (d.mark ? d.day : [])).sort()[0] ?? ""])), ended = new Map(classes.map((c) => [String(c._id), c.archivedAt ? +new Date(c.archivedAt) : Infinity]));
  const missed = work.filter((w) => { const due = w.dueAt ? +new Date(w.dueAt) : Infinity, c = String(w.batch); return !turned.has(String(w._id)) && ended.has(c) && due < Math.min(now, ended.get(c)!) && due > joined && day(w.dueAt)! >= from.get(c)!; }).length;
  const steps = syllabus.flatMap((b) => (b.studentProgress ?? []).filter((p) => String(p.studentId) === id).flatMap((p) => (p.assignmentSubmissions ?? []).map((s) => ({ s, batch: String(b._id) }))));
  // A practice exam someone picked for themselves is practice. The ones a teacher gave are exams, also after the teacher removed them.
  const given = results.filter((r) => !r.exam?.selfPractice), marked = given.filter((r) => !r.pending), self = results.filter((r) => r.exam?.selfPractice && !r.pending && r.attempt.submittedAt);
  const quizzes = [...new Map(self.map((r) => [String(r.attempt.examId), r])).values()];
  const tasks: Task[] = [...quizzes.map((r) => ({ day: day(r.attempt.submittedAt)!, kind: "quiz" as const })), ...designs.map((d) => ({ day: day(d.solvedAt)!, kind: "design" as const })), ...data.map((d) => ({ day: day(d.solvedAt)!, kind: "data" as const }))];
  const result = (r: (typeof results)[number], kind: Lately["kind"]) => ({ at: iso(r.attempt.submittedAt!), kind, title: r.exam?.title ?? "Removed exam", text: `${Math.round(r.attempt.percentage)}%`, href: r.exam ? `/attempts/${r.attempt._id}` : "/results" });
  const lately: Lately[] = [
    ...marked.filter((r) => r.attempt.submittedAt).slice(0, 8).map((r) => result(r, "exam")), ...self.slice(0, 8).map((r) => result(r, "practice")),
    ...done.filter(({ s }) => s.returnedAt || s.turnedInAt).map(({ w, s }) => ({ at: iso((s.returnedAt ?? s.turnedInAt)!), kind: "homework" as const, title: w.title, text: s.status === "returned" ? (s.grade !== null && w.points ? `${s.grade} of ${w.points}` : "Checked") : "Turned in", href: `/classes/${w.batch}/classwork/${w._id}` })),
    ...steps.map(({ s, batch }) => ({ at: iso(s.submittedAt), kind: "homework" as const, title: `Syllabus ${s.assignmentCode}`, text: s.evaluation ? `${Math.round(s.evaluation.percentage)}%` : "Turned in", href: `/classes/${batch}/syllabus` })),
  ];
  return buildPerformance({
    today: dayKey(new Date()), exams: bestTries(marked.map((r) => ({ exam: String(r.attempt.examId), percentage: r.attempt.percentage }))), examDays: given.flatMap((r) => day(r.attempt.submittedAt) ?? []), waiting: given.length - marked.length, tasks,
    lessonDays: [...talks.map((t) => day(t.at)!), ...courses.filter((c) => c.done.length).flatMap((c) => day(c.at) ?? []), ...watched.filter((w) => w.percent > 0).flatMap((w) => day(w.at) ?? [])],
    homework: [...done.map(({ w, s }) => ({ score: s.status === "returned" && s.grade !== null && w.points ? Math.min(100, (s.grade / w.points) * 100) : 100, at: day(s.turnedInAt) })), ...steps.map(({ s }) => ({ score: s.evaluation ? Math.min(100, s.evaluation.percentage) : null, at: day(s.submittedAt) }))],
    missed, came: held ? { held, attended: came.reduce((n, a) => n + a.attended, 0) } : null, cameDays: came.flatMap((a) => a.days.filter((d) => d.mark && d.mark !== "absent" && d.mark !== "off").map((d) => d.day)),
    live: { answered: answers.length, judged: judged.length, right: judged.filter((a) => a.isCorrect).length, earned: judged.reduce((n, a) => n + a.marksEarned, 0), marks: judged.reduce((n, a) => n + marks.get(String(a.activity))!, 0) },
    logic, code: code.map(({ day, seconds }) => ({ day, seconds })), read: reading.days, pages: reading.pages,
    interviews: spoken.map((i) => ({ overall: i.report!.overall, at: day(i.createdAt)!, title: `${i.role} interview`, href: `/career/interview/${i._id.split(":")[1]}` })), posts: posts.map((p) => day(p.createdAt)!), replies: replies.map((p) => day(p.createdAt)!), lately,
  });
}
