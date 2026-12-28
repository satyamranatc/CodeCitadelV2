"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zText } from "@/lib/action";
import { CALLED, callsReady, tidyNumber } from "@/lib/fast2sms";
import { CallNumber } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { keepNumber } from "../calls";

/** Nobody is called before they gave their own number, here or to the Telegram bot with Share my number. Forgetting it ends the calls. */
export async function saveCallNumber(input: unknown) {
  return run([...CALLED], z.object({ number: zText(20, "Your number") }), input, async ({ number }, user) => {
    if (!callsReady()) throw new UserError("Calls aren't set up yet.");
    await rateLimit("call-number", user.id, 10, 3600);
    const tidy = tidyNumber(number); if (!tidy) throw new UserError("Write a 10-digit Indian mobile number.");
    await keepNumber(user.id, tidy); revalidatePath("/settings");
    return { message: "Calls are on" };
  });
}
export async function forgetCallNumber() {
  return run([], z.undefined(), undefined, async (_, user) => {
    await CallNumber.deleteOne({ _id: user.id }); revalidatePath("/settings");
    return { message: "Calls are off, and your number is deleted" };
  });
}
