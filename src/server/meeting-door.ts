import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { isValidObjectId, Types } from "mongoose";
import type { z } from "zod";
import { runAs, UserError, type Result } from "@/lib/action";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { devAuthEnabled } from "@/lib/dev-auth";
import { guestName } from "@/lib/meeting";
import { Batch, Meeting } from "@/lib/models";
import { can, isStaffRole, roleAllowed } from "@/lib/rbac";
import { AuthError, ForbiddenError, requirePollingUser, requireUser, type ReadyUser } from "@/lib/session";
import type { BatchDoc, MeetingDoc, Role } from "@/lib/types";
import { classForAction, type ClassDoc } from "./classes";

/**
 * Who comes into a live class. A classroom knows its people. A meeting lets in anybody with its link, also somebody without an account:
 * they type a name and get a guest pass, a signed cookie that opens that one meeting and nothing else on the site.
 */
export type LiveUser = ReadyUser & { guest?: true };
const COOKIE = "cc_guest", LASTS_S = 30 * 86_400;
function stamp(words: string) {
  const key = process.env.AUTH0_SECRET || (devAuthEnabled ? "only on a developer's own computer" : "");
  if (!key) throw new UserError("Guests need AUTH0_SECRET on this server. The README says how to set it.");
  return createHmac("sha256", key).update(`meeting-guest:${words}`).digest("base64url");
}
export function makePass(meeting: string, id: string, name: string, now = Date.now()) {
  const words = [meeting, id, Buffer.from(name).toString("base64url"), Math.floor(now / 1000 + LASTS_S).toString(36)].join(".");
  return `${words}.${stamp(words)}`;
}
/** The guest a pass belongs to. Null for another meeting's pass, an old one, and one that nobody here has signed. */
export function readPass(pass: string | undefined, meeting: string, now = Date.now()) {
  const [, words, of, id, name, until, given] = /^(([a-f\d]{24})\.([a-f\d]{24})\.([\w-]{1,400})\.([a-z\d]{1,9}))\.([\w-]{43})$/.exec(pass ?? "") ?? [];
  if (!words || !given || of !== meeting || parseInt(until!, 36) * 1000 < now) return null;
  if (!timingSafeEqual(Buffer.from(stamp(words)), Buffer.from(given))) return null;
  const said = guestName(Buffer.from(name!, "base64url").toString());
  return said ? { id: id!, name: said } : null;
}
const asUser = (g: { id: string; name: string }): LiveUser => ({ id: g.id, name: g.name, email: "", photo: "", photoHidden: true, role: "student", approved: true, rollNumber: "", className: "", guest: true });
/** The guest this browser is in this meeting, if any. */
export async function guestIn(meeting: string): Promise<LiveUser | null> { const g = readPass((await cookies()).get(COOKIE)?.value, meeting); return g && asUser(g); }
/** Gives this browser a pass. Whoever comes back under the same name stays the same person, so nobody is counted twice. */
export async function letGuestIn(meeting: string, name: string): Promise<LiveUser> {
  const before = await guestIn(meeting), guest = before?.name === name ? before : asUser({ id: String(new Types.ObjectId()), name });
  (await cookies()).set(COOKIE, makePass(meeting, guest.id, name), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: LASTS_S });
  return guest;
}

/**
 * Who is asking, in the live class or meeting `id`. Somebody signed in is always themselves. Only without a working account does a guest
 * pass count, and only for its own meeting. `often` is for what a screen repeats by itself.
 */
export async function requireLiveUser(id: string, often = false): Promise<LiveUser> {
  try { return await (often ? requirePollingUser() : requireUser()); }
  catch (err) { const guest = err instanceof AuthError && isValidObjectId(id) ? await guestIn(id) : null; if (!guest) throw err; return guest; }
}

/** The meeting's own teacher, whoever made it, and The Architect. */
export const runsMeeting = (m: Pick<MeetingDoc, "teacherId" | "by">, user: LiveUser) => !user.guest && isStaffRole(user.role) && (user.role === "admin" || String(m.teacherId) === user.id || String(m.by) === user.id);
export async function findMeeting(id: string) { return isValidObjectId(id) ? (await connectDb(), Meeting.findOne({ _id: id, closedAt: null }).lean<MeetingDoc>()) : null; }

/** Where a live class happens. `batch` is empty in a meeting, and so is everything that hangs on a classroom: its register, its Stream, its students. */
export interface Place { id: string; name: string; open: boolean; teacherId: string; canTeach: boolean; batch: ClassDoc | null }
export async function placeFor(id: string, user: LiveUser, teach = false): Promise<Place> {
  const m = await findMeeting(id);
  if (!m) { const { batch, canTeach } = await classForAction(id, user, teach); return { id, name: batch.name, open: false, teacherId: String(batch.teacherId), canTeach, batch }; }
  const canTeach = runsMeeting(m, user);
  if (teach && !canTeach) throw new UserError("Only the person who runs this meeting can do that.");
  return { id, name: m.title, open: true, teacherId: String(m.teacherId), canTeach, batch: null };
}

/** For the live class screen, which asks often: only who is in it, at most 20 seconds old. */
export async function liveAccess(id: string, user: LiveUser) {
  if (!isValidObjectId(id)) throw new UserError("You're not a member of that class.");
  const found = await cached(`members:${id}`, 20_000, async () => {
    const batch = await Batch.findById(id).select("teacherId students").lean<BatchDoc>().exec(), meeting = batch ? null : await findMeeting(id);
    return batch || meeting ? { batch, meeting } : null;
  });
  if (found?.meeting) return { canTeach: runsMeeting(found.meeting, user) };
  const batch = found?.batch, canTeach = Boolean(batch) && (user.role === "admin" || (can(user, "classes:manage") && String(batch!.teacherId) === user.id));
  if (!canTeach && !batch?.students.some((s) => String(s) === user.id)) throw new UserError("You're not a member of that class.");
  return { canTeach };
}

/**
 * `run`, for what happens inside a live class. In a classroom `roles` decides who may, as everywhere. A meeting has no roles:
 * there it is either whoever runs it (`teach`), or anybody who is in it.
 */
export async function runLive<S extends z.ZodType<{ id: string }>, T>(
  roles: Role[], schema: S, input: unknown, handler: (data: z.output<S>, user: LiveUser, place: Place) => Promise<{ message?: string; data?: T } | void>, teach = false,
): Promise<Result<T>> {
  const id = String((input as { id?: unknown } | null)?.id ?? "");
  return runAs(() => requireLiveUser(id), schema, input, async (d, user) => {
    const place = await placeFor(d.id, user, teach);
    if (!place.open && !roleAllowed(user.role, roles)) throw new ForbiddenError("You don't have access to do that.", `Somebody signed in as ${user.role} tried something only for ${roles.join(", ")}`);
    return handler(d, user, place);
  });
}
