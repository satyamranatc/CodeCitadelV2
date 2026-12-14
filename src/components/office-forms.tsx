"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { nameProblem } from "@/lib/person-name";
import { updateProfile } from "@/server/actions/account";
import { saveCertificate, updateCallback } from "@/server/actions/office";
import { saveSubject } from "@/server/actions/syllabus";
import { Modal, useAction } from "./client";
import { Button, Field, Panel } from "./ui";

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
/** The same rule the server checks, shown while typing is done instead of after a round trip. */
export function FullNameForm({ first, last, className }: { first: string; last: string; className: string }) {
  const { pending, run } = useAction(), router = useRouter(), [wrong, setWrong] = useState("");
  return (
    <form className="mt-8 space-y-5" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget), one = String(f.get("first")).trim(), two = String(f.get("last")).trim(), name = `${one} ${two}`, problem = !one ? "Enter your first name." : !two ? "Enter your last name." : nameProblem(name);
      setWrong(problem ?? "");
      if (!problem) run(() => updateProfile({ name, className }), () => { router.replace("/dashboard"); router.refresh(); });
    }}>
      <Field label="First name"><input className="field" name="first" autoComplete="given-name" autoCapitalize="words" maxLength={40} defaultValue={first} autoFocus /></Field>
      <Field label="Last name" hint="English letters only. No emoji, numbers or symbols."><input className="field" name="last" autoComplete="family-name" autoCapitalize="words" maxLength={40} defaultValue={last} /></Field>
      {wrong && <p role="alert" className="text-danger">{wrong}</p>}
      <Button type="submit" disabled={pending}>Save and continue</Button>
    </form>
  );
}
export function ProfileForm({ name, className, student }: { name: string; className: string; student: boolean }) {
  const { pending, run } = useAction();
  return <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => updateProfile({ name: f.get("name"), className: f.get("className") ?? className })); }}><Field label="Name" hint={student ? "Your first and last name, in English letters only. It goes on your attendance, results and certificates." : "Shown to your students."}><input className="field" name="name" required maxLength={100} defaultValue={name} /></Field>{student && <Field label="Class or course"><input className="field" name="className" maxLength={50} defaultValue={className} /></Field>}<Button type="submit" disabled={pending}>Save profile</Button></form>;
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
