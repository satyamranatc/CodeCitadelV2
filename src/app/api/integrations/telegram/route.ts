import { connectDb } from "@/lib/db";
import { fromTelegram } from "@/lib/telegram";
import { heardFromTelegram } from "@/server/telegram";

interface Update { message?: { text?: unknown; chat?: { id?: unknown; type?: unknown } } }
/** What people write to the bot, brought here by Telegram. `npm run telegram:setup` tells Telegram this address. */
export async function POST(req: Request) {
  if (!fromTelegram(req.headers.get("x-telegram-bot-api-secret-token"))) return Response.json({ message: "Not allowed." }, { status: 401 });
  const m = ((await req.json().catch(() => null)) as Update | null)?.message;
  // Not in groups: what is for one person would be read by all of them.
  if (typeof m?.text !== "string" || typeof m.chat?.id !== "number" || m.chat.type !== "private") return Response.json({ ok: true });
  try { await connectDb(); await heardFromTelegram(String(m.chat.id), m.text.slice(0, 200)); return Response.json({ ok: true }); }
  // An error answer makes Telegram send it again.
  catch (e) { console.error("[telegram webhook]", e instanceof Error ? e.message : e); return Response.json({ message: "Try again." }, { status: 500 }); }
}
