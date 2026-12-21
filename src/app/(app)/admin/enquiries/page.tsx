import type { Metadata } from "next";
import { EnquiryForm } from "@/components/office-forms";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, PageHeader, Panel } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { CallbackRequest } from "@/lib/models";
import { requirePagePermission } from "@/lib/session";
import type { CallbackDoc } from "@/lib/types";
export const metadata: Metadata = { title: "Enquiries" };
export default async function Enquiries() {
  await requirePagePermission("users:manage", "users:manage:limited");
  await connectDb();
  const rows = await CallbackRequest.find().sort({ createdAt: -1 }).limit(200).lean<CallbackDoc[]>();
  const groups = ([["pending", "To call"], ["contacted", "Contacted"], ["resolved", "Done"]] as const).map(([s, t]) => [t, rows.filter((r) => r.status === s)] as const).filter(([, r]) => r.length);
  return <><PageHeader title="Enquiries" art={<RoadArt name="bubble" />} />{groups.length ? <div className="max-w-3xl space-y-10">{groups.map(([title, list]) => <section key={title}><h2 className="mb-3">{title}</h2><div className="space-y-3">{list.map((r) => <Panel key={String(r._id)} className="p-5"><div className="flex flex-wrap items-baseline justify-between gap-x-4"><h3>{r.name}</h3><a className="num text-lg font-medium text-brand-strong underline underline-offset-4" href={`tel:${r.contactNumber.replace(/[^\d+]/g, "")}`}>{r.contactNumber}</a></div><p className="text-sm text-muted">{r.classOrSchool}, {fmtDateTime(r.createdAt)}</p>{r.message && <p className="prose-text mt-2">{r.message}</p>}<EnquiryForm id={String(r._id)} status={r.status} notes={r.adminNotes ?? ""} /></Panel>)}</div></section>)}</div> : <Empty title="No enquiries yet">Requests from the public &ldquo;Ask for a call&rdquo; page arrive here.</Empty>}</>;
}
