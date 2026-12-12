import type { Metadata } from "next";
import Form from "next/form";
import QRCode from "qrcode";
import { Button, Panel } from "@/components/ui";
import { UserError } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { keptCertificate } from "@/lib/kept-certificates";
import { Certificate } from "@/lib/models";
import { seo } from "@/lib/seo";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import type { CertificateDoc } from "@/lib/types";

/** The empty form may be found in Google. A result shows a student's name, so it may not. */
export async function generateMetadata({ searchParams }: PageProps<"/verify">): Promise<Metadata> {
  return seo({ path: "/verify", title: "Verify a Certificate From The Prime Step", description: "Type a certificate number to check that The Prime Step, Indore really issued it, and see whether it is still valid. Made for employers and colleges.", index: !(await searchParams).id });
}

async function check(number: string) {
  const kept = keptCertificate(number);
  if (kept) return { cert: kept, error: "" };
  try {
    await connectDb();
    await rateLimit("verify", await clientIp(), 30, 600); // stops someone walking through every number
    return { cert: await Certificate.findOne({ certificateId: number }).lean<CertificateDoc>(), error: "" };
  } catch (e) {
    return { cert: null, error: e instanceof UserError ? e.message : "The register can't be reached right now. Try again in a minute." };
  }
}

export default async function Verify({ searchParams }: PageProps<"/verify">) {
  const { id } = await searchParams;
  const number = (typeof id === "string" ? id : "").replace(/\s+/g, "").toUpperCase().slice(0, 60);
  const { cert, error } = number ? await check(number) : { cert: null, error: "" };
  const qr = cert ? await QRCode.toString(`${process.env.APP_BASE_URL ?? "http://localhost:3000"}/verify?id=${encodeURIComponent(number)}`, { type: "svg", margin: 0, color: { dark: "#312e81", light: "#ffffff" } }) : "";
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl">Verify a certificate</h1><p className="mt-2 text-muted">Type the number printed on the certificate, or scan its QR code with your phone.</p>
      <Form action="/verify" className="mt-7 flex flex-col gap-2 sm:flex-row">
        <input className="field uppercase placeholder:normal-case" name="id" defaultValue={number} required aria-label="Certificate number" placeholder="Certificate number" autoComplete="off" />
        <Button type="submit">Check certificate</Button>
      </Form>
      <div className="mt-8" aria-live="polite">
        {error && <p className="text-danger">{error}</p>}
        {number && !error && !cert && <Panel className="p-6"><h2>No certificate has this number</h2><p className="mt-1 text-muted">Check for mistyped letters or digits. If it still doesn&rsquo;t match, ask The Prime Step to confirm it.</p></Panel>}
        {cert && (
          <Panel className="overflow-hidden">
            <div className={cert.status === "valid" ? "bg-brand-soft p-6" : "bg-danger-soft p-6"}>
              <h2 className="text-xl">{cert.status === "valid" ? "This certificate is genuine" : "This certificate was revoked"}</h2>
              <p className="mt-1">{cert.status === "valid" ? `Issued by ${cert.instituteName}.` : "It is no longer valid. Contact The Prime Step for details."}</p>
            </div>
            <div className="flex flex-wrap items-start justify-between gap-6 p-6">
              <dl className="grid gap-4">
                {([["Student", cert.studentName], ["Course", cert.courseName], ["Issued on", fmtDate(cert.issueDate)], ["Duration", cert.duration], ["Grade", cert.grade], ["Certificate number", cert.certificateId]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="text-lg font-medium">{v}</dd></div>)}
              </dl>
              <div className="size-32 rounded-lg bg-white p-2" role="img" aria-label="QR code linking to this result" dangerouslySetInnerHTML={{ __html: qr }} />
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
