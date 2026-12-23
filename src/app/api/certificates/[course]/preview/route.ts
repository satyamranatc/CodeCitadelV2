import { ImageResponse } from "next/og";
import { createElement } from "react";
import { PAGE, previewSvg } from "@/lib/certificate/draw";
import { connectDb } from "@/lib/db";
import { AuthError, requirePollingUser } from "@/lib/session";
import { certificateState } from "@/server/certificates";
import { pathOf } from "@/server/path";

const width = 760, height = Math.round((width * PAGE.height) / PAGE.width);
/**
 * A small picture with "Preview" written across it, as part of the picture. It never holds a number, a date or a code, and a name only
 * once the course is finished. A screen can always be photographed, so what keeps the certificate safe is what this leaves out.
 */
export async function GET(_req: Request, { params }: RouteContext<"/api/certificates/[course]/preview">) {
  try {
    const user = await requirePollingUser(), p = pathOf((await params).course); if (!p) return new Response(null, { status: 404 });
    await connectDb();
    const { name, writable } = await certificateState(user, p), svg = previewSvg({ name: writable ? name : null, course: p.name });
    const picture = new ImageResponse(createElement("img", { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, width, height }), { width, height });
    return new Response(await picture.arrayBuffer(), { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" } });
  } catch (err) {
    if (err instanceof AuthError) return new Response(null, { status: 401 });
    console.error("[certificate preview]", err);
    return new Response(null, { status: 500 });
  }
}
