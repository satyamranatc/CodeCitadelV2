"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, type Result } from "@/lib/action";
import { roleOf } from "@/lib/admins";
import { AETHRIA } from "@/lib/aethria";
import { connectDb } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { deed, fault } from "@/lib/log";
import { StaffInvite, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { isStaffRole, roleLabel } from "@/lib/rbac";
import { whoIsThis, type ReadyUser } from "@/lib/session";
import { LASTS_DAYS, OFFER, whyNot, type InviteView } from "@/lib/staff-invite";
import type { StaffInviteDoc, UserDoc } from "@/lib/types";
import { inExam } from "../community";
import { push } from "../push";
import { claim, invitePath, isOpen, readInvite, viewOf } from "../staff-invite";

const DAY = 86_400_000, GONE = "This invite doesn’t work any more. Ask for a new one.";

/** Makes a link that turns one person into a teacher or a member of the management, once. With an email, only the owner of that address can use it. */
export async function inviteStaff(input: unknown) {
  const schema = z.object({ role: z.enum(["teacher", "management", "management_plus"], "Choose what they will be."), email: z.string().trim().toLowerCase().pipe(z.union([z.literal(""), z.email("Enter a full email address, like name@gmail.com.").max(200)])).default(""), name: zOptional(60) });
  return run<typeof schema, InviteView>(["admin"], schema, input, async ({ role, email, name }, user) => {
    const known = email ? await User.findOne({ email }).lean<UserDoc>() : null, now = known && roleOf(known);
    if (email === AETHRIA.email) throw new UserError("That address belongs to Aethria.");
    if (now === "admin") throw new UserError("That’s The Architect’s own address.");
    if (known && isStaffRole(now) && !known.isApproved) throw new UserError(`${known.name || email} already has an account whose access isn’t open. Approve it in the list instead.`);
    if (known && now === role) throw new UserError(`${known.name || email} is already here ${OFFER[role].as}.`);
    await rateLimit("staff-invite", user.id, 40, 86_400);
    // A new invite for the same address ends the one before it. Old ones are cleared away here too, so nobody has to.
    await StaffInvite.deleteMany({ $or: [{ endsAt: { $lt: new Date(Date.now() - 30 * DAY) } }, ...(email ? [{ email, usedBy: null }] : [])] } as object);
    const made = (await StaffInvite.create({ role, email, name, by: user.id, byName: user.name, endsAt: new Date(Date.now() + LASTS_DAYS * DAY) } as object)) as unknown as StaffInviteDoc;
    await deed(user, `Invited ${email || name || "somebody"} as ${roleLabel(role)}`);
    revalidatePath("/admin/people");
    return { data: viewOf(made) };
  });
}
export async function emailStaffInvite(input: unknown) {
  return run(["admin"], z.object({ id: zId }), input, async ({ id }, user) => {
    const i = await StaffInvite.findById(id).lean<StaffInviteDoc>();
    if (!i || !isOpen(i)) throw new UserError("This invite was used or taken back. Reload the page.");
    if (!i.email) throw new UserError("This invite has no email address. Copy the link instead.");
    await rateLimit("staff-invite-email", user.id, 40, 86_400);
    const o = OFFER[i.role], sent = await sendEmail({
      to: i.email, subject: `${user.name} invited you to CodeCitadel`, preview: "Open it, sign in and accept. It takes a minute.", art: "rocket", heading: o.heading, body: o.about,
      facts: [["Sign in with", i.email], ["Works until", viewOf(i).until]], ctaLabel: "See the invite", ctaPath: invitePath(id), why: `You get this because ${user.name} at The Prime Step invited you. If you don’t know them, you can ignore it.`,
    });
    if (!sent) throw new UserError("The email didn’t go out. Copy the link and send it yourself.");
    return { message: `Invite sent to ${i.email}` };
  });
}
export async function withdrawStaffInvite(input: unknown) {
  return run(["admin"], z.object({ id: zId }), input, async ({ id }, user) => {
    const i = await StaffInvite.findOneAndDelete({ _id: id, usedBy: null } as object).lean<StaffInviteDoc>();
    revalidatePath("/admin/people");
    if (!i) throw new UserError("Somebody has used this invite already. You can change their account in the list.");
    await deed(user, `Took back the invite for ${i.email || i.name || "somebody"}`);
    return { message: "The link doesn’t work any more" };
  });
}

/** The person who was invited says yes. They may have no role yet, so this can't go through `run`: the link's secret and a confirmed email address are what lets them in. */
export async function acceptStaffInvite(input: unknown): Promise<Result> {
  const no = (message: string): Result => ({ ok: false, message });
  try {
    const code = z.object({ code: z.string().max(100) }).safeParse(input), who = await whoIsThis();
    if (!code.success) return no(GONE);
    if (who.state === "anonymous") return no("Your session has ended. Sign in again.");
    if (who.state !== "ok" || !who.verified) return no("Confirm your email address first, then open the link again.");
    const me = who.user;
    await connectDb(); await rateLimit("staff-accept", me.id, 20, 600);
    const i = await readInvite(code.data.code); if (!i || !isOpen(i)) return no(GONE);
    const why = whyNot(i, me); if (why) return no(why);
    if (me.role && (await inExam(me as ReadyUser))) return no("Finish your exam first, then accept.");
    if (!(await claim(i._id, me.id))) return no(GONE);
    // Somebody who signed up with only an address is called by its first part. The name on the invite is better, but only when it is surely theirs.
    const named = Boolean(i.email && i.name) && me.name === me.email.split("@")[0];
    try {
      // What they were allowed before belonged to the old role. `addedAsTeacher` keeps the account shut for anyone whose email isn't confirmed.
      await User.updateOne({ _id: me.id }, { $set: { role: i.role, isApproved: true, addedAsTeacher: new Date(), ...(named && { name: i.name }) }, $unset: { permissions: 1 } });
    } catch (err) { await StaffInvite.updateOne({ _id: i._id }, { $set: { usedBy: null, usedAt: null } }); throw err; }
    await deed(me, `Accepted the invite from ${i.byName} as ${roleLabel(i.role)}`);
    // A link can end up with the wrong person, so whoever sent it hears at once who used it.
    push([i.by], { title: `${named ? i.name : me.name} accepted your invite`, body: `${roleLabel(i.role)} now, signed in as ${me.email}`, href: `/admin/people?q=${encodeURIComponent(me.email)}`, channel: "reminders", tag: `invite:${String(i._id)}` });
    revalidatePath("/(app)", "layout");
    return { ok: true, message: "Welcome to CodeCitadel" };
  } catch (err) {
    if (err instanceof UserError) return no(err.message);
    await fault("action", err);
    return no("That didn’t save. Check your connection and try again.");
  }
}
