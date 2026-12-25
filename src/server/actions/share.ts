"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runWithPermission, UserError, zId, zOptional } from "@/lib/action";
import { withKind } from "@/lib/announcement";
import { plural } from "@/lib/format";
import { Announcement, Batch } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { MOST_PEOPLE, MOST_SHARED, shareText } from "@/lib/share";
import { SITE_URL } from "@/lib/site";
import type { BatchDoc } from "@/lib/types";
import { refuseBadWords } from "../moderate";
import { push } from "../push";
import { resourcesFor, shareScope } from "../share";
import { sendMessage } from "./messages";

/** Hands notes, practice and the rest to a few students as a message, or to a whole class on its stream. */
export async function shareResources(input: unknown) {
  const schema = z.object({
    students: z.array(zId).max(MOST_PEOPLE, `Choose at most ${MOST_PEOPLE} students, or a whole class.`).default([]), classId: z.union([zId, z.literal("")]).default(""),
    items: z.array(z.string().max(300)).max(MOST_SHARED, `Choose at most ${MOST_SHARED} things at a time.`).default([]),
    link: z.union([z.literal(""), z.url({ protocol: /^https$/, error: "A link must start with https://" }).max(300)]).default(""), note: zOptional(300),
  });
  return runWithPermission(["announcements:official"], schema, input, async ({ students, classId, items, link, note }, user) => {
    if (!classId === !students.length) throw new UserError("Choose who this is for.");
    // Titles come from our own list, never from the browser, so a link can't be sent under a false name.
    const known = new Map((await resourcesFor(user)).map((r) => [r.href, r])), picked = [...new Set(items)].map((h) => known.get(h) ?? (() => { throw new UserError("One of these isn't here any more. Reload the page."); })());
    if (!picked.length && !link) throw new UserError("Choose something to share.");
    refuseBadWords(note);
    const text = shareText(note, [...picked, ...(link ? [{ title: "Link", href: link }] : [])], SITE_URL);
    if (classId) {
      const batch = await Batch.findOne({ _id: classId, ...shareScope(user) }).select("name students").lean<BatchDoc>();
      if (!batch) throw new UserError("That class isn't here any more.");
      await rateLimit("share-class", user.id, 20, 3600);
      await Announcement.create({ title: text.split("\n")[0]!.slice(0, 120), message: text, batchId: classId, createdBy: user.id, targetRole: "student", kind: "resource" });
      push(batch.students, { title: withKind(batch.name, "resource"), body: `${user.name} shared something useful`, href: `/classes/${classId}`, channel: "reminders", card: true, browserOnly: true });
      revalidatePath(`/classes/${classId}`, "layout");
      return { message: `Shared with ${batch.name}` };
    }
    if (text.length > 1000) throw new UserError("That is too long for one message. Shorten the note or share fewer things.");
    const missed: string[] = []; let sent = 0;
    for (const id of new Set(students)) { const r = await sendMessage({ id, text }); if (r.ok) sent++; else missed.push(r.message ?? "Not sent"); }
    if (!sent) throw new UserError(missed[0]!);
    return { message: missed.length ? `Sent to ${plural(sent, "student")}. ${missed.length} not sent: ${missed[0]}` : `Sent to ${plural(sent, "student")}` };
  });
}
