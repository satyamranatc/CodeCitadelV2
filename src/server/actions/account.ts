"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { dropAll, dropSheetKey, makeSheetKey } from "@/lib/app-token";
import { callOf, CALLS } from "@/lib/aethria-says";
import { run, UserError, zOptional, zText, zUrl } from "@/lib/action";
import { cloudPhotos, dropPhoto, photoUrl, putPhoto } from "@/lib/cloud-photos";
import { connectDb } from "@/lib/db";
import { DEV_COOKIE, devAuthEnabled } from "@/lib/dev-auth";
import { DeletionRequest, Member, PostImage, User } from "@/lib/models";
import { adminEmails } from "@/lib/admins";
import { sendEmail } from "@/lib/email";
import { deed } from "@/lib/log";
import { nameProblem, properName } from "@/lib/person-name";
import { rateLimit } from "@/lib/rate-limit";
import { ownsSheet } from "@/lib/sheet-owner";
import type { MemberDoc, UserDoc } from "@/lib/types";
import { DELETE_WITHIN } from "../erase";
import { mayWrite } from "../community";
import { checkFace, checkPost, refuseBadWords } from "../moderate";
import { getUser } from "@/lib/session";
import { safeReturnTo } from "@/lib/nav";

/** Everyone who signs up is a student. Teacher accounts come only from the admin, in People. */
export async function startAsStudent(formData: FormData) {
  const user = await getUser();
  const raw = formData.get("returnTo");
  const returnTo = safeReturnTo(typeof raw === "string" ? raw : null);
  if (!user) redirect("/login");
  await setRole(user.id, "student");
  redirect(returnTo);
}
async function setRole(id: string, value: unknown) {
  if (value !== "student") return false;
  await connectDb();
  await User.updateOne({ _id: id, role: null }, { role: "student", isApproved: true });
  return true;
}
/** The same choice, made in the phone app. */
export async function pickRole(input: unknown) {
  const user = await getUser();
  if (!user) return { ok: false, message: "Sign in again." };
  // Older copies of the app still offer "Teacher".
  return (await setRole(user.id, (input as { role?: unknown } | null)?.role)) ? { ok: true } : { ok: false, message: "Teacher accounts are added by the institute. Ask the office to add your email, then open the app again." };
}

export async function updateProfile(input: unknown) {
  return run([], z.object({
    name: zText(100, "Name"), className: zOptional(50),
    bio: zOptional(160).optional(),
    link: z.union([z.literal(""), zUrl.max(200, "That link is too long.")]).optional(),
  }), input, async (d, user) => {
    refuseBadWords(d.name, d.bio ?? "");
    const problem = user.role === "student" ? nameProblem(d.name) : null;
    if (problem) throw new UserError(problem);
    await rateLimit("profile", user.id, 20, 3600);
    const shows = d.bio !== undefined || d.link !== undefined, was = shows ? await Member.findById(user.id).select("bio link").lean<MemberDoc>() : null;
    // The community reads these words, so new ones pass the same checks as there. What was there already, and taking words away, needs none.
    const fresh = [d.bio !== was?.bio && d.bio, d.link !== was?.link && d.link].filter((t): t is string => Boolean(t));
    if (fresh.length) { await mayWrite(user); await rateLimit("bio", user.id, 10, 3600); await checkPost(user, { texts: fresh, kind: "bio" }); }
    await User.updateOne({ _id: user.id }, { name: user.role === "student" ? properName(d.name) : d.name, class: d.className });
    if (shows) {
      await Member.updateOne({ _id: user.id }, { $set: { ...(d.bio !== undefined && { bio: d.bio }), ...(d.link !== undefined && { link: d.link }) } }, { upsert: true });
    }
    revalidatePath("/(app)", "layout");
    return { message: "Profile saved" };
  });
}

const MAX_DP = 200_000;
/** Uploads a custom profile photo (DP). Stored on Cloudinary when configured, or in PostImage as a fallback. */
export async function uploadPhoto(input: unknown) {
  return run([], z.object({ data: z.string().max(280_000, "That photo is too large.") }), input, async ({ data }, user) => {
    await rateLimit("avatar", user.id, 15, 86_400);
    const buf = Buffer.from(data, "base64");
    if (buf.length > MAX_DP || buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
      throw new UserError("That photo couldn't be read. Try a JPEG or PNG.");
    }
    await checkFace(user, buf);
    const old = (await User.findById(user.id).select("photo photoCustom").lean<UserDoc>()) ?? null, oldId = old?.photoCustom ? /([a-f\d]{24})(?:\D*)$/.exec(old.photo ?? "")?.[1] : null;
    const made = new PostImage({ owner: user.id }), id = String(made._id);
    const cloud = cloudPhotos() && (await putPhoto(id, buf).then(() => true, (err: Error) => { console.warn("[dp]", err.message); return false; }));
    await PostImage.create({ _id: made._id, owner: user.id, cloud, ...(!cloud && { data: buf }) } as object);
    const url = cloud ? (photoUrl(id)?.replace("{w}", "400") ?? `/api/community/image/${id}`) : `/api/community/image/${id}`;
    await User.updateOne({ _id: user.id }, { $set: { photo: url, photoCustom: true, photoHidden: false } });
    // The one it replaces is nobody's any more, so it doesn't stay behind. Only a photo of their own is ever removed.
    if (oldId) { const gone = await PostImage.findOneAndDelete({ _id: oldId, owner: user.id }).lean<{ cloud?: boolean }>(); if (gone?.cloud) await dropPhoto(oldId).catch((err: Error) => console.warn("[dp]", err.message)); }
    revalidatePath("/(app)", "layout");
    return { message: "Profile photo updated", data: { url } };
  });
}

/** Hiding takes the photo out of the database, so no page can show it by mistake. Showing clears custom override if hidden. */
export async function hidePhoto(input: unknown) {
  return run([], z.object({ hide: z.boolean() }), input, async ({ hide }, user) => {
    await rateLimit("profile", user.id, 20, 3600);
    await User.updateOne({ _id: user.id }, { $set: { photoHidden: hide, ...(hide && { photo: "", photoCustom: false }) } });
    revalidatePath("/(app)", "layout");
    return { message: hide ? "Your photo is hidden" : "Your photo is back" };
  });
}

/** Only the person themself can say it, so nobody is ever called Sir or Ma'am by a guess. */
export async function chooseCall(input: unknown) {
  return run(["teacher", "management", "management_plus", "admin"], z.object({ call: z.enum(CALLS) }), input, async ({ call }, user) => {
    await rateLimit("profile", user.id, 20, 3600);
    await Member.updateOne({ _id: user.id }, { $set: { call } }, { upsert: true });
    revalidatePath("/settings");
    return { data: { you: callOf(user.name, call) } };
  });
}
export async function toggleEmailNotifications(input: unknown) {
  return run([], z.object({ muted: z.boolean() }), input, async ({ muted }, user) => {
    await rateLimit("profile", user.id, 20, 3600);
    await Member.updateOne({ _id: user.id }, { $set: { emailMuted: muted } }, { upsert: true });
    revalidatePath("/settings");
    return { message: muted ? "Emails turned off" : "Emails turned on" };
  });
}

/** Asks the office to delete this account. Nothing is lost yet, so a mistake, or someone else holding the phone, can be undone. */
export async function askDeletion() {
  return run([], z.object({}), {}, async (_d, user) => {
    if (user.role === "admin") throw new UserError("An admin account can't be deleted from here.");
    await rateLimit("ask-deletion", user.id, 5, 86_400);
    const first = (await DeletionRequest.updateOne({ _id: user.id }, { $setOnInsert: { at: new Date() } }, { upsert: true })).upsertedCount > 0;
    if (first) after(async () => { for (const to of adminEmails()) await sendEmail({ to, subject: `${user.name} asked to delete their account`, preview: `Please finish it within ${DELETE_WITHIN} days.`, art: "bubble", heading: "An account is waiting to be deleted", body: `${user.name} asked for their account to be deleted. Please finish it within ${DELETE_WITHIN} days.`, why: "You get this because you are an admin.", ctaLabel: "Open People", ctaPath: "/admin/people" }); });
    revalidatePath("/settings"); revalidatePath("/admin/people");
    return { message: `We'll delete your account within ${DELETE_WITHIN} days` };
  });
}
export async function keepAccount() {
  return run([], z.object({}), {}, async (_d, user) => {
    await DeletionRequest.deleteOne({ _id: user.id });
    revalidatePath("/settings"); revalidatePath("/admin/people");
    return { message: "Your account stays" };
  });
}

/** For a lost or shared phone: every app sign-in stops working at once. */
export async function signOutApps() {
  return run([], z.object({}), {}, async (_d, user) => { await dropAll(user.id); return { message: "Signed out of the app on every phone" }; });
}

/** Shown once and then only its hash is kept, so a lost key is replaced, not looked up. */
export async function createSheetKey() {
  return run(["admin"], z.object({}), {}, async (_d, user) => { if (!ownsSheet(user)) throw new UserError("You can't do that."); const data = await makeSheetKey(user.id); await deed(user, "Made a new key for the attendance app"); return { message: "Key made. Copy it now.", data }; });
}
export async function removeSheetKey() {
  return run(["admin"], z.object({}), {}, async (_d, user) => { await dropSheetKey(user.id); await deed(user, "Removed the key of the attendance app"); return { message: "The attendance app is disconnected" }; });
}

export async function devSignIn(formData: FormData) {
  if (!devAuthEnabled) return;
  (await cookies()).set(DEV_COOKIE, String(formData.get("id")), { httpOnly: true, sameSite: "lax", path: "/" });
  const raw = formData.get("returnTo");
  redirect(safeReturnTo(typeof raw === "string" ? raw : null));
}
