"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { run, UserError, zId, zText } from "@/lib/action";
import { plural } from "@/lib/format";
import { deed } from "@/lib/log";
import { TelegramLink, TelegramSend } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { SHARE_NUMBER, telegramReady, TEXT_MOST } from "@/lib/telegram";
import { ASK_NUMBER, audience, deliver, reserve, withoutNumber } from "../telegram";

/** One message from the office to everyone who connected Telegram, or to one class. */
export async function sendTelegram(input: unknown) {
  return run(["admin"], z.object({ batch: zId.nullable(), text: zText(TEXT_MOST, "The message") }), input, async ({ batch, text }, user) => {
    if (!telegramReady()) throw new UserError("Telegram isn't set up yet.");
    await rateLimit("telegram", user.id, 5, 60);
    const { name, links } = await audience(batch), n = links.length;
    if (!n) throw new UserError("Nobody there has connected Telegram yet.");
    const from = await reserve(n), send = await TelegramSend.create({ by: user.id, name: user.name, to: name, text, people: n, at: new Date() });
    await deed(user, `Sent a Telegram message to ${name} (${plural(n, "person", "people")})`);
    after(() => deliver(send._id, text, links, from).catch((e) => console.warn("[telegram]", e instanceof Error ? e.message : e)));
    revalidatePath("/admin/telegram");
    return { message: `Sending to ${plural(n, "person", "people")}` };
  });
}
/** Those who connected before the bot asked for a number get that question now, once for each press. */
export async function askForNumbers() {
  return run(["admin"], z.undefined(), undefined, async (_, user) => {
    if (!telegramReady()) throw new UserError("Telegram isn't set up yet.");
    await rateLimit("telegram", user.id, 5, 60);
    const links = await withoutNumber(), n = links.length; if (!n) throw new UserError("Everyone who is connected has shared their number.");
    const from = await reserve(n), send = await TelegramSend.create({ by: user.id, name: user.name, to: "Students without a number for calls", text: ASK_NUMBER, people: n, at: new Date() });
    await deed(user, `Asked ${plural(n, "student")} on Telegram for their number`);
    after(() => deliver(send._id, ASK_NUMBER, links, from, SHARE_NUMBER).catch((e) => console.warn("[telegram]", e instanceof Error ? e.message : e)));
    revalidatePath("/admin/telegram");
    return { message: `Asking ${plural(n, "student")}` };
  });
}
export async function disconnectTelegram() {
  return run([], z.undefined(), undefined, async (_, user) => {
    await TelegramLink.deleteOne({ _id: user.id }); revalidatePath("/settings");
    return { message: "Telegram disconnected" };
  });
}
