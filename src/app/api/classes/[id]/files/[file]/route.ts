import { isValidObjectId } from "mongoose";
import { getFile, photoFile, photoUrl } from "@/lib/cloud-photos";
import { ClassFile } from "@/lib/models";
import { AuthError, requirePollingUser } from "@/lib/session";
import type { ClassFileDoc } from "@/lib/types";
import { findClass } from "@/server/classes";

/** A file from an announcement, for the people of that class. A file never changes, so each browser keeps its copy. `?save` hands it over to be kept. */
export async function GET(req: Request, { params }: RouteContext<"/api/classes/[id]/files/[file]">) {
  try {
    const user = await requirePollingUser(), { id, file } = await params, found = isValidObjectId(file) ? await findClass(id, user) : null;
    const row = found && !found.looking ? await ClassFile.findOne({ _id: file, $or: [{ batch: found.batch._id }, { classes: found.batch._id }] }).lean<Omit<ClassFileDoc, "data"> & { data?: { buffer: Uint8Array<ArrayBuffer> } }>() : null;
    if (!row) return new Response(null, { status: 404 });
    // Only a photo or a PDF ever opens in the browser. Everything else is saved, whatever was asked.
    const save = row.kind === "doc" || new URL(req.url).searchParams.has("save"), url = !save && row.cloud && row.kind === "photo" && photoUrl(file);
    if (url) return new Response(null, { status: 302, headers: { Location: url.replace("{w}", "1600"), "Cache-Control": "private, max-age=86400" } });
    const data = row.cloud ? await (row.kind === "photo" ? photoFile : getFile)(file) : row.data && new Uint8Array(row.data.buffer);
    if (!data) return new Response(null, { status: 404 });
    const type = { pdf: "application/pdf", photo: "image/jpeg", doc: "application/octet-stream" }[row.kind], name = row.kind === "photo" && save ? `${row.name.replace(/\.[a-z\d]{1,5}$/i, "")}.jpg` : row.name;
    return new Response(data, { headers: { "Content-Type": type, "Content-Disposition": `${save ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; object-src 'self'" } });
  } catch (err) {
    if (err instanceof AuthError) return new Response(null, { status: 401 });
    console.error("[class file]", err);
    return new Response(null, { status: 500 });
  }
}
