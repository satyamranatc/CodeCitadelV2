import { isValidObjectId } from "mongoose";
import { getFile, photoUrl } from "@/lib/cloud-photos";
import { ClassFile } from "@/lib/models";
import { AuthError, requirePollingUser } from "@/lib/session";
import type { ClassFileDoc } from "@/lib/types";
import { findClass } from "@/server/classes";

/** A photo or PDF from an announcement, for the people of that class. A file never changes, so each browser keeps its copy. */
export async function GET(_req: Request, { params }: RouteContext<"/api/classes/[id]/files/[file]">) {
  try {
    const user = await requirePollingUser(), { id, file } = await params, found = isValidObjectId(file) ? await findClass(id, user) : null;
    const row = found && !found.looking ? await ClassFile.findOne({ _id: file, batch: found.batch._id }).lean<Omit<ClassFileDoc, "data"> & { data?: { buffer: Uint8Array<ArrayBuffer> } }>() : null;
    if (!row) return new Response(null, { status: 404 });
    const url = row.cloud && row.kind === "photo" && photoUrl(file);
    if (url) return new Response(null, { status: 302, headers: { Location: url.replace("{w}", "1600"), "Cache-Control": "private, max-age=86400" } });
    const data = row.cloud ? await getFile(file) : row.data && new Uint8Array(row.data.buffer);
    if (!data) return new Response(null, { status: 404 });
    const pdf = row.kind === "pdf";
    return new Response(data, { headers: { "Content-Type": pdf ? "application/pdf" : "image/jpeg", "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; object-src 'self'" } });
  } catch (err) {
    if (err instanceof AuthError) return new Response(null, { status: 401 });
    console.error("[class file]", err);
    return new Response(null, { status: 500 });
  }
}
