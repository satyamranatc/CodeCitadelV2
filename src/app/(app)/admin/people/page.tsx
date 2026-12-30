import type { Metadata } from "next";
import Form from "next/form";
import { ActionButton } from "@/components/client";
import { RoadArt } from "@/components/roadmap-art";
import { AddTeacher, ManagePerson } from "@/components/office-forms";
import { InviteStaff, OpenInvite } from "@/components/staff-invite";
import { pageUrl } from "@/components/teacher-picker";
import { Avatar, Badge, Button, Choices, Empty, FIRST, LinkButton, List, PageHeader, Panel, Row } from "@/components/ui";
import { adminEmails, roleOf } from "@/lib/admins";
import { AETHRIA } from "@/lib/aethria";
import { connectDb } from "@/lib/db";
import { emailConfigured } from "@/lib/email";
import { fmtDate } from "@/lib/format";
import { DeletionRequest, User } from "@/lib/models";
import { can, roleLabel } from "@/lib/rbac";
import { requirePagePermission } from "@/lib/session";
import type { DeletionRequestDoc, UserDoc } from "@/lib/types";
import { finishDeletion, removeTeacher, setTeacherApproval } from "@/server/actions/office";
import { openInvites } from "@/server/staff-invite";
export const metadata: Metadata = { title: "People" };
type Group = "" | "student" | "teacher" | "management" | "management_plus" | "fellowship" | "tester" | "unfinished";
const GROUPS: [id: Group, name: string][] = [["", "Everyone"], ["student", "Learners"], ["teacher", "Educators"], ["management", "Management"], ["management_plus", "ManagementPlus"], ["fellowship", "Fellowship"], ["tester", "Testers"], ["unfinished", "Not finished"]];
const notYet = (u: UserDoc) => Boolean(u.addedAsTeacher && !u.auth0Id && !u.externalId);
const kind = (u: UserDoc) => (u.email === AETHRIA.email ? "AI helper" : u.role === "teacher" && !u.isApproved ? "Educator, paused" : u.role === "teacher" && notYet(u) ? "Educator, invited" : roleLabel(u.role));
/** One button for three cases: an old request, an added email nobody used yet, and a teacher who leaves. */
function Remove({ u, label }: { u: UserDoc; label: string }) {
  const waiting = notYet(u);
  return <ActionButton size="sm" variant="danger" action={removeTeacher.bind(null, { id: String(u._id) })} confirm={{ title: waiting ? `Remove the invite for ${u.email}?` : `${label}: ${u.name}?`, cta: label, body: waiting ? "They haven't signed in yet. If they do later, they'll get a student account." : `${u.email} becomes a student account and loses the teacher pages. Their classes and exams stay, and you can still open them as admin.` }}>{label}</ActionButton>;
}
export default async function AdminPeople({ searchParams }: PageProps<"/admin/people">) {
  const me = await requirePagePermission("users:manage", "users:manage:limited");
  const full = can(me, "users:manage");
  await connectDb();
  const sp = await searchParams, q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 80), show = GROUPS.find(([id]) => id === sp.role)?.[0] ?? "", page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" }, named = q ? { $or: [{ name: rx }, { email: rx }] } : {}, others = { email: { $nin: adminEmails() } };
  // Every choice says how many it holds, counted with the same search, so nobody opens an empty one.
  const within: Record<Group, object> = { "": {}, /* Aethria has an account like everyone, but it is no learner. */ student: { role: "student", email: { $nin: [...adminEmails(), AETHRIA.email] } }, teacher: { role: "teacher", ...others }, management: { role: "management", ...others }, management_plus: { role: "management_plus", ...others }, fellowship: { role: "fellowship", ...others }, tester: { role: "tester", ...others }, unfinished: { role: null, ...others } };
  const [waiting, people, counts] = await Promise.all([
    User.find({ role: "teacher", isApproved: false, email: { $nin: adminEmails() } }).sort({ createdAt: -1 }).lean<UserDoc[]>(),
    User.find({ $and: [within[show], named] }).select("name email photo role isApproved addedAsTeacher auth0Id externalId createdAt").sort({ createdAt: -1, _id: -1 }).skip((page - 1) * FIRST).limit(FIRST).lean<UserDoc[]>(),
    Promise.all(GROUPS.map(([id]) => User.countDocuments({ $and: [within[id], named] }))),
  ]);
  const count = new Map(GROUPS.map(([id], n) => [id, counts[n]!])), total = count.get(show)!, pages = Math.max(1, Math.ceil(total / FIRST)), url = (role: string, n = 1) => pageUrl("/admin/people", { role, q, page: n > 1 && String(n) });
  const asked = full ? await DeletionRequest.find().sort({ at: 1 }).lean<DeletionRequestDoc[]>() : [], askers = asked.length ? await User.find({ _id: { $in: asked.map((a) => a._id) } }).select("name email photo role").lean<UserDoc[]>() : [];
  const invites = full ? await openInvites() : [];
  const leaving = asked.flatMap((a) => { const u = askers.find((p) => String(p._id) === String(a._id)); return u ? [{ u, at: a.at }] : []; });
  return (
    <><PageHeader title="People" lead="Everyone with an account, the newest first." art={<RoadArt name="network" />}>{full && <><InviteStaff canEmail={emailConfigured()} /><AddTeacher canEmail={emailConfigured()} /></>}</PageHeader>
      {leaving.length > 0 && <section className="mb-12"><h2>Asked to be deleted</h2><p className="mt-1 mb-3 text-muted">Finish each one within 30 days of the day they asked.</p><Panel><ul>{leaving.map(({ u, at }) => <li key={String(u._id)} className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3 first:border-0"><Avatar name={u.name} photo={u.photo} /><div className="min-w-0 flex-1"><p className="font-medium">{u.name}</p><p className="truncate text-sm text-muted">{u.email}, asked {fmtDate(at)}</p></div><ActionButton size="sm" variant="danger" action={finishDeletion.bind(null, { id: String(u._id) })} confirm={{ title: `Delete ${u.name}'s account for good?`, cta: "Delete for good", body: `Everything saved for ${u.email} is deleted, including exam answers, marks, attendance, posts and messages. Nobody can undo this. Certificates stay. Afterwards, also delete their sign-in under User Management in Auth0.` }}>Delete account</ActionButton></li>)}</ul></Panel></section>}
      {invites.length > 0 && <section className="mb-12"><h2>Open invites</h2><p className="mt-1 mb-3 text-muted">Nobody has used these links yet. Each one works once.</p><Panel><ul>{invites.map((i) => <li key={i.id} className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3 first:border-0"><div className="min-w-0 flex-1 max-sm:basis-full"><p className="font-medium [overflow-wrap:anywhere]">{i.name || i.email || "Anyone with the link"}</p><p className="text-sm [overflow-wrap:anywhere] text-muted">{roleLabel(i.role)}{i.name && i.email && `, ${i.email}`}, until {i.until}</p></div><div className="flex flex-wrap gap-2"><OpenInvite invite={i} canEmail={emailConfigured()} /></div></li>)}</ul></Panel></section>}
      {waiting.length > 0 && <section className="mb-12"><h2 className="mb-3">Waiting to be let in</h2><Panel><ul>{waiting.map((t) => <li key={String(t._id)} className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3 first:border-0"><Avatar name={t.name} photo={t.photo} /><div className="min-w-0 flex-1 max-sm:min-w-[60%]"><p className="font-medium">{t.name}</p><p className="text-sm break-all text-muted">{t.email}</p></div><ActionButton size="sm" action={setTeacherApproval.bind(null, { id: String(t._id), approved: true })} confirm={{ title: `Approve ${t.name}?`, body: `${t.email} will be able to create classes and exams, and see results for their own students.`, cta: "Approve" }}>Approve</ActionButton>{full && <Remove u={t} label="Delete request" />}</li>)}</ul></Panel></section>}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Form action="/admin/people" className="flex gap-2 max-sm:w-full"><input key={q} type="search" className="field sm:w-72" name="q" defaultValue={q} aria-label="Search people" placeholder="Name or email" />{show && <input type="hidden" name="role" value={show} />}<Button type="submit" variant="secondary">Search</Button></Form>
        <Choices label="Kind of account" items={GROUPS.filter(([id]) => id === "" || id === show || count.get(id)! > 0).map(([id, name]) => ({ href: url(id), on: id === show, label: <>{name}<span className="num ml-1.5 text-sm text-muted">{count.get(id)}</span></> }))} />
      </div>
      {people.length ? <List>{people.map((u) => ({ ...u, id: String(u._id), role: roleOf(u) })).map((p) => { const paused = p.role === "teacher" && !p.isApproved; return (
        <Row key={p.id} lead={<Avatar name={p.name} photo={p.photo} />} title={p.name || "No name yet"} sub={<><span className="block [overflow-wrap:anywhere]">{p.email}</span><span className="block sm:hidden">{kind(p)}, joined {fmtDate(p.createdAt)}</span></>}
          end={<span className="flex items-center gap-5 max-sm:hidden"><span className="text-sm whitespace-nowrap text-muted max-lg:hidden">Joined {fmtDate(p.createdAt)}</span><Badge tone={paused || !p.role ? "warn" : p.role === "student" ? "neutral" : p.role === "tester" ? "gold" : "brand"}>{kind(p)}</Badge></span>}
          aside={p.id !== me.id && p.role && p.role !== "admin" && (full || p.role === "teacher") && !(p.role === "teacher" && !full && (paused || notYet(p))) ? <ManagePerson id={p.id} name={p.name} email={p.email} role={p.role} canChangeRole={full}>
            {p.role === "teacher" && p.isApproved && !notYet(p) && <ActionButton variant="secondary" action={setTeacherApproval.bind(null, { id: p.id, approved: false })} confirm={{ title: `Pause ${p.name}'s access?`, body: "They can't open CodeCitadel until approved again. Their classes and exams stay.", cta: "Pause access" }}>Pause access</ActionButton>}
            {full && p.role === "teacher" && p.isApproved && <Remove u={p} label={notYet(p) ? "Remove invite" : "Remove educator"} />}
          </ManagePerson> : <span className="block w-22 max-sm:hidden" />} />
      ); })}</List> : <Empty title="Nobody matches" action={(q || show) && <LinkButton variant="secondary" href="/admin/people">Show everyone</LinkButton>}>Try part of a name or email.</Empty>}
      {pages > 1 && <nav aria-label="Pages" className="mt-5 flex items-center justify-center gap-4">{page > 1 && <LinkButton variant="secondary" href={url(show, page - 1)}>Newer</LinkButton>}<span className="num text-muted">Page {page} of {pages}</span>{page < pages && <LinkButton variant="secondary" href={url(show, page + 1)}>Older</LinkButton>}</nav>}
</>
  );
}
