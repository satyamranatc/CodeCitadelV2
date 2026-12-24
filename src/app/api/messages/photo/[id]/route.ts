import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { AuthError, requirePollingUser } from "@/lib/session";
import { openChatPhoto } from "@/server/chat-photos";
import { messagesShut } from "@/server/messages";

/** A photo from a private chat, for the two people in it. Closed whenever messages are, so an exam can't be helped along with one. */
export async function GET(_req: Request, { params }: RouteContext<"/api/messages/photo/[id]">) {
  try {
    const user = await requirePollingUser(), { id } = await params;
    await connectDb();
    const data = isValidObjectId(id) && !(await messagesShut(user)) ? await openChatPhoto(user, id) : null;
    if (!data) return new Response(null, { status: 404 });
    return new Response(data, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400", "Content-Security-Policy": "default-src 'none'", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff" } });
  } catch (err) {
    if (err instanceof AuthError) return new Response(null, { status: 401 });
    console.error("[chat photo]", err);
    return new Response(null, { status: 500 });
  }
}
