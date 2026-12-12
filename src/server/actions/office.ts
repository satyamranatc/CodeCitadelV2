"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText, type Result } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { CallbackRequest, Certificate, User } from "@/lib/models";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function saveCertificate(input: unknown) {
  const schema = z.object({
    id: zId.optional(), certificateId: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{0,40}$/, "Use letters, numbers and hyphens only."), studentName: zText(120, "Student name"),
    courseName: zText(160, "Course"), issueDate: z.iso.date("Enter the issue date."), duration: zOptional(80), grade: zOptional(40), remarks: zOptional(300),
  });
  return run(["teacher", "admin"], schema, input, async ({ id, certificateId, issueDate, ...d }, user) => {
    const doc = { ...d, issueDate: new Date(issueDate) };
    if (id) await Certificate.updateOne({ _id: id }, doc);
    else {
      const number = certificateId || `TPS-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
      if (await Certificate.exists({ certificateId: number })) throw new UserError("That certificate number is already in use.");
      await Certificate.create({ ...doc, certificateId: number, issuedBy: user.id });
    }
    revalidatePath("/certificates");
    return { message: id ? "Certificate saved" : "Certificate issued" };
  });
}
/** Certificates are revoked, never deleted, so a check on an old number still gives an honest answer. */
export async function setCertificateStatus(input: unknown) {
  return run(["teacher", "admin"], z.object({ id: zId, status: z.enum(["valid", "revoked"]) }), input, async ({ id, status }) => {
    await Certificate.updateOne({ _id: id }, { status });
    revalidatePath("/certificates");
    return { message: status === "valid" ? "Certificate restored" : "Certificate revoked" };
  });
}

export async function setTeacherApproval(input: unknown) {
  return run(["admin"], z.object({ id: zId, approved: z.boolean() }), input, async ({ id, approved }) => {
    await User.updateOne({ _id: id, role: "teacher" }, { isApproved: approved });
    revalidatePath("/admin/people");
    return { message: approved ? "Teacher approved" : "Teacher access paused" };
  });
}
export async function updateCallback(input: unknown) {
  return run(["admin"], z.object({ id: zId, status: z.enum(["pending", "contacted", "resolved"]), adminNotes: zOptional(1000) }), input, async ({ id, ...d }) => {
    await CallbackRequest.updateOne({ _id: id }, d);
    revalidatePath("/admin/enquiries");
    return { message: "Enquiry updated" };
  });
}

export async function requestCallback(_prev: Result | null, form: FormData): Promise<Result> {
  if (form.get("website")) return { ok: true, message: "sent" }; // hidden field that only bots fill in
  const parsed = z.object({
    name: zText(100, "Your name"), classOrSchool: zText(150, "Class or college"), message: zOptional(500),
    contactNumber: z.string().trim().regex(/^\+?[\d\s-]{10,16}$/, "Enter a 10-digit phone number."),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]!.message };
  try {
    await connectDb();
    await rateLimit("callback", await clientIp(), 5, 3600);
    await CallbackRequest.create(parsed.data);
    return { ok: true, message: "sent" };
  } catch (err) {
    return { ok: false, message: err instanceof UserError ? err.message : "That didn't send. Try again in a moment." };
  }
}
