"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addStudent, createClass, joinClass, updateClass } from "@/server/actions/classes";
import { Modal, useAction } from "./client";
import { Button, Check, Field, Panel } from "./ui";

type Option = { id: string; name: string };
const text = (f: FormData, k: string) => String(f.get(k) ?? "");

export function JoinClass({ variant }: { variant?: "secondary" }) {
  const { pending, run } = useAction(); const router = useRouter();
  return (
    <Modal title="Join a class" trigger={<Button variant={variant}>Join a class</Button>}>{(close) => (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => joinClass({ code: text(f, "code") }), (d) => { close(); if (d) router.push(`/classes/${d.id}`); }); }}>
        <Field label="Class code" hint="Six letters and numbers, from your teacher."><input name="code" required autoFocus autoComplete="off" maxLength={12} className="field text-xl font-medium tracking-[0.2em] uppercase" /></Field>
        <Button type="submit" disabled={pending}>Join class</Button>
      </form>
    )}</Modal>
  );
}

/** Stands where the post box would be, for a student who is in no class yet. */
export const JoinToPost = ({ className }: { className?: string }) => (
  <Panel className={className}><div className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4 sm:p-5"><p className="min-w-52 flex-1 text-muted"><span className="block font-semibold text-ink">Join a class to post and comment</span>You can read everything here. Ask your teacher for the class code.</p><JoinClass /></div></Panel>
);

interface ClassValues { name: string; section: string; room: string; description: string; subjectId: string; teacherId?: string }
type Ready = { key: string; name: string; days: number };
/** Who teaches and what is taught are the admin's to choose, so a teacher's form comes without `teachers` and leaves both out. */
function ClassFields({ subjects, teachers, plans, value }: { subjects: Option[]; teachers?: Option[]; plans?: Ready[]; value?: ClassValues }) {
  return (
    <>
      <Field label="Class name"><input name="name" required maxLength={100} defaultValue={value?.name} className="field" placeholder="Python, evening batch" /></Field>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2"><Field label="Section (optional)"><input name="section" maxLength={60} defaultValue={value?.section} className="field" /></Field><Field label="Room (optional)"><input name="room" maxLength={60} defaultValue={value?.room} className="field" /></Field></div>
      {teachers && <Field label="Teacher" hint="They take attendance, run live classes and give homework here."><select name="teacherId" defaultValue={value?.teacherId} className="field">{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>}
      {teachers && <Field label={plans ? "Syllabus" : "Practice assignments"} hint={plans ? "You can also add or change it later, from the class's Syllabus tab." : "The day-by-day plan is in the Syllabus tab."}><select name="subjectId" defaultValue={value?.subjectId ?? ""} className="field"><option value="">{plans ? "Add it later" : "None"}</option>{plans && <optgroup label="Planned class by class">{plans.map((p) => <option key={p.key} value={`plan:${p.key}`}>{p.name}, {p.days} classes</option>)}</optgroup>}{plans ? <optgroup label="Topic lists">{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup> : subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
      <Field label="Description (optional)"><textarea name="description" rows={3} maxLength={500} defaultValue={value?.description} className="field" /></Field>
    </>
  );
}
const read = (f: FormData) => ({ name: text(f, "name"), section: text(f, "section"), room: text(f, "room"), description: text(f, "description"), subjectId: text(f, "subjectId"), ...(f.has("teacherId") && { teacherId: text(f, "teacherId") }) });

export function NewClass({ subjects, teachers, me, plans }: { subjects: Option[]; teachers: Option[]; me: string; plans: Ready[] }) {
  const { pending, run } = useAction(); const router = useRouter();
  return (
    <Modal title="Create a class" trigger={<Button>New class</Button>}>{(close) => (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => createClass(read(f)), (d) => { close(); if (d) router.push(`/classes/${d.id}`); }); }}><ClassFields subjects={subjects} teachers={teachers} plans={plans} value={{ name: "", section: "", room: "", description: "", subjectId: "", teacherId: me }} /><Button type="submit" disabled={pending}>Create class</Button></form>
    )}</Modal>
  );
}
export function ClassSettingsForm({ id, subjects, teachers, value, studentsCanComment }: { id: string; subjects: Option[]; teachers?: Option[]; value: ClassValues; studentsCanComment: boolean }) {
  const { pending, run } = useAction();
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => updateClass({ id, ...read(f), studentsCanComment: f.has("comments") })); }}>
      <ClassFields subjects={subjects} teachers={teachers} value={value} /><Check name="comments" defaultChecked={studentsCanComment} label="Students can comment on posts" hint="Private comments to you always stay on." /><Button type="submit" disabled={pending}>Save class</Button>
    </form>
  );
}
export function AddStudent({ id }: { id: string }) {
  const { pending, run } = useAction(); const [email, setEmail] = useState("");
  return (
    <form className="flex w-full gap-2 sm:w-auto" onSubmit={(e) => { e.preventDefault(); run(() => addStudent({ id, email }), () => setEmail("")); }}>
      <input type="email" required aria-label="Student's email" placeholder="Student's email" value={email} onChange={(e) => setEmail(e.target.value)} className="field sm:w-72" /><Button type="submit" variant="secondary" disabled={pending}>Add student</Button>
    </form>
  );
}
