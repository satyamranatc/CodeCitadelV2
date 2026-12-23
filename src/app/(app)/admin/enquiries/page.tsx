import type { Metadata } from "next";
import { EnquiryCard, EnquiryEditor } from "@/components/enquiries";
import { Plus } from "@/components/icons";
import { RoadArt } from "@/components/roadmap-art";
import { Button, Choices, Empty, PageHeader } from "@/components/ui";
import { CopyButton } from "@/components/client";
import { connectDb } from "@/lib/db";
import { STATUS, type EnquiryView } from "@/lib/enquiries";
import { CallbackRequest } from "@/lib/models";
import { requirePagePermission } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import type { CallbackDoc } from "@/lib/types";
export const metadata: Metadata = { title: "Enquiries" };

/** Everyone who wants to learn here, and every company that wants to hire from here. */
export default async function Enquiries({ searchParams }: PageProps<"/admin/enquiries">) {
  await requirePagePermission("users:manage", "users:manage:limited");
  await connectDb();
  const sp = await searchParams, q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "", who = sp.for === "company" ? "company" : sp.for === "student" ? "student" : "";
  const all = (await CallbackRequest.find().sort({ createdAt: -1 }).limit(500).lean<CallbackDoc[]>()).map((r): EnquiryView => ({ id: String(r._id), kind: r.kind ?? "student", name: r.name, place: r.classOrSchool, phone: r.contactNumber, email: r.email ?? "", message: r.message ?? "", roles: r.roles ?? "", openings: r.openings ?? null, status: r.status, notes: r.adminNotes ?? "", at: new Date(r.createdAt).toISOString(), addedBy: r.addedBy ?? "" }));
  const has = (e: EnquiryView) => [e.name, e.place, e.phone, e.email, e.roles, e.message, e.notes].join(" ").toLowerCase().includes(q.toLowerCase());
  const rows = all.filter((e) => (!who || e.kind === who) && (!q || has(e))), groups = STATUS.map(([s, t]) => [t, rows.filter((e) => e.status === s)] as const).filter(([, l]) => l.length);
  const url = (f: string) => { const u = new URLSearchParams({ ...(f && { for: f }), ...(q && { q }) }).toString(); return `/admin/enquiries${u ? `?${u}` : ""}`; }, n = (k: string) => all.filter((e) => (!k || e.kind === k) && e.status === "pending").length, label = (t: string, k: string) => (n(k) ? `${t} (${n(k)})` : t);
  return (
    <>
      <PageHeader title="Enquiries" art={<RoadArt name="bubble" />} lead={n("") ? `${n("")} waiting for a call.` : undefined}><EnquiryEditor key={who} kind={who || "student"} trigger={<Button><Plus aria-hidden />Add enquiry</Button>} /></PageHeader>
      <div className="mb-8 flex max-w-3xl flex-wrap items-center gap-3">
        <Choices label="Who is asking" items={[{ href: url(""), label: "Everyone", on: !who }, { href: url("student"), label: label("Students", "student"), on: who === "student" }, { href: url("company"), label: label("Companies", "company"), on: who === "company" }]} />
        <form action="/admin/enquiries" role="search" className="min-w-0 flex-1 basis-56">{who && <input type="hidden" name="for" value={who} />}<input type="search" name="q" defaultValue={q} aria-label="Search enquiries" placeholder="Search a name, number or company" className="field" /></form>
      </div>
      {who === "company" && <div className="mb-8 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-gold-soft px-5 py-4"><p className="min-w-0 flex-1 basis-60"><strong className="font-semibold">Send companies this page.</strong> What they fill in arrives here.</p><CopyButton text={`${SITE_URL}/hire`} label="Copy link" /></div>}
      {groups.length ? <div className="max-w-3xl space-y-10">{groups.map(([title, list]) => <section key={title}><h2 className="mb-3">{title} <span className="num font-normal text-muted">{list.length}</span></h2><div className="space-y-3">{list.map((e) => <EnquiryCard key={`${e.id}:${e.status}`} e={e} />)}</div></section>)}</div>
        : q ? <Empty title="Nothing found">Try a shorter word, or part of the phone number.</Empty> : who === "company" ? <Empty title="No companies yet">Add one after a call, or send them the page above.</Empty> : <Empty title="No enquiries yet">Requests from the public &ldquo;Ask for a call&rdquo; page arrive here. You can also add one yourself.</Empty>}
    </>
  );
}
