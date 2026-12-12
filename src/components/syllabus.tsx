"use client";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveLecture } from "@/server/actions/classes";
import { setProgress, submitSyllabusAssignment } from "@/server/actions/syllabus";
import { CodeInput, Modal, useAction } from "./client";
import { Button, cx, Field } from "./ui";

export function Tick({ classId, kind, item, done, label }: { classId: string; kind: "step" | "lecture" | "task"; item: string; done: boolean; label: string }) {
  const [on, setOn] = useOptimistic(done); const [, start] = useTransition();
  return <label className="-mx-2 flex gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-sunken"><input type="checkbox" checked={on} className="mt-0.5 size-5 shrink-0 accent-brand" onChange={(e) => { const v = e.target.checked; start(async () => { setOn(v); const r = await setProgress({ id: classId, kind, item, done: v }); if (!r.ok) toast.error(r.message); }); }} /><span className={cx(on && "text-muted")}>{label}</span></label>;
}
export function SubmitPractice({ classId, code, again }: { classId: string; code: string; again: boolean }) {
  const { pending, run } = useAction(); const [answerText, setText] = useState(""), [link, setLink] = useState("");
  return (
    <Modal wide title="Submit practice assignment" trigger={<Button size="sm" variant="secondary">{again ? "Submit again" : "Submit answer"}</Button>}>{(close) => (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => submitSyllabusAssignment({ id: classId, code, answerText, link }), close); }}><Field label="Your code or answer"><CodeInput value={answerText} onChange={setText} maxLength={50000} className="min-h-72" /></Field><Field label="Project link (optional)"><input className="field" type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" /></Field><Button type="submit" disabled={pending}>Submit for review</Button></form>
    )}</Modal>
  );
}
export interface LectureValues { lectureId?: string; title: string; description: string; moduleTitle: string; youtubeUrl: string; notesUrl: string }
export function LectureEditor({ classId, modules, value }: { classId: string; modules: string[]; value?: LectureValues }) {
  const { pending, run } = useAction();
  return (
    <Modal title={value ? "Edit lecture" : "Add a lecture"} trigger={value ? <Button size="sm" variant="quiet">Edit</Button> : <Button variant="secondary">Add lecture</Button>}>{(close) => (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); run(() => saveLecture({ id: classId, lectureId: value?.lectureId, ...f }), close); }}>
        <Field label="Title"><input name="title" required maxLength={200} defaultValue={value?.title} className="field" /></Field><Field label="YouTube link (optional)"><input name="youtubeUrl" type="url" defaultValue={value?.youtubeUrl} className="field" /></Field><Field label="Notes link (optional)"><input name="notesUrl" type="url" defaultValue={value?.notesUrl} className="field" /></Field>
        <Field label="Module (optional)"><select name="moduleTitle" defaultValue={value?.moduleTitle} className="field"><option value="">None</option>{[...new Set([...modules, value?.moduleTitle].filter(Boolean))].map((m) => <option key={m}>{m}</option>)}</select></Field><Field label="Description (optional)"><textarea name="description" rows={3} defaultValue={value?.description} className="field" /></Field><Button type="submit" disabled={pending}>Save lecture</Button>
      </form>
    )}</Modal>
  );
}
