"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, zId } from "@/lib/action";
import { Interview, Resume } from "@/lib/models";
import { ownId } from "../career/access";

export async function deleteResume(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => { await Resume.deleteOne({ _id: ownId(user, id) }); revalidatePath("/career"); return { message: "Resume deleted" }; });
}
export async function deleteInterview(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => { await Interview.deleteOne({ _id: ownId(user, id) }); revalidatePath("/career"); return { message: "Interview deleted" }; });
}
