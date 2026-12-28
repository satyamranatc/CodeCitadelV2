import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { UserError } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { devAuthEnabled } from "@/lib/dev-auth";
import { fmtDate } from "@/lib/format";
import { StaffInvite } from "@/lib/models";
import { SITE_URL } from "@/lib/site";
import type { InviteView } from "@/lib/staff-invite";
import type { StaffInviteDoc } from "@/lib/types";

/** The second half of every link. It is worked out from a secret only this server has and never stored, so a copy of the database opens no invite, and nobody can make one up. */
function stamp(id: string) {
  const key = process.env.AUTH0_SECRET || (devAuthEnabled ? "only on a developer's own computer" : "");
  if (!key) throw new UserError("Invites need AUTH0_SECRET on this server. The README says how to set it.");
  return createHmac("sha256", key).update(`staff-invite:${id}`).digest("base64url").slice(0, 22);
}
export const invitePath = (id: string) => `/invite/${id}${stamp(id)}`;
const open = () => ({ usedBy: null, endsAt: { $gt: new Date() } });
export const viewOf = (i: StaffInviteDoc): InviteView => ({ id: String(i._id), role: i.role, email: i.email, name: i.name, url: `${SITE_URL}${invitePath(String(i._id))}`, until: fmtDate(i.endsAt) });

/** The invite behind a link, also one that is used or over. Null when the link isn't one of ours, which is known before the database is asked. */
export async function readInvite(code: string) {
  const [, id, given] = /^([a-f\d]{24})([\w-]{22})$/.exec(code) ?? [];
  if (!id || !given || !timingSafeEqual(Buffer.from(stamp(id)), Buffer.from(given))) return null;
  await connectDb();
  return StaffInvite.findById(id).lean<StaffInviteDoc>();
}
export const isOpen = (i: StaffInviteDoc) => !i.usedBy && +new Date(i.endsAt) > Date.now();
/** Takes it for one person. Of two who press at the same moment, one gets it. */
export const claim = async (id: unknown, user: string) => (await StaffInvite.updateOne({ _id: id, ...open() } as object, { $set: { usedBy: user, usedAt: new Date() } })).modifiedCount === 1;
export const openInvites = async () => (await StaffInvite.find(open() as object).sort({ _id: -1 }).limit(100).lean<StaffInviteDoc[]>()).map(viewOf);
/** For somebody new who signs in without the link: is one waiting for their address? */
export async function waitingInvite(email: string) {
  await connectDb();
  const i = email && (await StaffInvite.findOne({ email: email.trim().toLowerCase(), ...open() } as object).sort({ _id: -1 }).lean<StaffInviteDoc>());
  return i ? invitePath(String(i._id)) : null;
}
