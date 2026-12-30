"use client";
import { useState } from "react";
import { useAction } from "@/components/client";
import { Badge, Button, Field, List, Panel, type Tone } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { logAcademicIntervention, updateInterventionStatus } from "@/server/actions/management-ops";

export interface InterventionItem { id: string; category: "attendance" | "academics" | "assignments" | "engagement" | "mentoring"; status: "open" | "in_progress" | "resolved"; note: string; outcome: string; createdByName: string; createdAt: string; resolvedAt: string | null }
const ABOUT: Record<InterventionItem["category"], string> = { academics: "Marks in exams", attendance: "Attendance", assignments: "Homework", engagement: "Practice", mentoring: "A personal talk" };
const STATE: Record<InterventionItem["status"], [string, Tone]> = { open: ["To do", "danger"], in_progress: ["Going on", "warn"], resolved: ["Done", "brand"] };

/** What management noticed about a student, what was agreed, and how it ended. */
export function InterventionPanel({ studentId, defaultBatchId, initialItems }: { studentId: string; defaultBatchId?: string; initialItems: InterventionItem[] }) {
  const [items, setItems] = useState(initialItems), [category, setCategory] = useState<InterventionItem["category"]>("academics"), [note, setNote] = useState(""), [ending, setEnding] = useState(""), [outcome, setOutcome] = useState(""), { pending, run } = useAction();
  const add = () => run(() => logAcademicIntervention({ studentId, ...(defaultBatchId && { batchId: defaultBatchId }), category, note }), (saved) => { if (saved) setItems((all) => [saved as InterventionItem, ...all]); setNote(""); });
  const move = (id: string, status: InterventionItem["status"], how?: string) => run(() => updateInterventionStatus({ id, studentId, status, outcome: how }), (now) => { if (now) setItems((all) => all.map((x) => (x.id === id ? { ...x, status: now.status, outcome: now.outcome, resolvedAt: now.resolvedAt } : x))); setEnding(""); setOutcome(""); });
  return (
    <div className="space-y-5">
      <Panel className="p-5 sm:p-6"><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <Field label="What is it about?" className="sm:max-w-xs"><select value={category} onChange={(e) => setCategory(e.target.value as InterventionItem["category"])} className="field">{Object.entries(ABOUT).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></Field>
        <Field label="Note" hint="Only management and The Architect see this."><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} required minLength={5} maxLength={1000} placeholder="What did you notice, whom did you talk to, and what happens next?" className="field" /></Field>
        <Button type="submit" variant="secondary" disabled={pending || note.trim().length < 5}>Save the note</Button>
      </form></Panel>
      {items.length > 0 && <List>{items.map((x) => (
        <li key={x.id} className="space-y-3 border-t border-line p-5 first:border-0">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><p className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><Badge tone={STATE[x.status][1]}>{STATE[x.status][0]}</Badge><span className="font-medium">{ABOUT[x.category]}</span></p><p className="text-sm text-muted">{x.createdByName}, {fmtDateTime(x.createdAt)}</p></div>
          <p className="prose-text">{x.note}</p>
          {x.outcome && <p className="prose-text rounded-xl bg-sunken px-4 py-3"><span className="font-medium">How it ended: </span>{x.outcome}</p>}
          {x.status !== "resolved" && (ending === x.id ? <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); move(x.id, "resolved", outcome); }}><input value={outcome} onChange={(e) => setOutcome(e.target.value)} maxLength={600} aria-label="How did it end?" placeholder="How did it end? You can leave this empty." className="field min-w-0 flex-1 basis-60" /><Button type="submit" disabled={pending}>Mark as done</Button><Button variant="quiet" onClick={() => setEnding("")}>Cancel</Button></form>
            : <div className="-ml-3 flex flex-wrap gap-1">{x.status === "open" && <Button variant="quiet" disabled={pending} onClick={() => move(x.id, "in_progress")}>Work has started</Button>}<Button variant="quiet" disabled={pending} onClick={() => { setEnding(x.id); setOutcome(x.outcome); }}>It’s done</Button></div>)}
        </li>
      ))}</List>}
    </div>
  );
}
