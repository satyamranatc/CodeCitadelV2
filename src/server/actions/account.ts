"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dropAll, dropSheetKey, makeSheetKey } from "@/lib/app-token";
import { run, UserError, zOptional, zText } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { DEV_COOKIE, devAuthEnabled } from "@/lib/dev-auth";
import { User } from "@/lib/models";
import { nameProblem, properName } from "@/lib/person-name";
import { ownsSheet } from "@/lib/sheet-owner";
import { refuseBadWords } from "../moderate";
import { getUser } from "@/lib/session";

/** A role can be chosen once. Teachers then wait for an admin; nobody can pick "admin". */
export async function chooseRole(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login");
  await setRole(user.id, formData.get("role"));
  redirect("/dashboard");
}
async function setRole(id: string, value: unknown) {
  const role = z.enum(["teacher", "student"]).parse(value);
  await connectDb();
  await User.updateOne({ _id: id, role: null }, { role, isApproved: role === "student" });
}
/** The same choice, made in the phone app. */
export async function pickRole(input: unknown) {
  const user = await getUser();
  if (!user) return { ok: false, message: "Sign in again." };
  await setRole(user.id, (input as { role?: unknown } | null)?.role);
  return { ok: true };
}

export async function updateProfile(input: unknown) {
  return run([], z.object({ name: zText(100, "Name"), className: zOptional(50) }), input, async (d, user) => {
    refuseBadWords(d.name);
    const problem = user.role === "student" ? nameProblem(d.name) : null;
    if (problem) throw new UserError(problem);
    await User.updateOne({ _id: user.id }, { name: user.role === "student" ? properName(d.name) : d.name, class: d.className });
    revalidatePath("/", "layout");
    return { message: "Profile saved" };
  });
}

/** Hiding takes the photo out of the database, so no page can show it by mistake. It comes back from Google when shown again. */
export async function hidePhoto(input: unknown) {
  return run([], z.object({ hide: z.boolean() }), input, async ({ hide }, user) => {
    await User.updateOne({ _id: user.id }, { $set: { photoHidden: hide, ...(hide && { photo: "" }) } });
    revalidatePath("/", "layout");
    return { message: hide ? "Your photo is hidden" : "Your photo is back" };
  });
}

/** For a lost or shared phone: every app sign-in stops working at once. */
export async function signOutApps() {
  return run([], z.object({}), {}, async (_d, user) => { await dropAll(user.id); return { message: "Signed out of the app on every phone" }; });
}

/** Shown once and then only its hash is kept, so a lost key is replaced, not looked up. */
export async function createSheetKey() {
  return run(["admin", "teacher"], z.object({}), {}, async (_d, user) => { if (!ownsSheet(user)) throw new UserError("You can't do that."); return { message: "Key made. Copy it now.", data: await makeSheetKey(user.id) }; });
}
export async function removeSheetKey() {
  return run(["admin", "teacher"], z.object({}), {}, async (_d, user) => { await dropSheetKey(user.id); return { message: "The attendance app is disconnected" }; });
}

export async function devSignIn(formData: FormData) {
  if (!devAuthEnabled) return;
  (await cookies()).set(DEV_COOKIE, String(formData.get("id")), { httpOnly: true, sameSite: "lax", path: "/" });
  redirect("/dashboard");
}
export async function signOut() {
  if (devAuthEnabled && (await cookies()).has(DEV_COOKIE)) {
    (await cookies()).delete(DEV_COOKIE);
    redirect("/");
  }
  redirect("/auth/logout");
}
