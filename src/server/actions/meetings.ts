"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, runAs, UserError, zId, zText } from "@/lib/action";
import { fromLocalInput, toLocalInput } from "@/lib/format";
import { livekitConfigured } from "@/lib/livekit";
import { guestName, newCode, readCode } from "@/lib/meeting";
import { Meeting, User } from "@/lib/models";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { roleOf } from "@/lib/admins";
import { AuthError, requireUser } from "@/lib/session";
import type { MeetingDoc, UserDoc } from "@/lib/types";
import { activeSession, beginSession, endSession, enterMeeting } from "../live";
import { poke } from "../live-hub";
import { findMeeting, letGuestIn, runsMeeting } from "../meeting-door";
import { meetingBy, meetingTime, meetingUrl } from "../meetings";
import { refuseBadWords } from "../moderate";
import { push } from "../push";

const STAFF = ["teacher", "management", "admin"] as const;

/** Makes a meeting, or changes one. Its link is made once and never changes. Management can give it to a teacher, who is told. */
export async function saveMeeting(input: unknown) {
  const schema = z.object({ id: zId.optional(), title: zText(100, "Title"), teacherId: zId.optional(), at: z.string().regex(/^(\d{4}-\d\d-\d\dT\d\d:\d\d)?$/, "Pick a day and a time.").default(""), large: z.boolean().default(false) });
  return run([...STAFF], schema, input, async ({ id, title, teacherId, at, large }, user) => {
    const old = id ? await findMeeting(id) : null;
    if (id && (!old || !runsMeeting(old, user))) throw new UserError("Only the person who runs this meeting can change it.");
    // A teacher runs their own. Everybody else says who does.
    const host = user.role === "teacher" ? String(old?.teacherId ?? user.id) : teacherId ?? user.id;
    if (host !== user.id && host !== String(old?.teacherId)) { const t = await User.findById(host).lean<UserDoc>(), role = t && roleOf(t); if (!t || !(role === "admin" || (role === "teacher" && t.isApproved))) throw new UserError("Pick a teacher from the list."); }
    const when = at ? fromLocalInput(at) : null;
    if (when && Number.isNaN(+when)) throw new UserError("Pick a day and a time.");
    if (when && +when < Date.now() - 60_000 && at !== toLocalInput(old?.at)) throw new UserError("That time has passed already.");
    const next = { title, teacherId: host, at: when, large };
    if (!old) await rateLimit("meeting", user.id, 30, 3600);
    const saved = old ? await Meeting.findByIdAndUpdate(old._id, { $set: next }, { returnDocument: "after" }).lean<MeetingDoc>() : ((await Meeting.create({ ...next, by: user.id, code: newCode() } as object)) as unknown as MeetingDoc);
    // Told once, and again only when it became theirs or its time changed.
    if (host !== user.id && (host !== String(old?.teacherId) || +(old?.at ?? 0) !== +(when ?? 0))) push([host], { title: "You have a meeting to run", body: `${title}${when ? `, ${meetingTime(when)}` : ""}`, href: "/meetings", channel: "reminders", tag: `meeting:${String(saved!._id)}` });
    revalidatePath("/meetings");
    return { message: old ? "Meeting saved" : "Meeting ready. Share its link with anybody.", data: { code: saved!.code, url: meetingUrl(saved!.code) } };
  });
}
/** Takes a meeting away. Its link then says so to whoever opens it. */
export async function deleteMeeting(input: unknown) {
  return run([...STAFF], z.object({ id: zId }), input, async ({ id }, user) => {
    const m = await findMeeting(id);
    if (!m || !runsMeeting(m, user)) throw new UserError("Only the person who runs this meeting can delete it.");
    await Meeting.updateOne({ _id: id }, { $set: { closedAt: new Date() } });
    const session = await activeSession(id);
    if (session) { await endSession(session._id, "manual"); poke(id); }
    revalidatePath("/meetings");
    return { message: "Meeting deleted" };
  });
}
/** Starts it, as often as they like. Whoever waits behind the link comes in by themselves. */
export async function startMeeting(input: unknown) {
  return run([...STAFF], z.object({ id: zId }), input, async ({ id }, user) => {
    const m = await findMeeting(id);
    if (!m || !runsMeeting(m, user)) throw new UserError("Only the person who runs this meeting can start it.");
    if (!(await activeSession(id))) await beginSession({ batch: id, teacher: user.id, title: m.title, direct: !(m.large && livekitConfigured()), open: true });
    revalidatePath("/meetings");
    return { data: { id } };
  });
}
/** Anybody with the link, with or without an account. Before the meeting starts this only remembers their name, and says that it hasn't. */
export async function joinMeeting(input: unknown) {
  const known = () => requireUser().catch((err: unknown) => { if (err instanceof AuthError) return null; throw err; });
  return runAs(known, z.object({ code: z.string().max(40), name: z.string().max(200).default("") }), input, async ({ code, name }, user) => {
    await rateLimit("meet", await clientIp(), 300, 600);
    const m = readCode(code) ? await meetingBy(code) : null;
    if (!m) throw new UserError("This meeting is no longer there. Ask for a new link.");
    let who = user;
    if (!who) {
      const said = guestName(name);
      if (!said) throw new UserError("Write your name, so everybody knows who you are.");
      refuseBadWords(said);
      who = await letGuestIn(String(m._id), said);
    }
    const id = String(m._id), session = await activeSession(id);
    if (session && !runsMeeting(m, who)) { if (!(await enterMeeting(session, who))) throw new UserError("This meeting is full."); poke(id, 250); }
    return { data: { id, live: Boolean(session) } };
  });
}
