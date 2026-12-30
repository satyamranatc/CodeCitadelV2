"use server";
import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { run, UserError, zId, zText } from "@/lib/action";
import { fmtLength } from "@/lib/class-recording";
import { connectDb } from "@/lib/db";
import { deed } from "@/lib/log";
import { Batch } from "@/lib/models";
import type { BatchDoc } from "@/lib/types";
import { giveBack, unlock } from "@/lib/youtube";
import { push } from "../push";
import { dropLink, linkNow } from "../youtube";

/** Gives the key back to Google and forgets it here. Videos that are on YouTube stay there. */
export async function disconnectYouTube() {
  return run(["admin"], z.undefined(), undefined, async (_, user) => {
    const link = await linkNow(); if (!link) return { message: "Disconnected" };
    // A key that can't be opened any more is only forgotten.
    let told = false; try { told = await giveBack(unlock(link.key)); } catch { /* It stays false. */ }
    await dropLink(); await deed(user, `Disconnected the YouTube channel ${link.title}`);
    revalidatePath("/admin/youtube");
    return { message: told ? "Disconnected" : "Forgotten here. Google couldn’t be told, so also remove CodeCitadel at myaccount.google.com/connections." };
  });
}

const publishSchema = z.object({
  classId: zId,
  videoId: z.string().trim().regex(/^[\w-]{6,20}$/, "Invalid YouTube video ID."),
  title: zText(200, "Title"),
  recordedAt: z.number().finite(),
  seconds: z.number().min(0).max(86_400).default(0),
  /** The lecture whose first video YouTube refused. It gets this one instead. */ lectureId: zId.optional(),
});

/**
 * Architect-only: publishes an uploaded Unlisted YouTube class recording straight into that class's Lectures tab.
 * Idempotent per (classId, videoId) so retrying never creates duplicate lecture entries.
 */
export async function publishRecordedLecture(input: unknown) {
  return run(["admin"], publishSchema, input, async ({ classId, videoId, title, recordedAt, seconds, lectureId: mend }, user) => {
    await connectDb();
    const batch = await Batch.findById(classId).select("name students lectures").lean<BatchDoc>();
    if (!batch) throw new UserError("Class not found.");

    const youtubeUrl = `https://youtu.be/${videoId}`;
    const existing = (batch.lectures ?? []).find((l) => (l.youtubeUrl ?? "").includes(videoId));
    if (existing) {
      return {
        message: "Already in class lectures",
        data: { lectureId: String(existing._id), youtubeUrl, alreadyAdded: true },
      };
    }

    if (mend && (await Batch.updateOne({ _id: classId, "lectures._id": mend }, { $set: { "lectures.$.youtubeUrl": youtubeUrl } })).matchedCount) {
      await deed(user, `Gave the lecture "${title}" in ${batch.name} a new video`);
      revalidatePath(`/classes/${classId}`, "layout");
      revalidatePath("/lectures");
      return { message: "The lecture has the new video", data: { lectureId: mend, youtubeUrl, alreadyAdded: true } };
    }

    const lectureId = new Types.ObjectId();
    const durationNote = seconds > 0 ? ` (${fmtLength(seconds)})` : "";
    const description = `Recorded live class${durationNote}. Uploaded as Unlisted from Code Citadel.`;
    // The address is part of the question, so two tries at the same moment still make one lecture.
    const { modifiedCount } = await Batch.updateOne(
      { _id: classId, "lectures.youtubeUrl": { $ne: youtubeUrl } },
      {
        $push: {
          lectures: {
            _id: lectureId,
            title,
            description,
            youtubeUrl,
            notesUrl: "",
            moduleTitle: "",
            tags: [],
            date: new Date(recordedAt),
          },
        },
      },
    );

    if (!modifiedCount) {
      const now = await Batch.findById(classId).select("lectures").lean<BatchDoc>(), there = now?.lectures?.find((l) => l.youtubeUrl === youtubeUrl);
      if (!there) throw new UserError("Class not found.");
      return { message: "Already in class lectures", data: { lectureId: String(there._id), youtubeUrl, alreadyAdded: true } };
    }

    await deed(user, `Published recorded lecture "${title}" to ${batch.name}`);
    push(batch.students, {
      title: "New class recording",
      body: `${title}, ${batch.name}`,
      href: `/classes/${classId}/lectures`,
      channel: "reminders",
    });

    revalidatePath(`/classes/${classId}`, "layout");
    revalidatePath("/lectures");
    return {
      message: `Added to ${batch.name} lectures`,
      data: { lectureId: String(lectureId), youtubeUrl, alreadyAdded: false },
    };
  });
}
