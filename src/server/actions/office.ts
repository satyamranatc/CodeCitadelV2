"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { roleOf } from "@/lib/admins";
import { run, runWithPermission, UserError, zId, zOptional, zText, type Result } from "@/lib/action";
import { isStaffRole, PERMISSIONS, roleLabel } from "@/lib/rbac";
import { connectDb } from "@/lib/db";
import { deed } from "@/lib/log";
import { sendEmail } from "@/lib/email";
import { CallbackRequest, Certificate, DeletionRequest, User } from "@/lib/models";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import type { CallbackDoc, UserDoc } from "@/lib/types";
import { AETHRIA } from "@/lib/aethria";
import { newNumber } from "../certificates";
import { eraseStudent } from "../erase";

/** Certificates are the institute's own paper, so only the admin issues, changes or withdraws them. */
async function changeCertificate(id: string, change: object) {
  const r = await Certificate.updateOne({ _id: id }, change);
  if (!r.matchedCount) throw new UserError("That certificate isn't here any more.");
}
export async function saveCertificate(input: unknown) {
  const schema = z.object({
    id: zId.optional(), certificateId: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{0,40}$/, "Use letters, numbers and hyphens only."), studentName: zText(120, "Student name"),
    courseName: zText(160, "Course"), issueDate: z.iso.date("Enter the issue date."), duration: zOptional(80), grade: zOptional(40), remarks: zOptional(300),
  });
  return runWithPermission(["certificates:manage"], schema, input, async ({ id, certificateId, issueDate, ...d }, user) => {
    const doc = { ...d, issueDate: new Date(issueDate) };
    if (id) await changeCertificate(id, doc);
    else {
      const number = certificateId || newNumber();
      if (await Certificate.exists({ certificateId: number })) throw new UserError("That certificate number is already in use.");
      await Certificate.create({ ...doc, certificateId: number, issuedBy: user.id });
    }
    revalidatePath("/certificates");
    return { message: id ? "Certificate saved" : "Certificate issued" };
  });
}
/** Certificates are revoked, never deleted, so a check on an old number still gives an honest answer. */
export async function setCertificateStatus(input: unknown) {
  return runWithPermission(["certificates:manage"], z.object({ id: zId, status: z.enum(["valid", "revoked"]) }), input, async ({ id, status }, user) => {
    await changeCertificate(id, { status });
    await deed(user, `${status === "valid" ? "Restored" : "Revoked"} a certificate`);
    revalidatePath("/certificates");
    return { message: status === "valid" ? "Certificate restored" : "Certificate revoked" };
  });
}

/**
 * Gives an email address a teacher account. If the person already signs in with it, theirs becomes one now. If not, the account
 * waits under that address and is theirs the first time they sign in with it.
 */
export async function addTeacher(input: unknown) {
  const schema = z.object({ email: z.string().trim().toLowerCase().pipe(z.email("Enter a full email address, like name@gmail.com.").max(200)), name: zOptional(100), invite: z.boolean().default(true) });
  return run(["admin"], schema, input, async ({ email, name, invite }, user) => {
    const known = await User.findOne({ email }).lean<UserDoc>();
    if (email === AETHRIA.email) throw new UserError("That address belongs to Aethria.");
    if (known && roleOf(known) === "admin") throw new UserError("That's an admin account. An admin can already do everything a teacher can.");
    if (known?.role === "teacher" && known.isApproved) throw new UserError(`${known.name} is already a teacher.`);
    const now = { role: "teacher" as const, isApproved: true, addedAsTeacher: new Date() };
    if (known) await User.updateOne({ _id: known._id }, { $set: now });
    else await User.create({ ...now, email, name: name || email.split("@")[0]! });
    await deed(user, `Made ${email} a teacher`);
    if (invite) await rateLimit("teacher-invite", user.id, 40, 86_400);
    const sent = invite && (await sendEmail({
      to: email, subject: `${user.name} added you as a teacher on CodeCitadel`, preview: "Sign in and set up your first class.", art: "rocket", heading: "Your teacher account is ready",
      body: "You can now create classes, give homework and hold exams.", facts: [["Sign in with", email]],
      ctaLabel: "Sign in", ctaPath: "/login", why: `You get this because ${user.name} at The Prime Step added you.`,
    }));
    revalidatePath("/admin/people");
    const who = known ? `${known.name} is a teacher now` : "Teacher added. The account opens when they sign in with this email";
    return { message: `${who}.${sent ? " Invite sent." : invite ? " The invite email didn't go out, so tell them yourself." : ""}` };
  });
}
/** Turns a teacher, or someone who asked to be one, into a student. An added email nobody has signed in with is simply forgotten. */
export async function removeTeacher(input: unknown) {
  return run(["admin"], z.object({ id: zId }), input, async ({ id }, user) => {
    const u = await User.findOne({ _id: id, role: "teacher" }).lean<UserDoc>();
    if (!u) throw new UserError("This person isn't a teacher any more. Reload the page.");
    if (roleOf(u) === "admin") throw new UserError("That's an admin account.");
    // Asked again in the delete itself, in case they sign in at this very moment.
    const forgotten = u.addedAsTeacher && !u.auth0Id && !u.externalId && (await User.deleteOne({ _id: id, role: "teacher", auth0Id: null, externalId: null })).deletedCount;
    if (!forgotten) await User.updateOne({ _id: id, role: "teacher" }, { $set: { role: "student", isApproved: true }, $unset: { addedAsTeacher: 1, permissions: 1 } });
    await deed(user, `Took the teacher account from ${u.name}`);
    revalidatePath("/admin/people");
    return { message: forgotten ? "Invite removed" : `${u.name} is a student now` };
  });
}
export async function setTeacherApproval(input: unknown) {
  return runWithPermission(["users:manage", "users:manage:limited"], z.object({ id: zId, approved: z.boolean() }), input, async ({ id, approved }, actor) => {
    if (id === actor.id) throw new UserError("You can't change your own access.");
    const target = await User.findById(id).select("role email name").lean<UserDoc>();
    if (!target || target.role !== "teacher" || roleOf(target) === "admin") throw new UserError("Only Educator accounts can be approved or paused here.");
    await User.updateOne({ _id: id, role: "teacher" }, { isApproved: approved });
    await deed(actor, `${approved ? "Let in" : "Paused"} the teacher ${target.name}`);
    revalidatePath("/admin/people");
    return { message: approved ? "Educator approved" : "Educator access paused" };
  });
}
/** Changes a user's role (Architect only). Admin accounts cannot be altered here. */
export async function setUserRole(input: unknown) {
  return runWithPermission(["users:manage"], z.object({ id: zId, role: z.enum(["fellowship", "student", "tester", "teacher", "management", "management_plus"]) }), input, async ({ id, role }, actor) => {
    if (id === actor.id) throw new UserError("You can't change your own role.");
    const u = await User.findById(id).lean<UserDoc>();
    if (!u) throw new UserError("That account isn't here any more.");
    if (roleOf(u) === "admin") throw new UserError("The Architect's role cannot be changed here.");
    await User.updateOne({ _id: id }, {
      // Like Add a teacher and the invite link: a staff account stays shut until its owner has confirmed that the email is theirs.
      $set: { role, isApproved: true, ...(isStaffRole(role) && role !== u.role && { addedAsTeacher: new Date() }) },
      // Extra permissions were given for the old role. They never follow somebody into the next one.
      $unset: { permissions: 1, ...(!isStaffRole(role) && { addedAsTeacher: 1 }) },
    });
    await deed(actor, `Changed ${u.name} from ${u.role ? roleLabel(u.role, "full") : "no role"} to ${roleLabel(role, "full")}`);
    revalidatePath("/admin/people");
    return { message: `${u.name} is now ${roleLabel(role, "full")}` };
  });
}
/** Sets granular per-user permission overrides (Architect only). */
export async function updateUserPermissions(input: unknown) {
  const zPerm = z.enum(PERMISSIONS);
  return runWithPermission(
    ["permissions:manage"],
    z.object({ id: zId, grant: z.array(zPerm).default([]), revoke: z.array(zPerm).default([]) }),
    input,
    async ({ id, grant, revoke }, actor) => {
      const u = await User.findById(id).lean<UserDoc>();
      if (!u) throw new UserError("That account isn't here any more.");
      if (roleOf(u) === "admin") throw new UserError("The Architect always has all permissions.");
      const cleanGrant = [...new Set(grant.filter((p) => !revoke.includes(p)))];
      const cleanRevoke = [...new Set(revoke)];
      await User.updateOne(
        { _id: id },
        cleanGrant.length || cleanRevoke.length ? { $set: { permissions: { grant: cleanGrant, revoke: cleanRevoke } } } : { $unset: { permissions: 1 } },
      );
      await deed(actor, `Changed what ${u.name} is allowed to do`);
      revalidatePath("/admin/people");
      return { message: `Permissions updated for ${u.name}` };
    },
  );
}
/** Finishes what a person asked for in Settings or in the app. Only someone who asked can be deleted, so no account goes by a wrong click. */
export async function finishDeletion(input: unknown) {
  return run(["admin"], z.object({ id: zId }), input, async ({ id }, user) => {
    const [asked, u] = await Promise.all([DeletionRequest.exists({ _id: id }), User.findById(id).lean<UserDoc>()]);
    if (!asked) throw new UserError("They changed their mind, or this is already done. Reload the page.");
    if (u && roleOf(u) !== "student" && u.role !== null) throw new UserError("Make this teacher a student first, then delete the account.");
    await eraseStudent(id, user.id);
    await deed(user, "Deleted an account whose owner asked for it"); // Without a name: they asked to be forgotten.
    revalidatePath("/(app)", "layout");
    return { message: "Account deleted" };
  });
}
/** The office may write enquiries down, change them and take them away: it answers the phone. */
const OFFICE = ["users:manage", "users:manage:limited"] as const;
const zPhone = z.string().trim().regex(/^\+?[\d\s-]{10,16}$/, "Enter a 10-digit phone number.");
const person = { name: zText(100, "The name"), classOrSchool: zText(150, "This"), contactNumber: zPhone, message: zOptional(500) };
const company = { email: z.union([z.literal(""), z.email("Enter a correct email address.").max(200)]).default(""), roles: zOptional(200), openings: z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number("Openings is a number.").int().min(1).max(5000).nullable()) };
const statuses = z.enum(["pending", "contacted", "resolved"]);
const gone = () => { throw new UserError("That enquiry isn't here any more. Reload the page."); };
export async function saveEnquiry(input: unknown) {
  return runWithPermission([...OFFICE], z.object({ id: z.union([zId, z.literal("")]).default(""), kind: z.enum(["student", "company"]), ...person, ...company, status: statuses, adminNotes: zOptional(1000) }), input, async ({ id, ...d }, user) => {
    if (d.kind === "student") Object.assign(d, { roles: "", openings: null });
    if (id) { if (!(await CallbackRequest.updateOne({ _id: id }, { $set: d })).matchedCount) gone(); }
    else { await rateLimit("enquiry", user.id, 100, 3600); await CallbackRequest.create({ ...d, addedBy: user.name }); }
    revalidatePath("/admin/enquiries");
    return { message: id ? "Enquiry saved" : "Enquiry added" };
  });
}
export async function markEnquiry(input: unknown) {
  return runWithPermission([...OFFICE], z.object({ id: zId, status: statuses }), input, async ({ id, status }) => {
    if (!(await CallbackRequest.updateOne({ _id: id }, { $set: { status } })).matchedCount) gone();
    revalidatePath("/admin/enquiries");
  });
}
export async function deleteEnquiry(input: unknown) {
  return runWithPermission([...OFFICE], z.object({ id: zId }), input, async ({ id }, user) => {
    const row = await CallbackRequest.findOneAndDelete({ _id: id }).lean<CallbackDoc>();
    if (row) await deed(user, `deleted the enquiry from ${row.kind === "company" ? row.classOrSchool : row.name}`);
    revalidatePath("/admin/enquiries");
    return { message: "Enquiry deleted" };
  });
}

export async function requestCallback(_prev: Result | null, form: FormData): Promise<Result> {
  if (form.get("website")) return { ok: true, message: "sent" }; // hidden field that only bots fill in
  const hiring = form.get("kind") === "company", fields = Object.fromEntries(form);
  const parsed = hiring ? z.object({ ...person, ...company, name: zText(100, "Your name"), classOrSchool: zText(150, "The company"), roles: zText(200, "Who you are looking for") }).safeParse(fields) : z.object({ ...person, name: zText(100, "Your name"), classOrSchool: zText(150, "Class or college") }).safeParse(fields);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]!.message };
  try {
    await connectDb();
    await rateLimit("callback", await clientIp(), 5, 3600);
    await CallbackRequest.create({ ...parsed.data, kind: hiring ? "company" : "student" });
    return { ok: true, message: "sent" };
  } catch (err) {
    return { ok: false, message: err instanceof UserError ? err.message : "That didn't send. Try again in a moment." };
  }
}
