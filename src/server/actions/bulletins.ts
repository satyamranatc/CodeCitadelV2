"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { run, runWithPermission, UserError, zId, zLinks, zOptional, zText } from "@/lib/action";
import { BULLETIN_KIND_IDS, DAY, endOf, MESSAGE_MAX, MOST_BULLETIN_LINKS, MOST_DAYS, MOST_PHOTOS, phaseOf, TITLE_MAX } from "@/lib/bulletins";
import { fmtDateTime, fromLocalInput } from "@/lib/format";
import { deed } from "@/lib/log";
import { Bulletin } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { BulletinDoc } from "@/lib/types";
import { dropPhotos, mayChange, markPosted, photosToPost } from "../bulletins";

const zLocal = z.union([z.literal(""), z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, "Choose a date and a time.")]);
const schema = z.object({
  /** Made on the page, so a second press after a lost answer changes the same one and never makes two. */
  id: zId, fresh: z.boolean(), kind: z.enum(BULLETIN_KIND_IDS), title: zText(TITLE_MAX, "A title"), message: zOptional(MESSAGE_MAX), links: zLinks.refine((l) => l.length <= MOST_BULLETIN_LINKS, `One announcement can hold ${MOST_BULLETIN_LINKS} links.`), photos: z.array(zId).max(MOST_PHOTOS, `One announcement can hold ${MOST_PHOTOS} photos.`),
  /** Empty means now. */ from: zLocal, /** Either a number of days, or the moment it ends. */ days: z.number("Write for how many days.").int("Days are whole numbers.").min(1, "It has to show for at least 1 day.").max(MOST_DAYS, `It can show for at most ${MOST_DAYS} days.`).nullable(), until: zLocal, /** Students who read it see it as new again. */ again: z.boolean(),
});
const pages = () => { revalidatePath("/desk", "layout"); revalidatePath("/dashboard"); };
async function mine(id: string, user: Parameters<typeof mayChange>[0]) {
  const row = await Bulletin.findById(id).lean<BulletinDoc>();
  if (!row) throw new UserError("That announcement isn’t here any more. Reload the page.");
  if (!mayChange(user, row)) throw new UserError("Only the person who wrote it, management and The Architect can change it.");
  return row;
}

export async function saveBulletin(input: unknown) {
  return runWithPermission(["announcements:institute"], schema, input, async ({ id, fresh, photos: asked, from, days, until, again, ...words }, user) => {
    const made = fresh && !(await Bulletin.exists({ _id: id })), old = made ? null : await mine(id, user), now = Date.now(), was = old && phaseOf(old, now);
    // One that students see already keeps its start. Everything else starts when asked, and never in the past.
    const start = was === "live" ? new Date(old!.from) : new Date(Math.max(now, from ? +fromLocalInput(from) : now)), end = days ? endOf(was === "live" ? now : start, days) : until ? fromLocalInput(until) : null;
    if (!end) throw new UserError("Choose until when it shows.");
    if (+end <= Math.max(now, +start)) throw new UserError("The end has to be later than the start.");
    if (+end - Math.max(now, +start) > MOST_DAYS * DAY || +start - now > MOST_DAYS * DAY) throw new UserError(`That is too far away. Stay within ${MOST_DAYS} days.`);
    if (made) await rateLimit("bulletin", user.id, 20, 3600);
    const photos = await photosToPost(user.id, asked, old?.photos ?? []), doc = { ...words, photos, from: start, until: end };
    if (made) await Bulletin.create({ _id: id, ...doc, by: user.id } as object);
    // One that had ended begins again for everybody.
    else await Bulletin.updateOne({ _id: id }, { $set: { ...doc, ...((again || was === "over") && { read: [] }) } });
    await markPosted(photos.map((p) => p.id));
    const gone = (old?.photos ?? []).map((p) => p.id).filter((p) => !asked.includes(p)); if (gone.length) after(() => dropPhotos(gone));
    if (made) await deed(user, `wrote an announcement for all students: ${words.title}`);
    pages();
    return { message: +start > now ? `It shows from ${fmtDateTime(start)}` : made || was === "over" ? "Students see it on their home page now" : "Saved" };
  });
}
/** Takes it off the home pages now. It stays in the list, so it can be shown again. */
export async function endBulletin(input: unknown) {
  return runWithPermission(["announcements:institute"], z.object({ id: zId }), input, async ({ id }, user) => {
    const row = await mine(id, user), now = new Date();
    if (phaseOf(row, +now) === "live") await Bulletin.updateOne({ _id: id }, { $set: { until: now } });
    pages();
    return { message: "Students don’t see it any more" };
  });
}
export async function deleteBulletin(input: unknown) {
  return runWithPermission(["announcements:institute"], z.object({ id: zId }), input, async ({ id }, user) => {
    const row = await mine(id, user);
    await Bulletin.deleteOne({ _id: id }); await deed(user, `deleted the announcement ${row.title}`);
    after(() => dropPhotos(row.photos.map((p) => p.id)));
    pages();
    return { message: "Announcement deleted" };
  });
}
/** A student read it. It folds up on their home page, and the writer's count goes up. */
export async function readBulletin(input: unknown) {
  return run(["student"], z.object({ id: zId }), input, async ({ id }, user) => { await Bulletin.updateOne({ _id: id }, { $addToSet: { read: user.id } }, { timestamps: false }); });
}
