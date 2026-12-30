"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { IdeaView } from "@/server/projects";
import { deleteIdea, draftIdea, dropBuild, finishBuild, saveIdea, startBuild, tickStep } from "@/server/actions/projects";
import { ActionButton, Modal, useAction, useInstant } from "./client";
import { Check as CheckMark, Plus, Sparkle, X } from "./icons";
import { Button, cx, Field, LinkButton, Meter, Panel } from "./ui";

type Form = Omit<IdeaView, "id" | "by" | "canEdit" | "published">;
const BLANK: Form = { subject: "", title: "", summary: "", level: 1, days: 3, steps: ["", "", ""], skills: [], links: [] };
const LEVELS = [[1, "Beginner"], [2, "Medium"], [3, "Advanced"]] as const;

/** Adds an idea, or changes one. Nothing reaches students until Publish is pressed. */
export function IdeaForm({ idea, subjects, hasAi, children }: { idea?: IdeaView; subjects: string[]; hasAi: boolean; children: ReactNode }) {
  const router = useRouter(), { pending, run } = useAction(), [open, setOpen] = useState(false), [f, setF] = useState<Form>(BLANK), [skills, setSkills] = useState(""), [busy, setBusy] = useState(false);
  const set = (d: Partial<Form>) => setF((x) => ({ ...x, ...d })), step = (i: number, v: string) => set({ steps: f.steps.map((s, n) => (n === i ? v : s)) });
  const show = (o: boolean) => { if (o) { const from = idea ?? BLANK; setF({ ...from, steps: [...from.steps], links: [...from.links] }); setSkills(from.skills.join(", ")); } setOpen(o); };
  const save = (published: boolean) => run(() => saveIdea({ id: idea?.id, subject: f.subject, title: f.title, summary: f.summary, level: f.level, days: f.days, steps: f.steps, skills: skills.split(","), links: f.links.filter((l) => l.url.trim()), published }), (d) => { setOpen(false); if (!idea && d) router.push(`/projects/${d.id}`); });
  return (
    <Modal wide title={idea ? "Change this idea" : "Add a project idea"} open={open} onOpenChange={show} trigger={children}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save(true); }}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Subject" hint="Pick one, or type a new one."><input className="field" list="idea-subjects" required maxLength={60} value={f.subject} onChange={(e) => set({ subject: e.target.value })} /><datalist id="idea-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist></Field>
          <fieldset><legend className="mb-1.5 font-medium">Level</legend><div className="flex rounded-xl bg-sunken p-1">{LEVELS.map(([n, name]) => <button key={n} type="button" aria-pressed={f.level === n} onClick={() => set({ level: n })} className={cx("min-h-10 flex-1 rounded-lg px-2 font-medium transition-colors", f.level === n ? "bg-surface shadow-sm" : "text-muted hover:text-ink")}>{name}</button>)}</div></fieldset>
        </div>
        <Field label="Project name"><input className="field" required maxLength={100} value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Mess menu planner" /></Field>
        {hasAi && <div className="flex flex-wrap items-center gap-3 rounded-xl bg-brand-soft p-3.5"><p className="min-w-48 flex-1">Fill in the subject, and a name if you have one. AI writes the rest for you to change.</p><Button size="sm" variant="secondary" disabled={busy || !f.subject.trim()} onClick={async () => { setBusy(true); await new Promise<void>((done) => { run(async () => { const r = await draftIdea({ subject: f.subject, about: [f.title, f.summary].filter(Boolean).join(". ").slice(0, 300), level: f.level }); done(); return r; }, (d) => { if (d) { setF((x) => ({ ...x, title: x.title.trim() || d.title, summary: d.summary, days: d.days, steps: d.steps })); setSkills(d.skills.join(", ")); } }); }); setBusy(false); }}><Sparkle />{busy ? "Writing" : "Draft with AI"}</Button></div>}
        <Field label="What it is and who it helps"><textarea className="field" rows={3} required maxLength={600} value={f.summary} onChange={(e) => set({ summary: e.target.value })} /></Field>
        <fieldset><legend className="font-medium">Steps</legend><p className="mb-2.5 text-sm text-muted">Students tick these off as they build.</p>
          <ol className="space-y-2">{f.steps.map((s, i) => <li key={i} className="flex items-center gap-2"><span aria-hidden className="num w-5 shrink-0 text-right text-muted">{i + 1}</span><input className="field" aria-label={`Step ${i + 1}`} maxLength={200} value={s} onChange={(e) => step(i, e.target.value)} /><button type="button" aria-label={`Remove step ${i + 1}`} onClick={() => set({ steps: f.steps.filter((_, n) => n !== i) })} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink"><X className="size-4" /></button></li>)}</ol>
          {f.steps.length < 12 && <Button variant="quiet" size="sm" className="mt-2" onClick={() => set({ steps: [...f.steps, ""] })}><Plus />Add a step</Button>}</fieldset>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_9rem]"><Field label="Skills practised" hint="Put a comma between them."><input className="field" maxLength={280} value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Lists, functions, files" /></Field><Field label="Days"><input type="number" className="field num" required min={1} max={60} value={f.days || ""} onChange={(e) => set({ days: Number(e.target.value) })} /></Field></div>
        <fieldset><legend className="mb-1.5 font-medium">Helpful links</legend>
          <div className="space-y-2">{f.links.map((l, i) => { const at = (d: Partial<typeof l>) => set({ links: f.links.map((x, n) => (n === i ? { ...x, ...d } : x)) }); return <div key={i} className="flex items-center gap-2 max-sm:flex-wrap"><input className="field sm:max-w-52" aria-label={`Name of link ${i + 1}`} placeholder="Name" maxLength={120} value={l.label} onChange={(e) => at({ label: e.target.value })} /><input type="url" className="field min-w-0 flex-1" aria-label={`Address of link ${i + 1}`} placeholder="https://" value={l.url} onChange={(e) => at({ url: e.target.value })} /><button type="button" aria-label={`Remove link ${i + 1}`} onClick={() => set({ links: f.links.filter((_, n) => n !== i) })} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken"><X className="size-4" /></button></div>; })}</div>
          {f.links.length < 10 && <Button variant="quiet" size="sm" className="mt-1" onClick={() => set({ links: [...f.links, { label: "", url: "" }] })}><Plus />Add a link</Button>}</fieldset>
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-5"><Button variant="secondary" disabled={pending || busy} onClick={(e) => { if (e.currentTarget.form?.reportValidity()) save(false); }}>{idea?.published ? "Hide from students" : "Save as draft"}</Button><Button type="submit" disabled={pending || busy}>{idea?.published ? "Save changes" : "Publish"}</Button></div>
      </form>
    </Modal>
  );
}
export const DeleteIdea = ({ id, title }: { id: string; title: string }) => <ActionButton variant="secondary" action={deleteIdea.bind(null, { id })} goTo="/projects" confirm={{ title: "Delete this idea?", body: `“${title}” goes away for everyone, with the progress of students who are building it. This can’t be undone.`, cta: "Delete idea" }}>Delete</ActionButton>;

/** The steps of an idea. Once a student starts, each one can be ticked. */
export function Build({ id, steps, mine, isStudent }: { id: string; steps: string[]; mine: { done: number[]; link: string; finished: boolean } | null; isStudent: boolean }) {
  const { pending, run } = useAction(), [link, setLink] = useState(mine?.link ?? ""), [done, setDone] = useState(mine?.done ?? []), n = done.filter((s) => s < steps.length).length;
  return (
    <Panel className="overflow-hidden">
      <div className="flex min-h-16 items-center justify-between gap-4 px-5 py-3 sm:px-6"><h2 className="text-lg">Steps to build it</h2>{mine ? <span className="num text-muted" aria-live="polite">{n} of {steps.length} done</span> : isStudent && <ActionButton size="sm" action={startBuild.bind(null, { id })}>Start building</ActionButton>}</div>
      {mine && <Meter value={(n / Math.max(1, steps.length)) * 100} label={`${n} of ${steps.length} steps done`} />}
      <ol>{steps.map((s, i) => <li key={`${i}${s}`} className="border-t border-line">{mine ? <Tick id={id} i={i} text={s} on={mine.done.includes(i)} onChange={(on) => setDone((d) => (on ? [...new Set([...d, i])] : d.filter((x) => x !== i)))} /> : <p className="flex gap-4 px-5 py-3.5 sm:px-6"><span className="num w-5 shrink-0 text-right font-semibold text-brand-strong">{i + 1}</span>{s}</p>}</li>)}</ol>
      {mine && <form className="border-t border-line bg-sunken/60 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); run(() => finishBuild({ id, link: link.trim(), finished: true })); }}>
        <Field label={mine.finished ? "You finished this one" : "Finished?"} hint="A GitHub or live page link. Only teachers see it."><input type="url" className="field" maxLength={300} placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} /></Field>
        <div className="mt-4 flex flex-wrap gap-2"><Button type="submit" disabled={pending}>{mine.finished ? "Update link" : "Mark as finished"}</Button>{mine.finished ? <LinkButton variant="secondary" href="/community?write=built">Show it in the community</LinkButton> : <ActionButton variant="quiet" action={dropBuild.bind(null, { id })} confirm={{ title: "Stop building this?", body: "Your ticks for this project are removed. You can start again any time.", cta: "Stop building" }}>Stop building</ActionButton>}</div>
      </form>}
    </Panel>
  );
}
function Tick({ id, i, text, on, onChange }: { id: string; i: number; text: string; on: boolean; onChange: (on: boolean) => void }) {
  const [now, change] = useInstant(on, async (next) => { const r = await tickStep({ id, step: i, on: next }); if (!r.ok) onChange(!next); return r; });
  return <button type="button" role="checkbox" aria-checked={now} onClick={() => { onChange(!now); change(!now); }} className="flex min-h-13 w-full items-start gap-4 px-5 py-3.5 text-left transition-colors hover:bg-sunken sm:px-6"><span aria-hidden className={cx("mt-0.5 grid size-5.5 shrink-0 place-items-center rounded-md border-2 transition-colors", now ? "border-brand bg-brand text-on-brand" : "border-line-strong")}>{now && <CheckMark className="size-4" />}</span><span className={cx(now && "text-muted line-through decoration-line-strong")}>{text}</span></button>;
}
