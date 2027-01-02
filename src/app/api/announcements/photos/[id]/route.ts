import { isValidObjectId } from "mongoose";
import { photoUrl } from "@/lib/cloud-photos";
import { connectDb } from "@/lib/db";
import { BulletinPhoto } from "@/lib/models";
import { AuthError, requirePollingUser } from "@/lib/session";
import type { BulletinPhotoDoc } from "@/lib/types";

const WIDTHS = ["480", "960"];
/** A photo on an announcement, for anybody signed in. One that isn't posted yet is only for who added it. A photo never changes, so each browser keeps its copy. */
export async function GET(req: Request, { params }: RouteContext<"/api/announcements/photos/[id]">) {
  try {
    const user = await requirePollingUser(), { id } = await params;
    await connectDb();
    const row = isValidObjectId(id) ? await BulletinPhoto.findOne({ _id: id, $or: [{ posted: true }, { owner: user.id }] }).lean<Omit<BulletinPhotoDoc, "data"> & { data?: { buffer: Uint8Array<ArrayBuffer> } }>() : null;
    if (!row) return new Response(null, { status: 404 });
    const asked = new URL(req.url).searchParams.get("w") ?? "", url = row.cloud && photoUrl(id);
    if (url) return new Response(null, { status: 302, headers: { Location: url.replace("{w}", WIDTHS.includes(asked) ? asked : "1600"), "Cache-Control": "private, max-age=86400" } });
    if (!row.data) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(row.data.buffer), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" } });
  } catch (err) {
    if (err instanceof AuthError) return new Response(null, { status: 401 });
    console.error("[bulletin photo]", err);
    return new Response(null, { status: 500 });
  }
}
