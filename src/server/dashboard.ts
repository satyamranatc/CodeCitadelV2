import "server-only";
import { adminEmails } from "@/lib/admins";
import { cache } from "react";
import { cached } from "@/lib/cached";
import { effectiveCloseAt, examPhase } from "@/lib/exam-core";
import { Attempt, AttemptArchive, Batch, CallbackRequest, Classwork, Exam, LiveResponse, Submission, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc, ClassworkDoc, ExamDoc, SubmissionDoc } from "@/lib/types";
import { listClasses } from "./classes";
import { classesOf, memberOf } from "./once";
import { classesTaught, examsTaught } from "./taught";

/** How long classmates share the lists that are the same for all of them. A new exam or assignment is on their home within this time. */
export const SHARED_MS = 10_000;

export async function examsForStudent(user: ReadyUser) {
  const [mine, member, attempts] = await Promise.all([
    classesOf(user.id),
    memberOf(user.id),
    Attempt.find({ studentId: user.id }).select("-answers").lean<AttemptDoc[]>(),
  ]);
  const batchIds = mine.map((b) => b._id);
  const connectedTeacherIds = [
    ...new Set([
      ...mine.map((b) => String(b.teacherId)),
      ...(member?.following ?? []).map(String),
    ]),
  ];
  // The key says exactly what is asked for, so classmates share one read and leaving a class shows at once.
  const exams = await cached(`exams:${batchIds.map(String).sort().join()}:${connectedTeacherIds.sort().join()}`, SHARED_MS, () =>
    Exam.find({
      status: { $in: ["published", "expired"] },
      $or: [
        { selfPractice: true },
        ...(batchIds.length ? [{ examType: "classroom" as const, batches: { $in: batchIds } }] : []),
        ...(connectedTeacherIds.length ? [{ examType: "open" as const, teacherId: { $in: connectedTeacherIds } }] : []),
      ],
    })
      .sort({ startDate: -1 })
      .limit(200)
      .lean<ExamDoc[]>()
      .exec(),
  );
  const byExam = new Map(attempts.map((a) => [String(a.examId), a]));
  return exams.map((exam) => ({ exam, phase: examPhase(exam), attempt: byExam.get(String(exam._id)) ?? null }));
}

/** Kept for the length of one page: the report card needs it twice. */
export const resultsForStudent = cache(async (userId: string) => {
  const find = (m: typeof Attempt) => m.find({ studentId: userId, status: { $ne: "in-progress" } }).select("examId score totalMarks percentage submittedAt attemptNo status correctCount wrongCount skippedCount timeTaken answers.needsReview").lean<AttemptDoc[]>();
  const all = (await Promise.all([find(Attempt), find(AttemptArchive)])).flat().sort((a, b) => +new Date(b.submittedAt ?? 0) - +new Date(a.submittedAt ?? 0));
  const exams = new Map((await Exam.find({ _id: { $in: all.map((a) => a.examId) } }).select("title subject passingMarks duration kind selfPractice").lean<ExamDoc[]>()).map((e) => [String(e._id), e]));
  return all.map((a) => ({ attempt: a, exam: exams.get(String(a.examId)) ?? null, pending: a.answers.some((x) => x.needsReview) }));
});

export interface WeekItem { at: Date | string; title: string; href: string; what: string }

export async function studentHome(user: ReadyUser) {
  // Exams, results and work don't need the class list, so they don't wait for it.
  const [classes, exams, results, work, given] = await Promise.all([listClasses(user), examsForStudent(user), resultsForStudent(user.id), classesOf(user.id).then((mine) => { const ids = mine.filter((b) => !b.archivedAt).map((b) => b._id); return cached(`work:${ids.join()}`, SHARED_MS, () => Classwork.find({ batch: { $in: ids }, type: "assignment", status: "published" }).select("title batch dueAt allowLate").sort({ dueAt: 1 }).lean<ClassworkDoc[]>().exec()); }), Submission.find({ student: user.id, status: { $in: ["turned_in", "returned"] } }).select("classwork").lean<SubmissionDoc[]>()]);
  const done = new Set(given.map((s) => String(s.classwork)));
  const nameOf = new Map(classes.map((c) => [c.id, c.name]));
  const todo = [
    ...exams.filter((e) => e.phase === "open" && (!e.exam.selfPractice || e.attempt?.status === "in-progress") && (!e.attempt || e.attempt.status === "in-progress")).map((e) => {
      const closeAt = effectiveCloseAt(e.exam);
      return {
        key: String(e.exam._id), href: `/exams/${e.exam._id}`, title: e.exam.title, kind: e.exam.kind === "quiz" ? "Quiz" : "Exam",
        where: e.exam.subject, due: closeAt ? new Date(closeAt) : null, urgent: e.attempt?.status === "in-progress" ? "In progress" : "",
      };
    }),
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
  // Each part waits only for the list it needs: marks for the exams, work for the classes.
  const examIds = examsTaught(user).then((l) => l.map((e) => e._id)), classIds = classesTaught(user).then((l) => l.map((c) => c._id));
  const now = new Date(), soon = new Date(+now + 8 * 86_400_000);
  const [classes, exams, toMark, working, [turnedIn, work], liveCode, teachers, enquiries, students, dueSoon] = await Promise.all([
    listClasses(user), examsTaught(user),
    examIds.then((ids) => Attempt.find({ examId: { $in: ids }, "answers.needsReview": true, status: { $ne: "in-progress" } }).select("examId").lean<AttemptDoc[]>()),
    examIds.then((ids) => Attempt.find({ examId: { $in: ids }, status: "in-progress" }).select("examId").lean<AttemptDoc[]>()),
    classIds.then(async (ids) => {
      const turnedIn = await Submission.find({ batch: { $in: ids }, status: "turned_in" }).select("classwork batch").lean<SubmissionDoc[]>();
      return [turnedIn, turnedIn.length ? await Classwork.find({ _id: { $in: turnedIn.map((s) => s.classwork) } }).select("title batch").lean<ClassworkDoc[]>() : []] as const;
    }),
    classIds.then((ids) => LiveResponse.countDocuments({ batch: { $in: ids }, pendingReview: true })),
    user.role === "admin" ? User.countDocuments({ role: "teacher", isApproved: false, email: { $nin: adminEmails() } }) : 0,
    user.role === "admin" ? CallbackRequest.countDocuments({ status: "pending" }) : 0,
    Batch.distinct("students", { ...own, archivedAt: null }).then((ids) => ids.length),
    classIds.then((ids) => Classwork.find({ batch: { $in: ids }, status: "published", dueAt: { $gte: now, $lt: soon } }).select("title batch dueAt").lean<ClassworkDoc[]>()),
  ]);
  const count = (rows: { examId: unknown }[], id: unknown) => rows.filter((r) => String(r.examId) === String(id)).length;
  const review = [
    ...(teachers ? [{ href: "/admin/people", title: "Teachers waiting for approval", count: teachers }] : []),
    ...(enquiries ? [{ href: "/admin/enquiries", title: "New enquiries to call back", count: enquiries }] : []),
    ...exams.map((e) => ({ href: `/exams/${e._id}/results`, title: e.title, count: count(toMark, e._id) })).filter((r) => r.count),
    ...work.map((w) => ({ href: `/classes/${w.batch}/classwork/${w._id}`, title: w.title, count: turnedIn.filter((s) => String(s.classwork) === String(w._id)).length })),
  ];
  const running = exams.filter((e) => !e.selfPractice && examPhase(e) === "open").map((e) => { const closeAt = effectiveCloseAt(e); return { id: String(e._id), title: e.title, working: count(working, e._id), end: closeAt ? new Date(closeAt) : null }; }).sort((a, b) => b.working - a.working).slice(0, 8);
  const upcoming = exams.filter((e) => examPhase(e) === "upcoming").sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate));
  const week: WeekItem[] = [
    ...running.filter((e) => e.end).map((e) => ({ at: e.end!, title: e.title, href: `/exams/${e.id}`, what: "Closes" })),
    ...upcoming.map((e) => ({ at: e.startDate, title: e.title, href: `/exams/${e._id}`, what: "Opens" })),
    ...dueSoon.map((w) => ({ at: w.dueAt!, title: w.title, href: `/classes/${w.batch}/classwork/${w._id}`, what: "Due" })),
  ];
  return { classes, exams, review, running, liveCode, students, upcoming, week };
}
