import { NextResponse, type NextRequest } from "next/server";
import { connectDb } from "@/lib/db";
import { Batch } from "@/lib/models";
import type { BatchDoc } from "@/lib/types";
import { syncMeetAttendance } from "@/server/google-meet";

/**
 * POST /api/integrations/google/webhook
 * Receives Google Workspace Events / Cloud Pub/Sub push notifications for Google Meet
 * conference & participant lifecycle events and triggers verified attendance sync.
 *
 * Secured with GOOGLE_WEBHOOK_SECRET via Authorization: Bearer <secret> or ?token=<secret>.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.GOOGLE_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ ok: false, error: "Webhook not configured." }, { status: 503 });
  }
  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const queryToken = req.nextUrl.searchParams.get("token")?.trim();
  if (bearer !== secret && queryToken !== secret) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      message?: { data?: string; attributes?: Record<string, string> };
      spaceName?: string;
    };

    let spaceName = body.spaceName ?? "";
    if (!spaceName && body.message?.data) {
      const decoded = JSON.parse(Buffer.from(body.message.data, "base64").toString("utf8")) as {
        space?: { name?: string };
        conferenceRecord?: { space?: string };
      };
      spaceName = decoded.space?.name ?? decoded.conferenceRecord?.space ?? "";
    }

    if (!spaceName) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    await connectDb();
    const batch = await Batch.findOne({ "googleMeet.spaceName": spaceName }).select("_id").lean<BatchDoc>();
    if (!batch) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const result = await syncMeetAttendance(String(batch._id));
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[google-meet webhook]", err);
    return NextResponse.json({ ok: false, error: "Webhook processing failed." }, { status: 500 });
  }
}
