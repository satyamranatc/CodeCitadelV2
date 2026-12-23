"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { nameProblem } from "@/lib/person-name";
import { updateProfile, uploadPhoto } from "@/server/actions/account";
import { addTeacher, saveCertificate, setUserRole, updateCallback } from "@/server/actions/office";
import { saveSubject } from "@/server/actions/syllabus";
import { Modal, useAction } from "./client";
import { ImagePlus } from "./icons";
import { Avatar, Button, Field, Panel } from "./ui";

export interface CertValues { id?: string; certificateId: string; studentName: string; courseName: string; issueDate: string; duration: string; grade: string; remarks: string }
export function CertificateEditor({ value, trigger }: { value: CertValues; trigger: React.ReactNode }) {
  const { pending, run } = useAction();
  return (
    <Modal title={value.id ? "Edit certificate" : "Issue a certificate"} trigger={trigger}>{(close) => <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); run(() => saveCertificate({ id: value.id, certificateId: value.certificateId, ...f }), close); }}>
      <Field label="Student name"><input className="field" name="studentName" required maxLength={120} defaultValue={value.studentName} /></Field><Field label="Course"><input className="field" name="courseName" required maxLength={160} defaultValue={value.courseName} /></Field>
      {!value.id && <Field label="Certificate number (optional)" hint="Leave empty to create one."><input className="field uppercase" name="certificateId" maxLength={40} /></Field>}
      <div className="grid gap-5 sm:grid-cols-3"><Field label="Issued on"><input className="field" type="date" name="issueDate" required defaultValue={value.issueDate} /></Field><Field label="Duration"><input className="field" name="duration" placeholder="3 months" maxLength={80} defaultValue={value.duration} /></Field><Field label="Grade"><input className="field" name="grade" maxLength={40} defaultValue={value.grade} /></Field></div>
      <Field label="Remarks (optional)"><input className="field" name="remarks" maxLength={300} defaultValue={value.remarks} /></Field><Button type="submit" disabled={pending}>{value.id ? "Save certificate" : "Issue certificate"}</Button></form>}</Modal>
  );
}
/** Teachers can't sign themselves up, so this is the only door. */
export function AddTeacher({ canEmail }: { canEmail: boolean }) {
  const { pending, run } = useAction();
  return (
    <Modal title="Add a teacher" trigger={<Button>Add a teacher</Button>}>{(close) => <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => addTeacher({ email: f.get("email"), name: f.get("name"), invite: f.get("invite") === "on" }), close); }}>
      <p className="text-muted">If this person already has an account, it becomes a teacher account now. If not, it&rsquo;s ready the first time they sign in with this email.</p>
      <Field label="Email they sign in with"><input className="field" type="email" name="email" required maxLength={200} autoComplete="off" placeholder="name@gmail.com" /></Field>
      <Field label="Name (optional)" hint="Used only if they don't have an account yet."><input className="field" name="name" maxLength={100} autoComplete="off" /></Field>
      {canEmail && <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="invite" defaultChecked className="size-5 accent-brand" />Email them an invite</label>}
      <Button type="submit" disabled={pending}>Add teacher</Button></form>}</Modal>
  );
}
const KINDS = [["student", "Learner", "Joins classes, takes exams and practises."], ["fellowship", "Fellowship", "Community, courses and practice, without classes."], ["tester", "Tester", "Sees what a learner sees. Can't be messaged or followed."], ["teacher", "Educator", "Runs classes and exams, and sees their own students."], ["management", "Management", "Sees every teacher and class, and shares with students."]] as const;
/** Everything that can be done to one account, behind one button, so a list of people stays a list of people. */
export function ManagePerson({ id, name, email, role, canChangeRole, children }: { id: string; name: string; email: string; role: string; canChangeRole: boolean; children: React.ReactNode }) {
  const { pending, run } = useAction(), [next, setNext] = useState(role);
  // A teacher leaves through Remove, which also ends their invite, and nobody jumps from learner to teacher here: Add a teacher checks the email first.
  const open = KINDS.filter(([k]) => k === role || (k === "teacher" ? role === "management" : k !== "student" || role !== "teacher"));
  return (
    <Modal title={name || email} trigger={<Button size="sm" variant="secondary" aria-label={`Manage ${name || email}`}>Manage</Button>}>{(close) => <div className="space-y-5">
      <p className="-mt-2 break-all text-muted">{email}</p>
      {canChangeRole && <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => setUserRole({ id, role: next }), close); }}>
        <fieldset><legend className="mb-2 font-medium">Kind of account</legend><div className="space-y-2">{open.map(([k, label, about]) => <label key={k} className="flex cursor-pointer gap-3 rounded-xl border border-line px-4 py-3 transition-colors has-checked:border-brand has-checked:bg-brand-soft"><input type="radio" name="role" className="mt-1 size-4.5 shrink-0 accent-brand" checked={next === k} onChange={() => setNext(k)} /><span className="leading-snug"><span className="block font-medium">{label}</span><span className="block text-sm text-muted">{about}</span></span></label>)}</div></fieldset>
        <Button type="submit" disabled={pending || next === role}>Save</Button>
      </form>}
      {role === "teacher" && <div className="flex flex-wrap gap-2 border-t border-line pt-5">{children}</div>}
    </div>}</Modal>
  );
}
/** The same rule the server checks, shown while typing is done instead of after a round trip. */
export function FullNameForm({ first, last, className, returnTo = "/dashboard" }: { first: string; last: string; className: string; returnTo?: string }) {
  const { pending, run } = useAction(), router = useRouter(), [wrong, setWrong] = useState("");
  return (
    <form className="mt-8 space-y-5" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget), one = String(f.get("first")).trim(), two = String(f.get("last")).trim(), name = `${one} ${two}`, problem = !one ? "Enter your first name." : !two ? "Enter your last name." : nameProblem(name);
      setWrong(problem ?? "");
      if (!problem) run(() => updateProfile({ name, className }), () => { router.replace(returnTo); router.refresh(); });
    }}>
      <Field label="First name"><input className="field" name="first" autoComplete="given-name" autoCapitalize="words" maxLength={40} defaultValue={first} autoFocus /></Field>
      <Field label="Last name" hint="English letters only. No emoji, numbers or symbols."><input className="field" name="last" autoComplete="family-name" autoCapitalize="words" maxLength={40} defaultValue={last} /></Field>
      {wrong && <p role="alert" className="text-danger">{wrong}</p>}
      <Button type="submit" disabled={pending}>Save and continue</Button>
    </form>
  );
}
async function cropSquare(file: File): Promise<string> {
  const src = await createImageBitmap(file), canvas = document.createElement("canvas");
  const min = Math.min(src.width, src.height), sx = (src.width - min) / 2, sy = (src.height - min) / 2;
  let side = Math.min(512, min), quality = 0.85;
  for (let i = 0; i < 6; i++) {
    canvas.width = canvas.height = Math.max(1, side);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(src, sx, sy, min, min, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", quality), data = url.slice(url.indexOf(",") + 1);
    if (data.length * 0.75 < 180_000) return data;
    if (quality > 0.6) quality -= 0.1; else side = Math.round(side * 0.8);
  }
  throw new Error("too large");
}

export function PhotoPicker({ name, photo, size = "lg" }: { name: string; photo?: string; size?: "sm" | "lg" }) {
  const { pending, run } = useAction(), router = useRouter(), picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false), [preview, setPreview] = useState(photo ?? "");
  async function onFile(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const data = await cropSquare(file);
      setPreview(`data:image/jpeg;base64,${data}`);
      run(async () => { const r = await uploadPhoto({ data }).catch(() => null); if (!r?.ok) setPreview(photo ?? ""); if (!r) throw new Error(); return r; }, (res) => { if (res?.url) setPreview(res.url); router.refresh(); });
    } catch { toast.error("That photo couldn't be opened. Try a JPEG or PNG."); }
    setBusy(false);
  }
  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} photo={preview} className={size === "lg" ? "size-18 text-2xl" : "size-12 text-base"} />
      <div>
        <input ref={picker} type="file" accept="image/*" className="hidden" aria-label="Upload profile photo" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
        <Button variant="secondary" size="sm" disabled={busy || pending} onClick={() => picker.current?.click()}><ImagePlus aria-hidden />{busy || pending ? "Uploading" : preview ? "Change photo" : "Upload photo"}</Button>
      </div>
    </div>
  );
}

export function ProfileForm({ name, className, bio = "", link = "", student }: { name: string; className: string; bio?: string; link?: string; student: boolean }) {
  const { pending, run } = useAction();
  const [words, setWords] = useState(bio);
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => updateProfile({ name: f.get("name"), className: f.get("className") ?? className, bio: words, link: String(f.get("link") ?? "") })); }}>
      <Field label="Name" hint={student ? "Your first and last name, in English letters only. It goes on your attendance, results and certificates." : "Everyone on CodeCitadel sees you by this name."}><input className="field" name="name" required maxLength={100} defaultValue={name} /></Field>
      {student && <Field label="Class or course"><input className="field" name="className" maxLength={50} defaultValue={className} /></Field>}
      <Field label="Bio" hint={<span className="flex justify-between gap-4"><span>Shown on your Community profile.</span><span className="num shrink-0">{160 - words.length}</span></span>}><textarea className="field" name="bio" rows={3} maxLength={160} value={words} onChange={(e) => setWords(e.target.value)} placeholder={student ? "Write a short line about what you're learning or building." : "Write a short line about what you do."} /></Field>
      <Field label="Profile link (optional)" hint={student ? "GitHub, LinkedIn, or portfolio." : "LinkedIn, or your own page."}><input className="field" type="url" name="link" maxLength={200} defaultValue={link} placeholder={student ? "https://github.com/" : "https://"} /></Field>
      <Button type="submit" disabled={pending}>Save profile</Button>
    </form>
  );
}
export function EnquiryForm({ id, status, notes }: { id: string; status: string; notes: string }) {
  const { pending, run } = useAction();
  return <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); run(() => updateCallback({ id, ...Object.fromEntries(new FormData(e.currentTarget)) })); }}><select name="status" defaultValue={status} aria-label="Status" className="field sm:w-40"><option value="pending">To call</option><option value="contacted">Contacted</option><option value="resolved">Done</option></select><input name="adminNotes" defaultValue={notes} aria-label="Notes" placeholder="Notes from the call" maxLength={1000} className="field" /><Button type="submit" variant="secondary" disabled={pending}>Save</Button></form>;
}
interface Mod { id?: string; title: string; description: string; steps: string }
export function SubjectEditor({ id, name: n0, modules: m0 }: { id?: string; name: string; modules: Mod[] }) {
  const { pending, run } = useAction(); const router = useRouter(); const [name, setName] = useState(n0), [mods, setMods] = useState(m0);
  const set = (i: number, p: Partial<Mod>) => setMods((x) => x.map((m, j) => (j === i ? { ...m, ...p } : m))), move = (i: number, d: number) => setMods((x) => { const c = [...x], [m] = c.splice(i, 1); c.splice(i + d, 0, m!); return c; });
  return (
    <form className="max-w-3xl space-y-6" onSubmit={(e) => { e.preventDefault(); run(() => saveSubject({ id, name, modules: mods.map((m) => ({ ...m, steps: m.steps.split("\n").map((s) => s.trim()).filter(Boolean) })) }), (d) => { if (!id && d) router.replace(`/admin/subjects/${d.id}`); }); }}>
      <Field label="Subject name"><input className="field" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <ol className="space-y-4">{mods.map((m, i) => <li key={m.id ?? `new${i}`}><Panel className="space-y-4 p-5"><div className="flex items-center justify-between"><h2 className="text-base!">Module {i + 1}</h2><div className="flex">{i > 0 && <Button size="sm" variant="quiet" onClick={() => move(i, -1)}>Move up</Button>}{i < mods.length - 1 && <Button size="sm" variant="quiet" onClick={() => move(i, 1)}>Move down</Button>}<Button size="sm" variant="quiet" onClick={() => setMods(mods.filter((_, j) => j !== i))}>Remove</Button></div></div><Field label="Title"><input className="field" required maxLength={200} value={m.title} onChange={(e) => set(i, { title: e.target.value })} /></Field><Field label="Description (optional)"><input className="field" maxLength={1000} value={m.description} onChange={(e) => set(i, { description: e.target.value })} /></Field><Field label="Topics" hint="One per line. Rewording a topic clears the ticks students have given it."><textarea className="field" rows={6} value={m.steps} onChange={(e) => set(i, { steps: e.target.value })} /></Field></Panel></li>)}</ol>
      <div className="flex gap-2"><Button variant="secondary" onClick={() => setMods([...mods, { title: "", description: "", steps: "" }])}>Add module</Button><Button type="submit" disabled={pending}>Save subject</Button></div>
    </form>
  );
}
