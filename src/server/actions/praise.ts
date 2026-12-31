"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText } from "@/lib/action";
import { PRAISE_CHEER_MAX, PRAISE_COMMENT_MAX, praiseExpiresAt } from "@/lib/praise";
import { rateLimit } from "@/lib/rate-limit";
import { Batch, Notice, StudentPraise, User } from "@/lib/models";
import type { BatchDoc, StudentPraiseDoc, UserDoc } from "@/lib/types";
import { classForAction } from "../classes";
import { refuseBadWords } from "../moderate";
import { push } from "../push";

const STAFF = ["teacher", "admin"] as const;

function refreshPraiseViews(classId: string) {
  revalidatePath(`/classes/${classId}`);
  revalidatePath(`/classes/${classId}/people`);
  revalidatePath("/dashboard");
  revalidatePath("/community/activity");
}

async function loadAccessiblePraise(praiseId: string, user: { id: string; role: string }) {
  const now = new Date();
  const praise = await StudentPraise.findOne({ _id: praiseId, expiresAt: { $gt: now } }).lean<StudentPraiseDoc | null>();
  if (!praise) throw new UserError("This shoutout has ended or was removed.");

  const batch = await Batch.findById(praise.batch).select("name teacherId students").lean<Pick<BatchDoc, "_id" | "name" | "teacherId" | "students"> | null>();
  if (!batch) throw new UserError("This class no longer exists.");

  const isMember =
    user.role === "admin" ||
    String(batch.teacherId) === user.id ||
    String(praise.student) === user.id ||
    batch.students.some((s) => String(s) === user.id);
  if (!isMember) throw new UserError("You don't have access to this class shoutout.");

  return { praise, batch, now };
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

      // Record in the student's personal Community Activity feed.
      if (studentId !== user.id) {
        const noticeText = comment ? `${batch.name} — ${comment}` : batch.name;
        await Notice.updateOne(
          { to: studentId, from: user.id, kind: "praise", post: batch._id } as object,
          { $set: { at: now, text: noticeText.slice(0, 200) } },
          { upsert: true },
        );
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

/**
 * Lets the class teacher manually set the shoutout order, or reset back to automatic exam-scorecard ranking.
 */
export async function reorderClassPraises(input: unknown) {
  return run(
    [...STAFF],
    z.union([
      z.object({ classId: zId, mode: z.literal("auto") }),
      z.object({ classId: zId, mode: z.literal("manual"), orderedIds: z.array(zId).min(1).max(100) }),
    ]),
    input,
    async (payload, user) => {
      await classForAction(payload.classId, user, true);
      const now = new Date();
      if (payload.mode === "auto") {
        await StudentPraise.updateMany(
          { batch: payload.classId, expiresAt: { $gt: now } },
          { $set: { manualOrder: null } },
        );
        refreshPraiseViews(payload.classId);
        return { message: "Shoutouts reset to automatic exam score order." };
      }

      const ops = payload.orderedIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: id, batch: payload.classId, expiresAt: { $gt: now } },
          update: { $set: { manualOrder: idx } },
        },
      }));
      if (ops.length) await StudentPraise.bulkWrite(ops as never, { ordered: false });
      refreshPraiseViews(payload.classId);
      return { message: "Shoutout order updated." };
    },
  );
}

/** Lets classmates and teachers like or unlike an active class shoutout, recording likes in the student's Community Activity. */
export async function togglePraiseLike(input: unknown) {
  return run(
    [],
    z.object({ praiseId: zId }),
    input,
    async ({ praiseId }, user) => {
      await rateLimit("praise-like", user.id, 120, 3600);
      const { praise, batch, now } = await loadAccessiblePraise(praiseId, user);
      const alreadyLiked = (praise.likes ?? []).some((id) => String(id) === user.id);

      const updated = await StudentPraise.findByIdAndUpdate(
        praise._id,
        alreadyLiked ? { $pull: { likes: user.id } } : { $addToSet: { likes: user.id } },
        { returnDocument: "after" },
      ).lean<StudentPraiseDoc | null>();

      const studentId = String(praise.student);
      if (studentId !== user.id) {
        if (alreadyLiked) {
          await Notice.deleteOne({ to: studentId, from: user.id, kind: "praise_like", post: batch._id } as object);
        } else {
          await Notice.updateOne(
            { to: studentId, from: user.id, kind: "praise_like", post: batch._id } as object,
            { $set: { at: now, text: batch.name } },
            { upsert: true },
          );
        }
      }

      refreshPraiseViews(String(batch._id));
      const likes = (updated?.likes ?? []).map(String);
      return {
        data: { liked: !alreadyLiked, likeCount: likes.length },
      };
    },
  );
}

/** Lets classmates and teachers add a short praise/cheer note on an active shoutout, shown in Community Activity. */
export async function cheerPraise(input: unknown) {
  return run(
    [],
    z.object({
      praiseId: zId,
      text: zText(PRAISE_CHEER_MAX, "Praise note"),
    }),
    input,
    async ({ praiseId, text }, user) => {
      refuseBadWords(text);
      await rateLimit("praise-cheer", user.id, 30, 3600);
      const { praise, batch, now } = await loadAccessiblePraise(praiseId, user);

      const studentId = String(praise.student);
      if (studentId === user.id) {
        throw new UserError("Your classmates and teachers can cheer your shoutout!");
      }

      await StudentPraise.updateOne(
        { _id: praise._id },
        { $push: { cheers: { from: user.id, text, at: now } } },
      );

      // Record in the praised student's personal Community Activity feed.
      await Notice.updateOne(
        { to: studentId, from: user.id, kind: "praise_cheer", post: batch._id } as object,
        { $set: { at: now, text } },
        { upsert: true },
      );

      push([studentId], {
        title: `${user.name} cheered your shoutout!`,
        body: text,
        href: "/community/activity",
        channel: "reminders",
        tag: `praise-cheer:${praiseId}`,
        card: true,
      });

      refreshPraiseViews(String(batch._id));
      return {
        message: "Your praise was added!",
        data: {
          fromId: user.id,
          fromName: user.name,
          fromPhoto: user.photo,
          text,
          at: now.toISOString(),
        },
      };
    },
  );
}
