import { isValidObjectId } from "mongoose";
import { after } from "next/server";
import { cloudPhotos, photoUrl, posterUrl, putPhoto } from "@/lib/cloud-photos";
import { connectDb } from "@/lib/db";
import { Post, PostImage } from "@/lib/models";
import { AuthError, requirePollingUser } from "@/lib/session";
import type { PostImageDoc } from "@/lib/types";

/** Photos are for signed-in members only. A photo never changes, so each browser keeps its own copy and asks once. */
export async function GET(_req: Request, { params }: RouteContext<"/api/community/image/[id]">) {
  try {
    await requirePollingUser();
    const { id } = await params;
    await connectDb();
    const row = isValidObjectId(id) ? await PostImage.findById(id).select("data cloud video waiting").lean<Omit<PostImageDoc, "data"> & { data?: { buffer: Uint8Array<ArrayBuffer> } }>() : null;
    if (!row || row.waiting) return new Response(null, { status: 404 });
    const url = row.video ? posterUrl(id) : row.cloud && photoUrl(id);
    if (url) return new Response(null, { status: 302, headers: { Location: url.replace("{w}", "1080"), "Cache-Control": "private, max-age=86400" } });
    if (!row.data) return new Response(null, { status: 404 });
    // Photos from before Cloudinary move over the first time they're asked for, after the reader has theirs.
    if (cloudPhotos()) after(async () => {
      try {
        await putPhoto(id, Buffer.from(row.data!.buffer));
        await Post.updateOne({ "image.id": row._id }, { $set: { "image.cloud": true } }, { timestamps: false });
        await PostImage.updateOne({ _id: row._id }, { $set: { cloud: true }, $unset: { data: "" } });
      } catch (err) { console.warn("[photo]", err instanceof Error ? err.message : err); }
    });
    return new Response(new Uint8Array(row.data.buffer), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable", "Content-Security-Policy": "default-src 'none'", "Content-Disposition": "inline" } });
  } catch (err) {
    if (err instanceof AuthError) return new Response(null, { status: 401 });
    console.error("[community image]", err);
    return new Response(null, { status: 500 });
  }
}
