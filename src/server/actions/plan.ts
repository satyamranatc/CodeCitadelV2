"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText } from "@/lib/action";
import { Batch, ClassPlan, Subject } from "@/lib/models";
import { videoOf } from "@/lib/courses";
import { PLANS } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import type { ReadyUser } from "@/lib/session";
import type { ClassPlanDoc } from "@/lib/types";
import { classForAction } from "../classes";
import { planView } from "../plan";
import { push } from "../push";
import { forgetWatch, isClosed, MAX_PER_DAY, whoWatched } from "../recordings";

/** The admin writes the syllabus. The class's teacher teaches from it and marks each day. */
const STAFF = ["teacher", "admin"] as const, WRITER = ["admin"] as const, MOST = 250;
const GONE = "That class is no longer in the syllabus. Reload the page.";
const refresh = (id: string) => { revalidatePath(`/classes/${id}`, "layout"); revalidatePath("/classes"); };
const teach = async (id: string, user: ReadyUser) => (await classForAction(id, user, true)).batch;
const ordered = async (id: string) => [...((await ClassPlan.findById(id).select("days._id days.order days.state").lean<ClassPlanDoc>())?.days ?? [])].sort((a, b) => a.order - b.order);

/** Adds a ready syllabus, or one typed in as a list of topics. */
export async function startPlan(input: unknown) {
  const schema = z.object({ id: zId, key: zOptional(30), name: zOptional(100), topics: z.string().max(20_000).default("") });
  return run([...WRITER], schema, input, async ({ id, key, name, topics }, user) => {
    const batch = await teach(id, user), ready = PLANS.find((p) => p.key === key);
    const typed = topics.split("\n").map((t) => t.trim()).filter(Boolean);
    if (!ready && (!name || !typed.length)) throw new UserError("Give the syllabus a name, and write at least one topic.");
    if (typed.length > MOST) throw new UserError(`A syllabus can have at most ${MOST} classes.`);
    if (typed.some((t) => t.length > 160)) throw new UserError("Keep each topic under 160 characters.");
    const days = (ready?.days ?? typed.map((title) => ({ part: "", title, goal: "", points: [], practice: "" }))).map((d, i) => ({ ...d, order: i + 1 }));
    try { await ClassPlan.create({ _id: id, key: ready?.key ?? "", name: ready?.name ?? name, days } as object); }
    catch (err) { if ((err as { code?: number }).code === 11000) throw new UserError("This class already has a syllabus."); throw err; }
    // The matching subject brings its practice assignments along.
    const subject = ready && !batch.subjectId && (await Subject.findOne({ name: ready.subject }).select("_id").lean());
    if (subject) await Batch.updateOne({ _id: id, subjectId: null }, { $set: { subjectId: subject._id } });
    refresh(id);
    return { message: "Syllabus added", data: (await planView(id, batch.students, user, true)) ?? undefined };
  });
}
export async function removePlan(input: unknown) {
  return run([...WRITER], z.object({ id: zId }), input, async ({ id }, user) => {
    await teach(id, user);
    await ClassPlan.deleteOne({ _id: id }); await forgetWatch(id);
    refresh(id);
    return { message: "Syllabus removed" };
  });
}

/** Starting a class ends the one before it, so a forgotten button never leaves two running. */
export async function markDay(input: unknown) {
  return run([...STAFF], z.object({ id: zId, day: zId, state: z.enum(["todo", "now", "done"]) }), input, async ({ id, day, state }, user) => {
    const batch = await teach(id, user), now = new Date();
    const days = await ClassPlan.findOne({ _id: id, "days._id": day }).select("days._id days.startedAt").lean<ClassPlanDoc>();
    if (!days) throw new UserError(GONE);
    const started = days.days.find((d) => String(d._id) === day)?.startedAt ?? null;
    if (state === "now") await ClassPlan.updateOne({ _id: id }, { $set: { "days.$[d].state": "done", "days.$[d].doneAt": now } }, { arrayFilters: [{ "d.state": "now" }] });
    await ClassPlan.updateOne({ _id: id, "days._id": day }, { $set: { "days.$.state": state, "days.$.startedAt": state === "now" ? now : state === "done" ? (started ?? now) : null, "days.$.doneAt": state === "done" ? now : null } });
    refresh(id);
    return { data: (await planView(id, batch.students, user, true)) ?? undefined };
  });
}
export async function saveDay(input: unknown) {
  const schema = z.object({
    id: zId, day: zId.optional(), after: zId.optional(), part: zOptional(120), title: zText(160, "Topic"), goal: zOptional(300), points: z.array(z.string().trim().max(300)).max(20).default([]),
    practice: zOptional(1000), note: zOptional(2000), link: z.union([z.literal(""), z.string().trim().max(1000).regex(/^https?:\/\/\S+$/i, "Links must start with http:// or https://")]).default(""),
  });
  return run([...WRITER], schema, input, async ({ id, day, after, ...d }, user) => {
    const batch = await teach(id, user), values = { ...d, points: d.points.filter(Boolean) };
    if (day) {
      const done = await ClassPlan.updateOne({ _id: id, "days._id": day }, { $set: Object.fromEntries(Object.entries(values).map(([k, v]) => [`days.$.${k}`, v])) });
      if (!done.matchedCount) throw new UserError(GONE);
    } else {
      const days = await ordered(id), i = after ? days.findIndex((x) => String(x._id) === after) : days.length - 1;
      if (days.length >= MOST) throw new UserError(`A syllabus can have at most ${MOST} classes.`);
      const before = days[i]?.order ?? 0, next = days[i + 1]?.order ?? before + 2;
      const added = await ClassPlan.updateOne({ _id: id }, { $push: { days: { ...values, order: (before + next) / 2 } } });
      if (!added.matchedCount) throw new UserError("Add a syllabus first.");
    }
    refresh(id);
    return { message: day ? "Saved" : "Class added", data: (await planView(id, batch.students, user, true)) ?? undefined };
  });
}
/** Only the two order numbers change places, so students' answers on any class are never touched. */
export async function moveDay(input: unknown) {
  return run([...WRITER], z.object({ id: zId, day: zId, by: z.union([z.literal(1), z.literal(-1)]) }), input, async ({ id, day, by }, user) => {
    const batch = await teach(id, user), days = await ordered(id), i = days.findIndex((d) => String(d._id) === day), a = days[i], b = days[i + by];
    if (!a) throw new UserError(GONE);
    if (b) await ClassPlan.updateOne({ _id: id }, { $set: { "days.$[a].order": b.order, "days.$[b].order": a.order } }, { arrayFilters: [{ "a._id": a._id }, { "b._id": b._id }] });
    return { data: (await planView(id, batch.students, user, true)) ?? undefined };
  });
}
export async function removeDay(input: unknown) {
  return run([...WRITER], z.object({ id: zId, day: zId }), input, async ({ id, day }, user) => {
    const batch = await teach(id, user), old = await ClassPlan.findOneAndUpdate({ _id: id }, { $pull: { days: { _id: day } } } as object, { returnDocument: "before" }).lean<ClassPlanDoc>();
    for (const v of old?.days.find((d) => String(d._id) === day)?.videos ?? []) await forgetWatch(id, String(v._id));
    refresh(id);
    return { message: "Class removed", data: (await planView(id, batch.students, user, true)) ?? undefined };
  });
}

/** Teachers add these themselves: it is a daily job, and nothing in the syllabus itself changes. The video stays on YouTube. */
export async function addRecording(input: unknown) {
  return run([...STAFF], z.object({ id: zId, day: zId, link: zText(500, "The YouTube link"), name: zOptional(80) }), input, async ({ id, day, link, name }, user) => {
    const batch = await teach(id, user), video = videoOf(link); await rateLimit("recording", user.id, 60, 3600);
    if (!video) throw new UserError("That isn't a link to a YouTube video. Copy it from the Share button on the video.");
    if (await isClosed(video)) throw new UserError("YouTube won't show this video to others. Set it to Unlisted, not Private, and allow embedding, then try again.");
    const at = (await ClassPlan.findById(id).lean<ClassPlanDoc>())?.days.find((d) => String(d._id) === day); if (!at) throw new UserError(GONE);
    if (at.state === "todo") throw new UserError("Start this class or mark it as done first.");
    // The whole rule sits in the write, so two quick presses never add the same video twice.
    const done = await ClassPlan.updateOne({ _id: id, days: { $elemMatch: { _id: day, "videos.video": { $ne: video }, [`videos.${MAX_PER_DAY - 1}`]: { $exists: false } } } }, { $push: { "days.$.videos": { video, name, at: new Date() } } } as object);
    if (!done.matchedCount) throw new UserError(at.videos?.some((v) => v.video === video) ? "This recording is already added to this class." : `One class can have at most ${MAX_PER_DAY} recordings.`);
    push(batch.students, { title: `Recording added: ${at.title}`, body: batch.name, href: `/classes/${id}/syllabus`, channel: "reminders", tag: `recording:${day}` });
    refresh(id);
    return { message: "Recording added", data: (await planView(id, batch.students, user, true)) ?? undefined };
  });
}
export async function removeRecording(input: unknown) {
  return run([...STAFF], z.object({ id: zId, day: zId, recording: zId }), input, async ({ id, day, recording }, user) => {
    const batch = await teach(id, user);
    await ClassPlan.updateOne({ _id: id, "days._id": day }, { $pull: { "days.$.videos": { _id: recording } } } as object); await forgetWatch(id, recording);
    refresh(id);
    return { message: "Recording removed", data: (await planView(id, batch.students, user, true)) ?? undefined };
  });
}
/** Every student in the class against one recording, with the ones who still have to watch first. */
export async function recordingReport(input: unknown) {
  return run([...STAFF], z.object({ id: zId, recording: zId }), input, async ({ id, recording }, user) => ({ data: await whoWatched(await teach(id, user), recording) }));
}

/** A student says whether a taught class made sense. The teacher sees it at once; classmates never do. */
export async function answerDay(input: unknown) {
  return run(["student"], z.object({ id: zId, day: zId, mark: z.enum(["clear", "stuck", ""]) }), input, async ({ id, day, mark }, user) => {
    const { batch } = await classForAction(id, user);
    await rateLimit("progress", user.id, 300, 600);
    const here = { _id: id, days: { $elemMatch: { _id: day, state: { $ne: "todo" } } } };
    if (!(await ClassPlan.exists(here))) throw new UserError("You can answer once this class has been taught.");
    await ClassPlan.updateOne(here, { $pull: { "days.$.clear": user.id, "days.$.stuck": user.id } });
    if (mark) await ClassPlan.updateOne(here, { $addToSet: { [`days.$.${mark}`]: user.id } });
    return { data: (await planView(id, batch.students, user, false)) ?? undefined };
  });
}
