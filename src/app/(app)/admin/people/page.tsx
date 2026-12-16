import type { Metadata } from "next";
import Form from "next/form";
import { ActionButton } from "@/components/client";
import { RoadArt } from "@/components/roadmap-art";
import { Avatar, Badge, Button, Empty, PageHeader, Panel, TableWrap, td, th } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { User } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { UserDoc } from "@/lib/types";
import { setTeacherApproval } from "@/server/actions/office";
export const metadata: Metadata = { title: "People" };
export default async function AdminPeople({ searchParams }: PageProps<"/admin/people">) {
  await requirePageUser("admin");
  await connectDb();
  const sp = await searchParams, q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 80), role = sp.role === "teacher" || sp.role === "student" ? sp.role : null, rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const [waiting, people] = await Promise.all([User.find({ role: "teacher", isApproved: false }).sort({ createdAt: -1 }).lean<UserDoc[]>(), User.find({ ...(role && { role }), ...(q && { $or: [{ name: rx }, { email: rx }] }) }).sort({ createdAt: -1 }).limit(200).lean<UserDoc[]>()]);
  return (
    <><PageHeader title="People" art={<RoadArt name="network" />} />
      {waiting.length > 0 && <section className="mb-12"><h2 className="mb-3">Teachers waiting for approval</h2><Panel><ul>{waiting.map((t) => <li key={String(t._id)} className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3 first:border-0"><Avatar name={t.name} photo={t.photo} /><div className="min-w-0 flex-1"><p className="font-medium">{t.name}</p><p className="text-sm break-all text-muted">{t.email}</p></div><ActionButton size="sm" action={setTeacherApproval.bind(null, { id: String(t._id), approved: true })} confirm={{ title: `Approve ${t.name}?`, body: `${t.email} will be able to create classes and exams, and see results for their own students.`, cta: "Approve" }}>Approve</ActionButton></li>)}</ul></Panel></section>}
      <Form action="/admin/people" className="mb-5 flex flex-wrap gap-2"><input className="field sm:w-72" name="q" defaultValue={q} aria-label="Search people" placeholder="Name or email" /><select name="role" defaultValue={role ?? ""} aria-label="Account type" className="field w-auto"><option value="">Everyone</option><option value="student">Students</option><option value="teacher">Teachers</option></select><Button type="submit" variant="secondary">Search</Button></Form>
      {people.length ? <TableWrap pin><thead><tr>{["Name", "Email", "Account", "Joined"].map((h) => <th key={h} className={th}>{h}</th>)}<th className={th}><span className="sr-only">Actions</span></th></tr></thead><tbody>{people.map((p) => <tr key={String(p._id)}><th scope="row" className={`${td} text-left font-medium`}>{p.name}</th><td className={td}>{p.email}</td><td className={td}><Badge tone={p.role === "teacher" && !p.isApproved ? "warn" : "neutral"}>{p.role === "teacher" && !p.isApproved ? "Teacher, paused" : p.role === "teacher" ? "Teacher" : p.role === "admin" ? "Admin" : p.role === "student" ? "Student" : "Not finished"}</Badge></td><td className={`${td} whitespace-nowrap`}>{fmtDate(p.createdAt)}</td><td className={`${td} text-right`}>{p.role === "teacher" && p.isApproved && <ActionButton size="sm" variant="quiet" action={setTeacherApproval.bind(null, { id: String(p._id), approved: false })} confirm={{ title: `Pause ${p.name}'s access?`, body: "They can't open CodeCitadel until you approve them again. Their classes and exams stay.", cta: "Pause access" }}>Pause access</ActionButton>}</td></tr>)}</tbody></TableWrap> : <Empty title="Nobody matches">Try part of a name or email.</Empty>}
      {people.length === 200 && <p className="mt-3 text-sm text-muted">Showing the 200 newest. Search to find others.</p>}</>
  );
}
