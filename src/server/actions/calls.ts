"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zText } from "@/lib/action";
import { callsReady, tidyNumber } from "@/lib/fast2sms";
import { CallNumber } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";

/** Nobody is called before they write their own number here, and forgetting it ends the calls. */
export async function saveCallNumber(input: unknown) {
  return run(["student", "tester", "fellowship"], z.object({ number: zText(20, "Your number") }), input, async ({ number }, user) => {
    if (!callsReady()) throw new UserError("Calls aren't set up yet.");
    await rateLimit("call-number", user.id, 10, 3600);
    const tidy = tidyNumber(number); if (!tidy) throw new UserError("Write a 10-digit Indian mobile number.");
    await CallNumber.updateOne({ _id: user.id }, { $set: { number: tidy, at: new Date() } }, { upsert: true }); revalidatePath("/settings");
    return { message: "Calls are on" };
  });
}
export async function forgetCallNumber() {
  return run([], z.undefined(), undefined, async (_, user) => {
    await CallNumber.deleteOne({ _id: user.id }); revalidatePath("/settings");
    return { message: "Calls are off, and your number is deleted" };
  });
}
