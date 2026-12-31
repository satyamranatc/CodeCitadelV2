"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId } from "@/lib/action";
import { examPhase } from "@/lib/exam-core";
import { deed } from "@/lib/log";
import { formatExamFeedbackMessage } from "@/lib/management-analytics";
import { AcademicIntervention, Attempt, Batch, Chat, ChatMessage, Exam, ExamNote, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { isLearnerRole, type Role } from "@/lib/rbac";
import type { AttemptDoc, BatchDoc, ExamDoc } from "@/lib/types";
import { apartFrom } from "../community";
import { mailExamFeedback } from "../email-notify";
import { ownsExam } from "../exams";
import { chatOf } from "../messages";
import { refuseBadWords } from "../moderate";
import { push } from "../push";

const STAFF = ["teacher", "admin"] as const;

/** Saves a private teacher note for a student on an exam/attempt (stored in AcademicIntervention, never shown to students). */
export async function saveTeacherStudentNote(input: unknown) {
  return run(
    [...STAFF],
    z.object({
      examId: zId,
      attemptId: zId.optional(),
      studentId: zId,
      batchId: zId.optional(),
      category: z.enum(["academics", "assignments", "attendance", "engagement", "mentoring"]).default("academics"),
      note: z.string().trim().min(5, "Write at least a few words.").max(1000, "Keep notes under 1,000 characters."),
    }),
    input,
    async ({ examId, attemptId, studentId, batchId, category, note }, user) => {
      await rateLimit("teacher-student-note", user.id, 60, 3600);
      const exam = await Exam.findById(examId).select("teacherId batches title").lean<ExamDoc>();
      if (!exam || !ownsExam(exam, user)) throw new UserError("You don't have access to this exam.");

      const student = await User.findById(studentId).select("role").lean<{ role: Role }>();
      if (!student || !isLearnerRole(student.role)) throw new UserError("Student not found.");

      const created = await AcademicIntervention.create({
        studentId,
        batchId: batchId ?? exam.batches?.[0] ?? null,
        category,
        status: "open",
        note,
        outcome: "",
        createdBy: user.id,
        createdByName: user.name,
      });

      if (attemptId) revalidatePath(`/attempts/${attemptId}`);
      revalidatePath(`/exams/${examId}/results`);
      return {
        message: "Private teacher note saved.",
        data: {
          id: String(created._id),
          category: created.category,
          status: created.status,
          note: created.note,
          createdByName: created.createdByName,
          createdAt: new Date(created.createdAt).toISOString(),
        },
      };
    },
  );
}

/** Sends a teacher message & optional personalized score summary to an exam audience (all / submitted / passed / failed / not_taken). */
export async function sendTeacherExamFeedback(input: unknown) {
  return run(
    [...STAFF],
    z.object({
      examId: zId,
      audience: z.enum(["all", "submitted", "passed", "failed", "not_taken"]),
      message: z.string().trim().min(5, "Write a few words more.").max(850, "Keep the message under 850 characters."),
      includeScore: z.boolean().default(true),
      alsoEmail: z.boolean().default(false),
    }),
    input,
    async ({ examId, audience, message, includeScore, alsoEmail }, user) => {
      refuseBadWords(message);
      await rateLimit("teacher-exam-feedback", user.id, 20, 3600);

      const exam = await Exam.findById(examId)
        .select("title subject status startDate endDate selfPractice examType batches totalMarks passingMarks teacherId")
        .lean<ExamDoc>();
      if (!exam || exam.status === "draft" || !ownsExam(exam, user)) {
        throw new UserError("Exam not found.");
      }
      if (examPhase(exam) === "upcoming") {
        throw new UserError("You can message students once the exam has started.");
      }

      const [attempts, batches] = await Promise.all([
        Attempt.find({ examId: exam._id, status: { $ne: "in-progress" } })
          .select("studentId score totalMarks percentage answers.needsReview")
          .lean<AttemptDoc[]>(),
        exam.examType === "classroom" && exam.batches?.length
          ? Batch.find({ _id: { $in: exam.batches } }).select("students").lean<BatchDoc[]>()
          : Promise.resolve([] as BatchDoc[]),
      ]);

      const attemptByStudent = new Map<string, AttemptDoc>();
      for (const a of attempts) attemptByStudent.set(String(a.studentId), a);
      const rosterIds = new Set<string>(batches.flatMap((b) => b.students.map(String)));
      const allStudentIds = [...new Set([...rosterIds, ...attemptByStudent.keys()])].filter((sid) => sid !== user.id);

      const targetIds = allStudentIds.filter((sid) => {
        const a = attemptByStudent.get(sid);
        if (audience === "all") return true;
        if (audience === "not_taken") return !a;
        if (!a) return false;
        if (audience === "submitted") return true;
        const pending = (a.answers ?? []).some((ans) => ans.needsReview);
        if (pending) return false;
        const passed = a.score >= (exam.passingMarks ?? 0);
        return audience === "passed" ? passed : !passed;
      });

      if (!targetIds.length) throw new UserError("No students match the selected audience for this exam.");

      const existingUsers = await User.find({ _id: { $in: targetIds } }).select("_id").lean<{ _id: unknown }[]>();
      const validIds = existingUsers.map((u) => String(u._id));
      if (!validIds.length) throw new UserError("No active student accounts found for this audience.");

      const now = new Date();
      const apart = new Set(await apartFrom(user.id));
      const chatOps: object[] = [];
      const messageDocs: object[] = [];

      for (const sid of validIds) {
        const a = attemptByStudent.get(sid);
        const pending = Boolean(a && (a.answers ?? []).some((ans) => ans.needsReview));
        const text = formatExamFeedbackMessage({
          examTitle: exam.title,
          body: message,
          includeScore,
          notTaken: !a,
          score: a ? a.score : null,
          totalMarks: a?.totalMarks || exam.totalMarks || 0,
          percentage: a ? a.percentage : null,
          passed: a && !pending ? a.score >= (exam.passingMarks ?? 0) : null,
        });
        if (apart.has(sid)) continue;
        const chatId = chatOf(user.id, sid);
        chatOps.push({
          updateOne: {
            filter: { _id: chatId },
            update: {
              $setOnInsert: { people: [user.id, sid], startedBy: user.id, asks: 0, cleared: {}, gone: [] },
              $set: { open: true, last: { text: text.slice(0, 120), from: user.id, at: now } },
              $inc: { [`unread.${sid}`]: 1 },
            },
            upsert: true,
          },
        });
        messageDocs.push({ chat: chatId, from: user.id, text, createdAt: now, updatedAt: now });
      }

      await ExamNote.create({ exam: exam._id, from: user.id, fromName: user.name, text: message, to: validIds, at: now } as object);
      if (chatOps.length) {
        await Chat.bulkWrite(chatOps as never, { ordered: false });
        await ChatMessage.insertMany(messageDocs, { ordered: false });
      }

      push(validIds, {
        title: `${user.name} · Exam note`,
        body: `${exam.title}: ${message.slice(0, 110)}`,
        href: `/exams/${examId}`,
        channel: "messages",
        tag: `exam-fb:${examId}`,
      });

      if (alsoEmail) {
        mailExamFeedback({
          recipients: validIds,
          senderName: user.name,
          examId,
          examTitle: exam.title,
          message,
        });
      }

      await deed(user, `Sent exam feedback for “${exam.title}” (${audience.replace("_", " ")}) to ${validIds.length} students`);
      revalidatePath(`/exams/${examId}/results`);

      return {
        data: { sent: validIds.length },
        message: `Message sent to ${validIds.length} ${validIds.length === 1 ? "student" : "students"}.`,
      };
    },
  );
}
