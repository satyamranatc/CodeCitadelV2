import "server-only";
import { rateLimit } from "@/lib/rate-limit";
import { Batch, User } from "@/lib/models";
import { isLearnerRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import type { BatchDoc, UserDoc } from "@/lib/types";

/** The link is only the class code in another form, so a new code ends the old link too. */
export const inviteUrl = (code: string) => `${SITE_URL}/join/${encodeURIComponent(code)}`;
/** The same link as a QR code, to be scanned with the phone's own camera. */
export async function inviteQr(code: string) { return (await import("qrcode")).default.toString(inviteUrl(code), { type: "svg", margin: 2, errorCorrectionLevel: "M" }); }

/** What somebody sees before they join. Opening the link changes nothing: joining is a button, so no other page can put a student in a class. */
export async function inviteFor(raw: string, user: ReadyUser) {
  // Counted like a typed code, or this page would be the quick way to guess one.
  await rateLimit("invite", user.id, 30, 600);
  const code = raw.trim().toUpperCase(), batch = /^[A-Z0-9]{4,12}$/.test(code) ? await Batch.findOne({ code, archivedAt: null }).select("name section teacherId students code").lean<BatchDoc>() : null;
  if (!batch) return null;
  const teacher = await User.findById(batch.teacherId).select("name photo").lean<UserDoc>(), id = String(batch._id);
  const inside = batch.students.some((s) => String(s) === user.id) || String(batch.teacherId) === user.id || user.role === "admin";
  return { id, code, name: batch.name, section: batch.section ?? "", teacher: teacher ? { name: teacher.name, photo: teacher.photo } : null, inside, canJoin: isLearnerRole(user.role) };
}
