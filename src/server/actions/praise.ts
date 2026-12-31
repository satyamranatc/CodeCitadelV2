"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional } from "@/lib/action";
import { PRAISE_COMMENT_MAX, praiseExpiresAt } from "@/lib/praise";
import { rateLimit } from "@/lib/rate-limit";
import { StudentPraise, User } from "@/lib/models";
import type { StudentPraiseDoc, UserDoc } from "@/lib/types";
import { classForAction } from "../classes";
import { refuseBadWords } from "../moderate";
import { push } from "../push";

const STAFF = ["teacher", "admin"] as const;

function refreshPraiseViews(classId: string) {
  revalidatePath(`/classes/${classId}`);
  revalidatePath(`/classes/${classId}/people`);
  revalidatePath("/dashboard");
}

/**
 * Praises an enrolled student inside a classroom for 24 hours with an optional comment.
 * Re-praising the same student in the same class refreshes their 24h spotlight instead of duplicating.
 */
export async function praiseStudent(input: unknown) {
  return run(
    [...STAFF],
    z.object({
      classId: zId,
      studentId: zId,
      comment: zOptional(PRAISE_COMMENT_MAX),
    }),
    input,
    async ({ classId, studentId, comment }, user) => {
      const { batch } = await classForAction(classId, user, true);
      if (!batch.students.some((s) => String(s) === studentId)) {
        throw new UserError("That student is not enrolled in this class.");
      }

      if (comment) refuseBadWords(comment);
      await rateLimit("praise-student", user.id, 40, 3600);

      const student = await User.findById(studentId).select("name").lean<Pick<UserDoc, "_id" | "name"> | null>();
      if (!student) throw new UserError("That student account could not be found.");

      const now = new Date();
      const expiresAt = praiseExpiresAt(now);

      const existing = await StudentPraise.findOne({
        batch: classId,
        student: studentId,
        teacher: user.id,
        expiresAt: { $gt: now },
      }).lean<StudentPraiseDoc | null>();

      let praiseId: string;
      if (existing) {
        await StudentPraise.updateOne(
          { _id: existing._id },
          { $set: { comment, expiresAt, createdAt: now } },
        );
        praiseId = String(existing._id);
      } else {
        const created = await StudentPraise.create({
          batch: classId,
          student: studentId,
          teacher: user.id,
          comment,
          expiresAt,
        });
        praiseId = String(created._id);
      }

      push([studentId], {
        title: `${user.name} praised you in ${batch.name}!`,
        body: comment || "Open Home — Aethria is cheering for you for the next 24 hours.",
        href: "/dashboard",
        channel: "reminders",
        tag: `praise:${classId}:${studentId}`,
        card: true,
      });

      refreshPraiseViews(classId);
      return {
        message: existing
          ? `Updated ${student.name}'s 24-hour spotlight`
          : `Praised ${student.name}! They're shining on Home for 24 hours.`,
        data: { id: praiseId },
      };
    },
  );
}

/** Removes an active classroom praise early if a teacher wants to take it down. */
export async function removePraise(input: unknown) {
  return run(
    [...STAFF],
    z.object({
      classId: zId,
      praiseId: zId,
    }),
    input,
    async ({ classId, praiseId }, user) => {
      await classForAction(classId, user, true);
      const deleted = await StudentPraise.findOneAndDelete({ _id: praiseId, batch: classId }).lean<StudentPraiseDoc | null>();
      if (!deleted) throw new UserError("That praise has already ended or been removed.");
      refreshPraiseViews(classId);
      return { message: "Praise removed from Home spotlight." };
    },
  );
}
