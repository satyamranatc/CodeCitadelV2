import { z } from "zod";
import { api, UserError } from "@/lib/action";
import { dropToken, trade } from "@/lib/app-token";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ code: z.string().min(20).max(100), verifier: z.string().min(43).max(128) });
/** Swaps the one-time code for the token the phone keeps in its secure storage. */
export async function POST(req: Request) {
  return api(async () => {
    const { code, verifier } = schema.parse(await req.json());
    await rateLimit("apptoken", await clientIp(), 60, 600);
    const token = await trade(code, verifier);
    if (!token) throw new UserError("That sign-in has expired. Try again.");
    return { token };
  });
}
/** Signing out on the phone. */
export async function DELETE(req: Request) {
  return api(async () => {
    const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
    if (token) await dropToken(token);
    return { ok: true };
  });
}
