"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText } from "@/lib/action";
import { CHEERS_KEPT, PRAISE_CHEER_MAX, PRAISE_COMMENT_MAX, praiseExpiresAt } from "@/lib/praise";
import { rateLimit } from "@/lib/rate-limit";
import { Batch, Notice, StudentPraise, User } from "@/lib/models";
import type { BatchDoc, StudentPraiseDoc, UserDoc } from "@/lib/types";
import { classForAction } from "../classes";
import { apartFrom, mayPost } from "../community";
import { refuseBadWords } from "../moderate";
import { push } from "../push";

const STAFF = ["teacher", "admin"] as const;

/** Only for what a teacher changes. A like or a cheer already shows on the page it was given on, and building Home again for each tap made it slow. */
function refreshPraiseViews(classId: string) {
  revalidatePath(`/classes/${classId}`);
  revalidatePath(`/classes/${classId}/people`);
  revalidatePath("/dashboard");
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

/** A shoutout for a student of the class, on Home for 24 hours. Praising the same student again starts the 24 hours anew instead of adding a second one. */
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
        throw new UserError("That student isn't in this class.");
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
        // The time it was made is locked by the database layer, and without this the new time was dropped without a word.
        await StudentPraise.updateOne({ _id: existing._id }, { $set: { comment, expiresAt, createdAt: now } }, { overwriteImmutable: true });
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

      // It also stands in the student's own Activity.
      if (studentId !== user.id) {
        const noticeText = comment ? `${batch.name}: ${comment}` : batch.name;
        await Notice.updateOne(
          { to: studentId, from: user.id, kind: "praise", post: batch._id } as object,
          { $set: { at: now, text: noticeText.slice(0, 200) } },
          { upsert: true },
        );
      }

      push([studentId], {
        title: `${user.name} praised you in ${batch.name}!`,
        body: comment || "It stays on Home for 24 hours. Aethria is cheering for you.",
        href: "/dashboard",
        channel: "reminders",
        tag: `praise:${classId}:${studentId}`,
        card: true,
      });

      refreshPraiseViews(classId);
      return {
        message: existing
          ? `${student.name}'s shoutout is changed. It stays on Home for 24 hours from now.`
          : `${student.name} has a shoutout on Home for 24 hours.`,
        data: { id: praiseId },
      };
    },
  );
}

/** Takes a shoutout down before its 24 hours are over. */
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
      if (!deleted) throw new UserError("That shoutout has already ended.");
      refreshPraiseViews(classId);
      return { message: "The shoutout is gone from Home." };
    },
  );
}

/** The teacher's own order of the shoutouts, or back to the order by exam average. */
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
        return { message: "The order follows the exam average again." };
      }

      const ops = payload.orderedIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: id, batch: payload.classId, expiresAt: { $gt: now } },
          update: { $set: { manualOrder: idx } },
        },
      }));
      if (ops.length) await StudentPraise.bulkWrite(ops as never, { ordered: false });
      refreshPraiseViews(payload.classId);
      return {};
    },
  );
}

/** A like on a shoutout, or taking it back. The page says which of the two it means, so a quick second tap can't turn it round. */
export async function likePraise(input: unknown) {
  return run([], z.object({ praiseId: zId, on: z.boolean() }), input, async ({ praiseId, on }, user) => {
    await rateLimit("praise-like", user.id, 120, 3600);
    const { praise, batch, now } = await loadAccessiblePraise(praiseId, user), studentId = String(praise.student);
    await StudentPraise.updateOne({ _id: praise._id }, { [on ? "$addToSet" : "$pull"]: { likes: user.id } }, { timestamps: false });
    if (studentId === user.id || (user.role === "student" && (await apartFrom(user.id)).includes(studentId))) return;
    const mine = { to: studentId, from: user.id, kind: "praise_like", post: batch._id } as object;
    await (on ? Notice.updateOne(mine, { $set: { at: now, text: batch.name } }, { upsert: true }) : Notice.deleteOne(mine));
  });
}

/** A few kind words under a shoutout. They are words for others to read, so whoever may not write in the community may not write here either. */
export async function cheerPraise(input: unknown) {
  return run(
    [],
    z.object({
      praiseId: zId,
      text: zText(PRAISE_CHEER_MAX, "Praise note"),
    }),
    input,
    async ({ praiseId, text }, user) => {
      await mayPost(user);
      refuseBadWords(text);
      await rateLimit("praise-cheer", user.id, 30, 3600);
      const { praise, batch, now } = await loadAccessiblePraise(praiseId, user);

      const studentId = String(praise.student);
      if (studentId === user.id) {
        throw new UserError("This one is yours. Your classmates and teachers can cheer for you.");
      }
      if (user.role === "student" && (await apartFrom(user.id)).includes(studentId)) throw new UserError("This shoutout has ended or was removed.");

      await StudentPraise.updateOne({ _id: praise._id }, { $push: { cheers: { $each: [{ from: user.id, text, at: now }], $slice: -CHEERS_KEPT } } }, { timestamps: false });

      // It also stands in the student's own Activity.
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

      return {
        message: "Your cheer was sent.",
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
