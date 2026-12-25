import { api } from "@/lib/action";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { attendanceForSheet } from "@/server/sheet";

/** A month of attendance for The Architect's own Attendance Sheet app. Read-only, and only with the key from Settings, like the classes. */
export async function GET(req: Request) {
  return api(async () => {
    await rateLimit("sheet", await clientIp(), 60, 600);
    return attendanceForSheet(req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1] ?? "", new URL(req.url).searchParams.get("month") ?? "");
  });
}
