import type { Metadata } from "next";
import Form from "next/form";
import { ActionButton, CopyButton } from "@/components/client";
import { CertificateEditor } from "@/components/office-forms";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, Button, Empty, PageHeader, TableWrap, td, th } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDate, toLocalInput } from "@/lib/format";
import { Certificate } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { CertificateDoc } from "@/lib/types";
import { setCertificateStatus } from "@/server/actions/office";
export const metadata: Metadata = { title: "Certificates" };
export default async function Certificates({ searchParams }: PageProps<"/certificates">) {
  const user = await requirePageUser("teacher", "admin"), mine = (c: CertificateDoc) => user.role === "admin" || String(c.issuedBy) === user.id;
  await connectDb();
  const raw = (await searchParams).q, q = (typeof raw === "string" ? raw : "").trim().slice(0, 80), rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const rows = await Certificate.find(q ? { $or: [{ studentName: rx }, { certificateId: rx }, { courseName: rx }] } : {}).sort({ createdAt: -1 }).limit(100).lean<CertificateDoc[]>();
  const base = process.env.APP_BASE_URL ?? "http://localhost:3000";
  return (
    <><PageHeader title="Certificates" art={<RoadArt name="trophy" />} lead="Anyone can check a certificate's number on the public verify page."><CertificateEditor trigger={<Button>Issue certificate</Button>} value={{ certificateId: "", studentName: "", courseName: "", issueDate: toLocalInput(new Date()).slice(0, 10), duration: "", grade: "", remarks: "" }} /></PageHeader>
      <Form action="/certificates" className="mb-6 flex max-w-lg gap-2"><input className="field" name="q" defaultValue={q} aria-label="Search certificates" placeholder="Student, course or number" /><Button type="submit" variant="secondary">Search</Button></Form>
      {rows.length ? <TableWrap pin><thead><tr>{["Student", "Course", "Number", "Issued", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}<th className={th}><span className="sr-only">Actions</span></th></tr></thead><tbody>{rows.map((c) => <tr key={String(c._id)}><th scope="row" className={`${td} text-left font-medium`}>{c.studentName}</th><td className={td}>{c.courseName}</td><td className={td}>{c.certificateId}</td><td className={`${td} whitespace-nowrap`}>{fmtDate(c.issueDate)}</td><td className={td}><Badge tone={c.status === "valid" ? "brand" : "danger"}>{c.status === "valid" ? "Valid" : "Revoked"}</Badge></td><td className={td}><div className="flex justify-end gap-1"><CopyButton text={`${base}/verify?id=${encodeURIComponent(c.certificateId)}`} label="Copy link" />{mine(c) && <><CertificateEditor trigger={<Button size="sm" variant="quiet">Edit</Button>} value={{ id: String(c._id), certificateId: c.certificateId, studentName: c.studentName, courseName: c.courseName, issueDate: toLocalInput(c.issueDate).slice(0, 10), duration: c.duration ?? "", grade: c.grade ?? "", remarks: c.remarks ?? "" }} />{c.status === "valid" ? <ActionButton size="sm" variant="quiet" action={setCertificateStatus.bind(null, { id: String(c._id), status: "revoked" })} confirm={{ title: "Revoke this certificate?", body: "Anyone who checks this number will see that it's no longer valid.", cta: "Revoke" }}>Revoke</ActionButton> : <ActionButton size="sm" variant="quiet" action={setCertificateStatus.bind(null, { id: String(c._id), status: "valid" })}>Restore</ActionButton>}</>}</div></td></tr>)}</tbody></TableWrap> : <Empty title={q ? "No certificates match" : "No certificates issued yet"}>{q ? "Check the spelling or try the certificate number." : "Issue one and share its link or QR code with the student."}</Empty>}</>
  );
}
