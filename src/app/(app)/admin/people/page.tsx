import type { Metadata } from "next";
import Form from "next/form";
import { ActionButton } from "@/components/client";
import { RoadArt } from "@/components/roadmap-art";
import { AddTeacher } from "@/components/office-forms";
import { Avatar, Badge, Button, Empty, PageHeader, Panel, TableWrap, td, th } from "@/components/ui";
import { adminEmails, roleOf } from "@/lib/admins";
import { connectDb } from "@/lib/db";
import { emailConfigured } from "@/lib/email";
import { fmtDate } from "@/lib/format";
import { DeletionRequest, User } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { DeletionRequestDoc, UserDoc } from "@/lib/types";
import { finishDeletion, removeTeacher, setTeacherApproval } from "@/server/actions/office";
export const metadata: Metadata = { title: "People" };
const notYet = (u: UserDoc) => Boolean(u.addedAsTeacher && !u.auth0Id && !u.externalId);
/** One button for three cases: an old request, an added email nobody used yet, and a teacher who leaves. */
function Remove({ u, label }: { u: UserDoc; label: string }) {
  const waiting = notYet(u);
  return <ActionButton size="sm" variant="danger" action={removeTeacher.bind(null, { id: String(u._id) })} confirm={{ title: waiting ? `Remove the invite for ${u.email}?` : `${label}: ${u.name}?`, cta: label, body: waiting ? "They haven't signed in yet. If they do later, they'll get a student account." : `${u.email} becomes a student account and loses the teacher pages. Their classes and exams stay, and you can still open them as admin.` }}>{label}</ActionButton>;
}
export default async function AdminPeople({ searchParams }: PageProps<"/admin/people">) {
  await requirePageUser("admin");
  await connectDb();
  const sp = await searchParams, q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 80), role = sp.role === "teacher" || sp.role === "student" ? sp.role : null, rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const [waiting, people] = await Promise.all([User.find({ role: "teacher", isApproved: false, email: { $nin: adminEmails() } }).sort({ createdAt: -1 }).lean<UserDoc[]>(), User.find({ ...(role && { role, email: { $nin: adminEmails() } }), ...(q && { $or: [{ name: rx }, { email: rx }] }) }).select("name email photo role isApproved addedAsTeacher auth0Id externalId createdAt").sort({ createdAt: -1 }).limit(200).lean<UserDoc[]>()]);
  const asked = await DeletionRequest.find().sort({ at: 1 }).lean<DeletionRequestDoc[]>(), askers = asked.length ? await User.find({ _id: { $in: asked.map((a) => a._id) } }).select("name email photo role").lean<UserDoc[]>() : [];
  const leaving = asked.flatMap((a) => { const u = askers.find((p) => String(p._id) === String(a._id)); return u ? [{ u, at: a.at }] : []; });
  return (
    <><PageHeader title="People" art={<RoadArt name="network" />}><AddTeacher canEmail={emailConfigured()} /></PageHeader>
      {leaving.length > 0 && <section className="mb-12"><h2>Asked to be deleted</h2><p className="mt-1 mb-3 text-muted">Finish each one within 30 days of the day they asked.</p><Panel><ul>{leaving.map(({ u, at }) => <li key={String(u._id)} className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3 first:border-0"><Avatar name={u.name} photo={u.photo} /><div className="min-w-0 flex-1"><p className="font-medium">{u.name}</p><p className="truncate text-sm text-muted">{u.email}, asked {fmtDate(at)}</p></div><ActionButton size="sm" variant="danger" action={finishDeletion.bind(null, { id: String(u._id) })} confirm={{ title: `Delete ${u.name}'s account for good?`, cta: "Delete for good", body: `Everything saved for ${u.email} is deleted, including exam answers, marks, attendance, posts and messages. Nobody can undo this. Certificates stay. Afterwards, also delete their sign-in under User Management in Auth0.` }}>Delete account</ActionButton></li>)}</ul></Panel></section>}
      {waiting.length > 0 && <section className="mb-12"><h2 className="mb-3">Teachers without access</h2><Panel><ul>{waiting.map((t) => <li key={String(t._id)} className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3 first:border-0"><Avatar name={t.name} photo={t.photo} /><div className="min-w-0 flex-1"><p className="font-medium">{t.name}</p><p className="text-sm break-all text-muted">{t.email}</p></div><ActionButton size="sm" action={setTeacherApproval.bind(null, { id: String(t._id), approved: true })} confirm={{ title: `Approve ${t.name}?`, body: `${t.email} will be able to create classes and exams, and see results for their own students.`, cta: "Approve" }}>Approve</ActionButton><Remove u={t} label="Delete request" /></li>)}</ul></Panel></section>}
      <Form action="/admin/people" className="mb-5 flex flex-wrap gap-2"><input className="field sm:w-72" name="q" defaultValue={q} aria-label="Search people" placeholder="Name or email" /><select name="role" defaultValue={role ?? ""} aria-label="Account type" className="field w-auto"><option value="">Everyone</option><option value="student">Students</option><option value="teacher">Teachers</option></select><Button type="submit" variant="secondary">Search</Button></Form>
      {people.length ? <TableWrap pin><thead><tr>{["Name", "Email", "Account", "Joined"].map((h) => <th key={h} className={th}>{h}</th>)}<th className={th}><span className="sr-only">Actions</span></th></tr></thead><tbody>{people.map((u) => ({ ...u, role: roleOf(u) })).map((p) => <tr key={String(p._id)}><th scope="row" className={`${td} text-left font-medium`}>{p.name}</th><td className={td}>{p.email}</td><td className={td}><Badge tone={p.role === "teacher" && !p.isApproved ? "warn" : "neutral"}>{p.role === "teacher" && !p.isApproved ? "Teacher, paused" : p.role === "teacher" ? (notYet(p) ? "Teacher, not signed in yet" : "Teacher") : p.role === "admin" ? "Admin" : p.role === "student" ? "Student" : "Not finished"}</Badge></td><td className={`${td} whitespace-nowrap`}>{fmtDate(p.createdAt)}</td><td className={`${td} text-right`}>{p.role === "teacher" && p.isApproved && <span className="inline-flex flex-wrap justify-end gap-1">{!notYet(p) && <ActionButton size="sm" variant="quiet" action={setTeacherApproval.bind(null, { id: String(p._id), approved: false })} confirm={{ title: `Pause ${p.name}'s access?`, body: "They can't open CodeCitadel until you approve them again. Their classes and exams stay.", cta: "Pause access" }}>Pause access</ActionButton>}<Remove u={p} label={notYet(p) ? "Remove invite" : "Remove teacher"} /></span>}</td></tr>)}</tbody></TableWrap> : <Empty title="Nobody matches">Try part of a name or email.</Empty>}
      {people.length === 200 && <p className="mt-3 text-sm text-muted">Showing the 200 newest. Search to find others.</p>}</>
  );
}
