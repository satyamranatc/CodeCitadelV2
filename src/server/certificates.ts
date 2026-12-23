import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { UserError } from "@/lib/action";
import { canWrite, toPdf } from "@/lib/certificate/draw";
import { Certificate } from "@/lib/models";
import { nextStop } from "@/lib/path/rules";
import type { Path } from "@/lib/path/types";
import type { ReadyUser } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import type { CertificateDoc } from "@/lib/types";
import { isStaffRole } from "@/lib/rbac";
import { journeyOf } from "./path";

/** `CC` for a course finished here on CodeCitadel, `TPS` for what the institute's office issues itself. */
export const newNumber = (from: "CC" | "TPS" = "TPS") => `${from}-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
/**
 * One person has one certificate for one course. Its id is made from both, so it can only ever be found by the person who is signed in,
 * and two downloads at the same moment can't issue two.
 */
export const certificateKey = (user: string, path: string) => createHash("sha256").update(`course:${path}:${user}`).digest("hex").slice(0, 24);
const url = (number: string) => `${SITE_URL}/verify?id=${encodeURIComponent(number)}`;

/** The day the course was finished, or null while a test is still to be passed. Once finished it stays so, even if a level is added later. */
export function finishedOn(p: Path, j: { done: Record<string, number>; finishedAt: Date | null; at: Date | null }): Date | null {
  return j.finishedAt ?? (nextStop(p, j.done) ? null : j.at);
}

/** What the end of a course shows. The number and the name on it are only sent to the one who has it. */
export async function certificateState(user: ReadyUser, p: Path) {
  const mine = !isStaffRole(user.role), done = mine ? finishedOn(p, await journeyOf(user.id, p.id)) : null;
  const c = done && (await Certificate.findById(certificateKey(user.id, p.id)).lean<CertificateDoc>());
  return { mine, earned: Boolean(done), revoked: c?.status === "revoked", name: done ? (c?.studentName ?? user.name) : null, writable: canWrite(c?.studentName ?? user.name), number: c?.certificateId ?? null, check: c ? url(c.certificateId) : null };
}
export type CertificateState = Awaited<ReturnType<typeof certificateState>>;

/** The real one. It is put in the institute's register the first time it is downloaded, and is the same paper every time after that. */
export async function certificatePdf(user: ReadyUser, p: Path): Promise<{ pdf: Buffer; file: string }> {
  const done = finishedOn(p, await journeyOf(user.id, p.id));
  if (!done) throw new UserError("Pass the test of every level first. Then your certificate is ready.");
  const _id = certificateKey(user.id, p.id); let c = await Certificate.findById(_id).lean<CertificateDoc>();
  if (!c) {
    if (!canWrite(user.name)) throw new UserError("Write your name in English letters in Settings first. It goes on the certificate.");
    await Certificate.updateOne({ _id }, { $setOnInsert: { certificateId: newNumber("CC"), instituteName: "CodeCitadel", studentName: user.name, courseName: p.name, issueDate: done } }, { upsert: true, setDefaultsOnInsert: true }).catch((e: { code?: number }) => { if (e.code !== 11000) throw e; });
    c = await Certificate.findById(_id).lean<CertificateDoc>();
  }
  if (!c) throw new Error("The certificate wasn't saved.");
  if (c.status !== "valid") throw new UserError("This certificate was withdrawn. Ask the institute's office about it.");
  // The office may have put a name right in the register, so what is printed is always what the register says.
  if (!canWrite(c.studentName) || !canWrite(c.courseName)) throw new UserError("The name on this certificate has letters that can't be printed. Ask the institute's office to put it right.");
  const QR = (await import("qrcode")).default, link = url(c.certificateId), m = QR.create(link, { errorCorrectionLevel: "M" }).modules;
  const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(c.issueDate));
  return { pdf: toPdf({ name: c.studentName, course: c.courseName, date, number: c.certificateId, url: link, qr: { size: m.size, on: m.data } }), file: `${c.courseName} certificate, ${c.studentName}`.replace(/[^A-Za-z0-9 ,-]/g, "") };
}
