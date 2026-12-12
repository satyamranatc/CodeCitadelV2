import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { PostImage } from "@/lib/models";
import { AuthError, requirePollingUser } from "@/lib/session";
import type { PostImageDoc } from "@/lib/types";

/** Photos are for signed-in members only. A photo never changes, so each browser keeps its own copy and asks once. */
export async function GET(_req: Request, { params }: RouteContext<"/api/community/image/[id]">) {
  try {
    await requirePollingUser();
    const { id } = await params;
    await connectDb();
    const row = isValidObjectId(id) ? await PostImage.findById(id).select("data").lean<Omit<PostImageDoc, "data"> & { data: { buffer: Uint8Array<ArrayBuffer> } }>() : null;
    if (!row) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(row.data.buffer), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable", "Content-Security-Policy": "default-src 'none'", "Content-Disposition": "inline" } });
  } catch (err) {
    if (err instanceof AuthError) return new Response(null, { status: 401 });
    console.error("[community image]", err);
    return new Response(null, { status: 500 });
  }
}
