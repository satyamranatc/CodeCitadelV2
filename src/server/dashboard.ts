import "server-only";
import { adminEmails } from "@/lib/admins";
import { cache } from "react";
import { examPhase } from "@/lib/exam-core";
import { Attempt, AttemptArchive, Batch, CallbackRequest, Classwork, Exam, LiveResponse, Submission, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc, ClassworkDoc, ExamDoc, SubmissionDoc } from "@/lib/types";
import { listClasses } from "./classes";

export async function examsForStudent(user: ReadyUser) {
  const [exams, attempts] = await Promise.all([
    Batch.find({ students: user.id }).distinct("_id").then((mine) => Exam.find({ status: { $in: ["published", "expired"] }, $or: [{ examType: "open" }, { batches: { $in: mine } }] }).sort({ startDate: -1 }).limit(200).lean<ExamDoc[]>()),
    Attempt.find({ studentId: user.id }).select("-answers").lean<AttemptDoc[]>(),
  ]);
  const byExam = new Map(attempts.map((a) => [String(a.examId), a]));
  return exams.map((exam) => ({ exam, phase: examPhase(exam), attempt: byExam.get(String(exam._id)) ?? null }));
}

/** Kept for the length of one page: the report card needs it twice. */
export const resultsForStudent = cache(async (userId: string) => {
  const find = (m: typeof Attempt) => m.find({ studentId: userId, status: { $ne: "in-progress" } }).select("examId score totalMarks percentage submittedAt attemptNo status correctCount wrongCount skippedCount timeTaken answers.needsReview").lean<AttemptDoc[]>();
  const all = (await Promise.all([find(Attempt), find(AttemptArchive)])).flat().sort((a, b) => +new Date(b.submittedAt ?? 0) - +new Date(a.submittedAt ?? 0));
  const exams = new Map((await Exam.find({ _id: { $in: all.map((a) => a.examId) } }).select("title subject passingMarks duration kind").lean<ExamDoc[]>()).map((e) => [String(e._id), e]));
  return all.map((a) => ({ attempt: a, exam: exams.get(String(a.examId)) ?? null, pending: a.answers.some((x) => x.needsReview) }));
});

export interface WeekItem { at: Date | string; title: string; href: string; what: string }

export async function studentHome(user: ReadyUser) {
  // Exams and results don't need the class list, so they don't wait for it.
  const [classes, exams, results, given] = await Promise.all([listClasses(user), examsForStudent(user), resultsForStudent(user.id), Submission.find({ student: user.id, status: { $in: ["turned_in", "returned"] } }).select("classwork").lean<SubmissionDoc[]>()]);
  const work = await Classwork.find({ batch: { $in: classes.map((c) => c.id) }, type: "assignment", status: "published" }).select("title batch dueAt allowLate").sort({ dueAt: 1 }).lean<ClassworkDoc[]>();
  const done = new Set(given.map((s) => String(s.classwork)));
  const nameOf = new Map(classes.map((c) => [c.id, c.name]));
  const todo = [
    ...exams.filter((e) => e.phase === "open" && (!e.attempt || e.attempt.status === "in-progress")).map((e) => ({
      key: String(e.exam._id), href: `/exams/${e.exam._id}`, title: e.exam.title, kind: e.exam.kind === "quiz" ? "Quiz" : "Exam",
      where: e.exam.subject, due: e.exam.endDate ?? null, urgent: e.attempt?.status === "in-progress" ? "In progress" : "",
    })),
    ...work.filter((w) => !done.has(String(w._id)) && (w.allowLate || !w.dueAt || +new Date(w.dueAt) > Date.now())).map((w) => ({
      key: String(w._id), href: `/classes/${w.batch}/classwork/${w._id}`, title: w.title, kind: "Assignment", where: nameOf.get(String(w.batch)) ?? "",
      due: w.dueAt, urgent: w.dueAt && +new Date(w.dueAt) < Date.now() ? "Late" : "",
    })),
  ].sort((a, b) => Number(b.urgent === "In progress") - Number(a.urgent === "In progress") || +new Date(a.due ?? 8e15) - +new Date(b.due ?? 8e15));
  const upcoming = exams.filter((e) => e.phase === "upcoming").sort((a, b) => +new Date(a.exam.startDate) - +new Date(b.exam.startDate));
  const week: WeekItem[] = [
    ...todo.filter((t) => t.due).map((t) => ({ at: t.due!, title: t.title, href: t.href, what: "Due" })),
    ...upcoming.map(({ exam: e }) => ({ at: e.startDate, title: e.title, href: `/exams/${e._id}`, what: "Opens" })),
  ];
  return { classes, todo, finished: results.length, results: results.slice(0, 5), marked: results.filter((r) => !r.pending).slice(0, 8), upcoming, week };
}

export async function teacherHome(user: ReadyUser) {
  const own = user.role === "admin" ? {} : { teacherId: user.id };
  const [classes, exams] = await Promise.all([listClasses(user), Exam.find(own).sort({ startDate: -1 }).limit(300).lean<ExamDoc[]>()]);
  const examIds = exams.map((e) => e._id), classIds = classes.map((c) => c.id);
  const now = new Date(), soon = new Date(+now + 8 * 86_400_000);
  const [toMark, working, turnedIn, liveCode, teachers, enquiries, students, dueSoon] = await Promise.all([
    Attempt.find({ examId: { $in: examIds }, "answers.needsReview": true, status: { $ne: "in-progress" } }).select("examId").lean<AttemptDoc[]>(),
    Attempt.find({ examId: { $in: examIds }, status: "in-progress" }).select("examId").lean<AttemptDoc[]>(),
    Submission.find({ batch: { $in: classIds }, status: "turned_in" }).select("classwork batch").lean<SubmissionDoc[]>(),
    LiveResponse.countDocuments({ batch: { $in: classIds }, pendingReview: true }),
    user.role === "admin" ? User.countDocuments({ role: "teacher", isApproved: false, email: { $nin: adminEmails() } }) : 0,
    user.role === "admin" ? CallbackRequest.countDocuments({ status: "pending" }) : 0,
    Batch.distinct("students", { ...own, archivedAt: null }).then((ids) => ids.length),
    Classwork.find({ batch: { $in: classIds }, status: "published", dueAt: { $gte: now, $lt: soon } }).select("title batch dueAt").lean<ClassworkDoc[]>(),
  ]);
  const work = await Classwork.find({ _id: { $in: turnedIn.map((s) => s.classwork) } }).select("title batch").lean<ClassworkDoc[]>();
  const count = (rows: { examId: unknown }[], id: unknown) => rows.filter((r) => String(r.examId) === String(id)).length;
  const review = [
    ...(teachers ? [{ href: "/admin/people", title: "Teachers waiting for approval", count: teachers }] : []),
    ...(enquiries ? [{ href: "/admin/enquiries", title: "New enquiries to call back", count: enquiries }] : []),
    ...exams.map((e) => ({ href: `/exams/${e._id}/results`, title: e.title, count: count(toMark, e._id) })).filter((r) => r.count),
    ...work.map((w) => ({ href: `/classes/${w.batch}/classwork/${w._id}`, title: w.title, count: turnedIn.filter((s) => String(s.classwork) === String(w._id)).length })),
  ];
  const running = exams.filter((e) => examPhase(e) === "open").map((e) => ({ id: String(e._id), title: e.title, working: count(working, e._id), end: e.endDate ?? null })).sort((a, b) => b.working - a.working).slice(0, 8);
  const upcoming = exams.filter((e) => examPhase(e) === "upcoming").sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate));
  const week: WeekItem[] = [
    ...running.filter((e) => e.end).map((e) => ({ at: e.end!, title: e.title, href: `/exams/${e.id}`, what: "Closes" })),
    ...upcoming.map((e) => ({ at: e.startDate, title: e.title, href: `/exams/${e._id}`, what: "Opens" })),
    ...dueSoon.map((w) => ({ at: w.dueAt!, title: w.title, href: `/classes/${w.batch}/classwork/${w._id}`, what: "Due" })),
  ];
  return { classes, exams, review, running, liveCode, students, upcoming, week };
}
