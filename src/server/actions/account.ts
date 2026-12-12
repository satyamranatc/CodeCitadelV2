"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, zOptional, zText } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { DEV_COOKIE, devAuthEnabled } from "@/lib/dev-auth";
import { User } from "@/lib/models";
import { getUser } from "@/lib/session";

/** A role can be chosen once. Teachers then wait for an admin; nobody can pick "admin". */
export async function chooseRole(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login");
  const role = z.enum(["teacher", "student"]).parse(formData.get("role"));
  await connectDb();
  await User.updateOne({ _id: user.id, role: null }, { role, isApproved: role === "student" });
  redirect("/dashboard");
}

export async function updateProfile(input: unknown) {
  return run([], z.object({ name: zText(100, "Name"), className: zOptional(50) }), input, async (d, user) => {
    await User.updateOne({ _id: user.id }, { name: d.name, class: d.className });
    revalidatePath("/", "layout");
    return { message: "Profile saved" };
  });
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
