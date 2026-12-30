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
import { chatOf } from "../messages";
import { refuseBadWords } from "../moderate";
import { push } from "../push";

const MANAGERS = ["management", "management_plus", "admin"] as const;

export async function logAcademicIntervention(input: unknown) {
  return run(
    [...MANAGERS],
    z.object({
      studentId: zId,
      batchId: zId.optional(),
      category: z.enum(["attendance", "academics", "assignments", "engagement", "mentoring"]),
      note: z.string().trim().min(5, "Write a few words more.").max(1000),
    }),
    input,
    async ({ studentId, batchId, category, note }, user) => {
      await rateLimit("mgmt-intervention", user.id, 60, 3600);
      const student = await User.findById(studentId).select("role").lean<{ role: Role }>();
      if (!student || !isLearnerRole(student.role)) throw new UserError("Student not found.");
      if (batchId && !(await Batch.exists({ _id: batchId, students: studentId }))) throw new UserError("That student isn't in this class.");
      const created = await AcademicIntervention.create({
        studentId,
        batchId: batchId ?? null,
        category,
        status: "open",
        note,
        outcome: "",
        createdBy: user.id,
        createdByName: user.name,
      });
      revalidatePath(`/management/students/${studentId}`);
      revalidatePath("/dashboard");
      return {
        data: {
          id: String(created._id),
          category: created.category,
          status: created.status,
          note: created.note,
          outcome: "",
          createdByName: created.createdByName,
          createdAt: new Date(created.createdAt).toISOString(),
          resolvedAt: null,
        },
        message: "Note saved.",
      };
    },
    "reports:view:institute",
  );
}

export async function updateInterventionStatus(input: unknown) {
  return run(
    [...MANAGERS],
    z.object({
      id: zId,
      studentId: zId,
      status: z.enum(["open", "in_progress", "resolved"]),
      outcome: z.string().trim().max(600).optional(),
    }),
    input,
    async ({ id, studentId, status, outcome }, user) => {
      await rateLimit("mgmt-intervention", user.id, 60, 3600);
      const updated = await AcademicIntervention.findOneAndUpdate(
        { _id: id, studentId },
        {
          $set: {
            status,
            ...(outcome !== undefined && { outcome }),
            resolvedAt: status === "resolved" ? new Date() : null,
          },
        },
        { returnDocument: "after" },
      ).lean();
      if (!updated) throw new UserError("Intervention record not found.");
      revalidatePath(`/management/students/${studentId}`);
      revalidatePath("/dashboard");
      return {
        data: {
          id: String(updated._id),
          status: updated.status,
          outcome: updated.outcome ?? "",
          resolvedAt: updated.resolvedAt ? new Date(updated.resolvedAt).toISOString() : null,
        },
        message: status === "resolved" ? "Marked as done." : "Saved.",
      };
    },
    "reports:view:institute",
  );
}

/**
 * Sends a management message & personalized feedback to students after an exam has ended.
 * It is kept with the exam (`ExamNote`), where the student finds it for good. It also goes out as a chat message, which is deleted
 * after 6 hours like every other, as a push notification and optionally by email. The institute Activity Log gets one entry.
 */
export async function sendExamFeedback(input: unknown) {
  return run(
    [...MANAGERS],
    z.object({
      examId: zId,
      audience: z.enum(["all", "submitted", "passed", "failed", "not_taken"]),
      message: z.string().trim().min(5, "Write a few words more.").max(850, "Keep the message under 850 characters."),
      includeScore: z.boolean().default(true),
      alsoEmail: z.boolean().default(true),
    }),
    input,
    async ({ examId, audience, message, includeScore, alsoEmail }, user) => {
      refuseBadWords(message);
      await rateLimit("mgmt-exam-feedback", user.id, 20, 3600);

      const exam = await Exam.findById(examId)
        .select("title subject status startDate endDate selfPractice examType batches totalMarks passingMarks")
        .lean<ExamDoc>();
      if (!exam || exam.status === "draft") throw new UserError("Exam not found.");
      if (examPhase(exam) !== "closed") {
        throw new UserError("You can send management feedback once the exam has ended.");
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

      if (!targetIds.length) {
        throw new UserError("No students match the selected audience for this exam.");
      }

      // Filter to active real user accounts so removed accounts are skipped cleanly.
      const existingUsers = await User.find({ _id: { $in: targetIds } }).select("_id").lean<{ _id: unknown }[]>();
      const validIds = existingUsers.map((u) => String(u._id));
      if (!validIds.length) throw new UserError("No active student accounts found for this audience.");

      const now = new Date();
      // The feedback itself stays with the exam, where everybody finds it. Only the private message is left out between two people who blocked each other.
      const apart = new Set(await apartFrom(user.id)), chatOps: object[] = [];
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
      // Batched writes — zero N+1 DB loops.
      if (chatOps.length) { await Chat.bulkWrite(chatOps as never, { ordered: false }); await ChatMessage.insertMany(messageDocs, { ordered: false }); }

      push(validIds, {
        title: `${user.name} · Exam feedback`,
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
      revalidatePath(`/management/exams/${examId}`);

      return {
        data: { sent: validIds.length },
        message: `Feedback sent to ${validIds.length} ${validIds.length === 1 ? "student" : "students"}.`,
      };
    },
    "reports:view:institute",
  );
}
