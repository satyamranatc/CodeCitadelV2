"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, zId } from "@/lib/action";
import { Interview, Resume } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { careerUser, ownId } from "../career/access";
import { finishInterview } from "../career/interviews";

export async function deleteResume(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => { await Resume.deleteOne({ _id: ownId(user, id) }); revalidatePath("/career"); return { message: "Resume deleted" }; });
}
/** For an interview that was closed early: a report on the answers there are. It stays incomplete. */
export async function reportOnLeft(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }) => { const user = await careerUser(); await rateLimit("interviewend", user.id, 20, 3600); await finishInterview(user, id); revalidatePath(`/career/interview/${id}`); return { message: "Your report is ready" }; });
}
export async function deleteInterview(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => { await Interview.deleteOne({ _id: ownId(user, id) }); revalidatePath("/career"); return { message: "Interview deleted" }; });
}
