import { makeCode } from "@/lib/app-token";
import { connectDb } from "@/lib/db";
import { whoIsThis } from "@/lib/session";

/** The only place a code may go. A changeable address here would let a link send someone's sign-in elsewhere. */
const APP = "codecitadel://auth";

export async function POST(req: Request) {
  // Only our own page may press this button.
  const origin = req.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== req.headers.get("host")) return new Response("Open this from the app.", { status: 403 });
  const form = await req.formData(), challenge = String(form.get("challenge")), state = String(form.get("state"));
  if (!/^[\w-]{43}$/.test(challenge) || !/^[\w-]{16,64}$/.test(state)) return new Response("Open this from the app.", { status: 400 });
  const who = await whoIsThis();
  if (who.state !== "ok") return new Response("Sign in first.", { status: 401 });
  await connectDb();
  const code = await makeCode(who.user.id, who.verified, challenge);
  return new Response(null, { status: 303, headers: { Location: `${APP}?code=${code}&state=${state}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
