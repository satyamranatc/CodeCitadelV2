"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteClasswork, returnWork, saveClasswork, saveWork, unsubmitWork } from "@/server/actions/classes";
import type { CodeTask } from "@/lib/checks";
import { BLANK_TASK, CodeTaskFields } from "./checks";
import { PracticePicker } from "./homework-picker";
import { ActionButton, CodeInput, LinkFields, Modal, useAction } from "./client";
import { Button, Check, Field } from "./ui";

type Links = { label: string; url: string }[];
export interface WorkValues { classworkId?: string; type: "assignment" | "material"; title: string; instructions: string; topic: string; links: Links; points: number | null; dueAt: string; allowLate: boolean; status: "draft" | "published"; code: CodeTask | null; /** Null unless this is homework from Practice. */ practice: string[] | null }
const BLANK: WorkValues = { type: "assignment", title: "", instructions: "", topic: "", links: [], points: 100, dueAt: "", allowLate: true, status: "published", code: null, practice: null };

export function ClassworkEditor({ classId, topics, value, homework, notes, trigger }: { classId: string; topics: string[]; /** Study material is the admin's to add. */ notes?: boolean; value?: WorkValues; /** Opens ready to pick questions from Practice. */ homework?: boolean; trigger: React.ReactNode }) {
  const { pending, run } = useAction(); const router = useRouter();
  const [w, setW] = useState(value ?? (homework ? { ...BLANK, practice: [] } : BLANK));
  const set = (p: Partial<WorkValues>) => setW((x) => ({ ...x, ...p }));
  return (
    <Modal wide title={value ? "Edit classwork" : homework ? "Give homework" : "Add classwork"} trigger={trigger}>{(close) => {
      const save = (status: WorkValues["status"]) => run(() => saveClasswork({ id: classId, ...w, practice: w.practice ?? [], status }), () => { close(); if (!value) setW(homework ? { ...BLANK, practice: [] } : BLANK); router.refresh(); });
      return (
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save("published"); }}>
          {!homework && <fieldset className="flex flex-wrap gap-x-6"><legend className="sr-only">Type</legend>{([["Assignment", "assignment", ""], ["Homework from Practice", "assignment", "practice"], ["Coding problem", "assignment", "code"], ["Study material", "material", ""]] as const).filter(([, type]) => notes || type !== "material").map(([label, type, how]) => <label key={label} className="flex min-h-11 items-center gap-2 font-medium"><input type="radio" name="type" className="size-4.5 accent-brand" checked={w.type === type && (w.practice ? "practice" : w.code ? "code" : "") === how} onChange={() => set({ type, code: how === "code" ? (w.code ?? BLANK_TASK) : null, practice: how === "practice" ? (w.practice ?? []) : null })} />{label}</label>)}</fieldset>}
          <Field label="Title"><input className="field" required maxLength={200} value={w.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <Field label="Instructions (optional)"><textarea className="field" rows={5} maxLength={10000} value={w.instructions} onChange={(e) => set({ instructions: e.target.value })} /></Field>
          {w.practice && <PracticePicker value={w.practice} onChange={(practice) => set({ practice })} />}
          {w.code && <CodeTaskFields value={w.code} onChange={(code) => set({ code })} title={w.title} instructions={w.instructions} onDraft={(instructions) => set({ instructions })} />}
          <LinkFields value={w.links} onChange={(links) => set({ links })} />
          <Field label="Topic (optional)" hint="Groups classwork on the page."><input className="field" list="topics" maxLength={80} value={w.topic} onChange={(e) => set({ topic: e.target.value })} /></Field>
          <datalist id="topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
          {w.type === "assignment" && <><div className="grid grid-cols-1 gap-5 sm:grid-cols-2"><Field label="Points" hint={w.practice ? "Shared out between the questions." : w.code ? "Shared out between the tests." : "Leave empty if it isn't graded."}><input className="field" type="number" min={1} max={1000} value={w.points ?? ""} onChange={(e) => set({ points: e.target.value ? Number(e.target.value) : null })} /></Field><Field label="Due (optional)" hint="India time."><input className="field" type="datetime-local" value={w.dueAt} onChange={(e) => set({ dueAt: e.target.value })} /></Field></div><Check label="Accept late work" hint="Late submissions are marked as late." checked={w.allowLate} onChange={(e) => set({ allowLate: e.target.checked })} /></>}
          <div className="flex justify-end gap-2"><Button variant="secondary" disabled={pending || w.practice?.length === 0} onClick={() => save("draft")}>Save draft</Button><Button type="submit" disabled={pending || w.practice?.length === 0}>{homework ? "Give homework" : "Publish"}</Button></div>
        </form>
      );
    }}</Modal>
  );
}
export const DeleteClasswork = ({ classId, id }: { classId: string; id: string }) => <ActionButton variant="danger" size="sm" goTo={`/classes/${classId}/classwork`} action={() => deleteClasswork({ id: classId, classworkId: id })} confirm={{ title: "Delete this classwork?", body: "It disappears for the whole class. This can't be undone.", cta: "Delete" }}>Delete</ActionButton>;

export function YourWork({ classId, workId, status, text: t0, links: l0, locked }: { classId: string; workId: string; status: string; text: string; links: Links; locked: boolean }) {
  const { pending, run } = useAction(); const [text, setText] = useState(t0), [links, setLinks] = useState(l0);
  const save = (turnIn: boolean) => run(() => saveWork({ id: classId, classworkId: workId, text, links: links.filter((l) => l.url.trim()), turnIn }));
  if (status === "turned_in") return <div className="space-y-4">{text && <pre className="code-block max-h-96 overflow-y-auto">{text}</pre>}<ul>{links.map((l) => <li key={l.url}><a className="break-all text-brand-strong underline" href={l.url} target="_blank" rel="noreferrer">{l.label || l.url}</a></li>)}</ul><Button variant="secondary" disabled={pending} onClick={() => run(() => unsubmitWork({ id: classId, classworkId: workId }))}>Unsubmit to edit</Button></div>;
  if (locked) return <p className="text-muted">The due date has passed and late work isn&rsquo;t accepted.</p>;
  return (
    <div className="space-y-4">
      <Field label="Your answer or code"><CodeInput value={text} onChange={setText} maxLength={50000} /></Field><LinkFields value={links} onChange={setLinks} />
      <div className="flex flex-wrap gap-2"><Button disabled={pending} onClick={() => save(true)}>{status === "returned" ? "Turn in again" : "Turn in"}</Button><Button variant="secondary" disabled={pending} onClick={() => save(false)}>Save draft</Button></div>
    </div>
  );
}
export function GradeForm({ classId, workId, studentId, points, grade, feedback }: { classId: string; workId: string; studentId: string; points: number | null; grade: number | null; feedback: string }) {
  const { pending, run } = useAction();
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), g = String(f.get("grade") ?? ""); run(() => returnWork({ id: classId, classworkId: workId, studentId, grade: g === "" ? null : Number(g), feedback: String(f.get("feedback")) })); }}>
      {points !== null && <Field label={`Marks out of ${points}`}><input name="grade" type="number" min={0} max={points} step="any" defaultValue={grade ?? ""} className="field max-w-32" /></Field>}
      <Field label="Feedback"><textarea name="feedback" rows={4} maxLength={4000} defaultValue={feedback} className="field" /></Field><Button type="submit" disabled={pending}>Return to student</Button>
    </form>
  );
}
