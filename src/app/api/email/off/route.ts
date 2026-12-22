import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { mayTurnOff } from "@/lib/email";
import { Member } from "@/lib/models";
import { SITE_URL } from "@/lib/site";

/** The Unsubscribe button of a mail app. The stamp in the address belongs to one person, and can only turn their emails off. */
export async function POST(req: Request) {
  const q = new URL(req.url).searchParams, user = q.get("u") ?? "";
  if (!isValidObjectId(user) || !mayTurnOff(user, q.get("t") ?? "")) return Response.json({ message: "Not allowed." }, { status: 401 });
  await connectDb();
  await Member.updateOne({ _id: user }, { $set: { emailMuted: true } }, { upsert: true });
  return Response.json({ ok: true });
}
/** Mail apps open links by themselves to check them, so a plain visit changes nothing. */
export const GET = () => Response.redirect(`${SITE_URL}/settings`, 303);
