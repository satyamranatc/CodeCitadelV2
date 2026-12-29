"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run } from "@/lib/action";
import { deed } from "@/lib/log";
import { giveBack, unlock } from "@/lib/youtube";
import { dropLink, linkNow } from "../youtube";

/** Gives the key back to Google and forgets it here. Videos that are on YouTube stay there. */
export async function disconnectYouTube() {
  return run(["admin"], z.undefined(), undefined, async (_, user) => {
    const link = await linkNow(); if (!link) return { message: "Disconnected" };
    // A key that can't be opened any more is only forgotten.
    let told = false; try { told = await giveBack(unlock(link.key)); } catch { /* It stays false. */ }
    await dropLink(); await deed(user, `Disconnected the YouTube channel ${link.title}`);
    revalidatePath("/admin/youtube");
    return { message: told ? "Disconnected" : "Forgotten here. Google couldn’t be told, so also remove CodeCitadel at myaccount.google.com/connections." };
  });
}
