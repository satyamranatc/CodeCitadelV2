import { api, refuseOtherSites, UserError } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { certificatePdf } from "@/server/certificates";
import { pathOf } from "@/server/path";

/** Your own certificate as a PDF. The address only says which course: whose it is comes from the sign-in, and whether it is earned from the tests kept here. */
export async function POST(req: Request, { params }: RouteContext<"/api/certificates/[course]">) {
  let made: Awaited<ReturnType<typeof certificatePdf>> | null = null;
  const refused = await api(async () => {
    refuseOtherSites(req);
    const user = await requireUser("student", "fellowship"), p = pathOf((await params).course); if (!p) throw new UserError("This course has no certificate.");
    await connectDb(); await rateLimit("certificate", user.id, 30, 3600);
    made = await certificatePdf(user, p);
  });
  const { pdf, file } = (made ?? {}) as Partial<Awaited<ReturnType<typeof certificatePdf>>>;
  return pdf ? new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${file}.pdf"`, "Cache-Control": "private, no-store" } }) : refused;
}
