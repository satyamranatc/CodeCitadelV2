"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { plural } from "@/lib/format";
import { DEFAULT_CRITERIA, NOTEBOOK_SHELVES, NOTEBOOK_TEMPLATES, topicParts, type NotebookConfig, type NotebookShelf, type NotebookTemplate } from "@/lib/notebook-templates";
import { saveClasswork } from "@/server/actions/classes";
import { LinkFields, Modal, useAction } from "./client";
import { ArrowLeft, X } from "./icons";
import { PageEditor, PaperPicker } from "./notebook-paper";
import { RoadArt } from "./roadmap-art";
import { Button, Check, cx, Field } from "./ui";

export interface NotebookWorkValues {
  classworkId?: string; title: string; instructions: string; topic: string; links: { label: string; url: string }[]; points: number | null; dueAt: string; allowLate: boolean; status: "draft" | "published"; notebook: NotebookConfig;
}
/** A chapter of this class's own syllabus, ready to become a notebook. */
export interface SyllabusChapter { title: string; topics: string[] }

const BLANK: NotebookWorkValues = { title: "", instructions: "", topic: "", links: [], points: 50, dueAt: "", allowLate: true, status: "published", notebook: { topics: [], criteria: DEFAULT_CRITERIA, templateId: "", theme: "cream" } };
const fromTemplate = (t: NotebookTemplate): NotebookWorkValues => ({ ...BLANK, title: t.title, instructions: t.instructions.startsWith("<") ? t.instructions : `<p>${t.instructions}</p>`, topic: NOTEBOOK_SHELVES[t.shelf][0], points: t.points, notebook: { topics: t.topics, criteria: t.criteria, templateId: t.id, theme: t.theme } });
const fromChapter = (c: SyllabusChapter): NotebookWorkValues => ({ ...BLANK, title: `${c.title}: my notes`.slice(0, 200), instructions: "<p>Explain each topic in your own words, with one small example you made yourself.</p>", topic: c.title.slice(0, 80), notebook: { ...BLANK.notebook, topics: c.topics.slice(0, 25).map((t) => t.replace(/`/g, "").slice(0, 240)) } });
const time = (min: number) => (min < 60 ? `${min} minutes` : min < 120 ? "about an hour" : `about ${Math.round(min / 60)} hours`);

const Card = ({ art, title, about, end, onClick }: { art: ReactNode; title: string; about: string; end: string; onClick: () => void }) => (
  <li><button type="button" onClick={onClick} className="group flex h-full w-full items-start gap-4 rounded-2xl border border-line bg-surface p-4 text-left transition-colors hover:border-brand">
    <span aria-hidden className="size-14 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-1 [&>svg]:size-full">{art}</span>
    <span className="min-w-0"><span className="block font-semibold group-hover:text-brand-strong">{title}</span><span className="mt-0.5 block text-sm text-muted">{about}</span><span className="num mt-2 block text-sm text-muted">{end}</span></span>
  </button></li>
);

function Gallery({ chapters, onPick }: { chapters: SyllabusChapter[]; onPick: (w: NotebookWorkValues) => void }) {
  const [shelf, setShelf] = useState<NotebookShelf | "all" | "syllabus">(chapters.length ? "syllabus" : "all"), [find, setFind] = useState("");
  const words = find.toLowerCase().split(/\s+/).filter(Boolean), has = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  // Searching looks on every shelf, whichever one is open.
  const list = NOTEBOOK_TEMPLATES.filter((t) => (words.length ? has([t.title, t.about, NOTEBOOK_SHELVES[t.shelf][0], ...t.topics].join(" ")) : shelf === "all" || t.shelf === shelf));
  const own = words.length ? chapters.filter((c) => has([c.title, ...c.topics].join(" "))) : shelf === "syllabus" ? chapters : [];
  const shelves: [typeof shelf, string][] = [...(chapters.length ? [["syllabus", "Your syllabus"] satisfies [string, string]] : []) as [typeof shelf, string][], ["all", "All"], ...(Object.keys(NOTEBOOK_SHELVES) as NotebookShelf[]).map((k): [typeof shelf, string] => [k, NOTEBOOK_SHELVES[k][0]])];
  return (
    <div>
      <p className="-mt-2 mb-5 text-muted">Pick one and change anything you like. Students write it in their own words, and AI gives you a first look at each one.</p>
      <div className="flex flex-wrap gap-3"><input type="search" className="field min-w-0 flex-1 basis-56" aria-label="Search templates" placeholder="Search, like joins or resume" value={find} onChange={(e) => setFind(e.target.value)} /><Button variant="secondary" onClick={() => onPick(BLANK)}>Start with a blank page</Button></div>
      {!words.length && <div role="group" aria-label="Subject" className="my-5 flex gap-1 overflow-x-auto rounded-xl bg-sunken p-1 [scrollbar-width:none]">{shelves.map(([k, label]) => <button key={k} type="button" aria-pressed={k === shelf} onClick={() => setShelf(k)} className={cx("min-h-10 shrink-0 rounded-lg px-3.5 font-medium whitespace-nowrap transition-colors", k === shelf ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>{label}</button>)}</div>}
      <ul className={cx("grid grid-cols-1 gap-3 sm:grid-cols-2", words.length > 0 && "mt-5")}>
        {own.map((c, i) => <Card key={`${i}${c.title}`} art={<span className="num grid size-full place-items-center rounded-2xl bg-brand-soft text-xl font-semibold text-brand-strong">{chapters.indexOf(c) + 1}</span>} title={c.title} about={c.topics.slice(0, 3).join(", ").replace(/`/g, "")} end={`From your syllabus. ${plural(c.topics.length, "topic")}`} onClick={() => onPick(fromChapter(c))} />)}
        {list.map((t) => <Card key={t.id} art={<RoadArt name={NOTEBOOK_SHELVES[t.shelf][1]} />} title={t.title} about={t.about} end={`${plural(t.topics.length, "topic")}, ${time(t.minutes)}`} onClick={() => onPick(fromTemplate(t))} />)}
      </ul>
      {!own.length && !list.length && <p className="py-10 text-center text-muted">No template has those words. Start with a blank page, it only needs a title.</p>}
    </div>
  );
}

/** Lines a teacher can change, remove or add to. Enter adds the next one. */
function Lines({ label, hint, add, value, most, long, onChange }: { label: string; hint: string; add: string; value: string[]; most: number; long: number; onChange: (v: string[]) => void }) {
  const [next, setNext] = useState("");
  const put = () => { const x = next.trim(); if (!x) return; onChange([...value, x]); setNext(""); };
  return (
    <fieldset><legend className="font-medium">{label}</legend><p className="mb-2 text-sm text-muted">{hint}</p>
      {value.length > 0 && <ol className="mb-2 divide-y divide-line rounded-xl border border-line">{value.map((x, i) => <li key={i} className="flex items-center gap-1 pl-4"><span className="num w-6 shrink-0 text-sm text-muted">{i + 1}</span><input aria-label={`${label} ${i + 1}`} maxLength={long} className="min-h-11 min-w-0 flex-1 bg-transparent outline-none focus-visible:text-brand-strong" value={x} onChange={(e) => onChange(value.map((y, j) => (j === i ? e.target.value : y)))} /><button type="button" aria-label={`Remove ${topicParts(x).name}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink"><X className="size-4" /></button></li>)}</ol>}
      {value.length < most && <div className="flex gap-2"><input className="field flex-1" aria-label={add} placeholder={add} maxLength={long} value={next} onChange={(e) => setNext(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); put(); } }} /><Button variant="secondary" onClick={put}>Add</Button></div>}
    </fieldset>
  );
}

/** Choose a template, then make it yours. */
export function NotebookAssignmentModal({ classId, topics, value, trigger, chapters = [] }: { classId: string; topics: string[]; value?: NotebookWorkValues; trigger: ReactNode; chapters?: SyllabusChapter[] }) {
  const { pending, run } = useAction(), router = useRouter();
  const [w, setW] = useState<NotebookWorkValues | null>(value ?? null);
  const set = (p: Partial<NotebookWorkValues>) => setW((x) => x && { ...x, ...p }), book = (p: Partial<NotebookConfig>) => setW((x) => x && { ...x, notebook: { ...x.notebook, ...p } });
  return (
    <Modal wide title={value ? "Edit notebook" : w ? "New notebook" : "Choose a notebook"} trigger={trigger}>{(close) => {
      if (!w) return <Gallery chapters={chapters} onPick={setW} />;
      const save = (status: "draft" | "published") => {
        if (!w.title.trim()) return void toast.error("Give it a title first.");
        const keep = (list: string[]) => list.map((x) => x.trim()).filter(Boolean);
        run(() => saveClasswork({ id: classId, classworkId: w.classworkId, type: "assignment", title: w.title, instructions: w.instructions, topic: w.topic, links: w.links.filter((l) => l.url.trim()), points: w.points, dueAt: w.dueAt, allowLate: w.allowLate, status, practice: [], code: null, notebook: { topics: keep(w.notebook.topics), criteria: keep(w.notebook.criteria).length ? keep(w.notebook.criteria) : DEFAULT_CRITERIA, templateId: w.notebook.templateId ?? "", theme: w.notebook.theme ?? "cream" } }),
          () => { close(); if (!value) setW(null); router.refresh(); });
      };
      return (
        <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); save("published"); }}>
          {!value && <Button variant="quiet" size="sm" className="-mt-3 -ml-3" onClick={() => setW(null)}><ArrowLeft aria-hidden />All templates</Button>}
          <Field label="Title"><input className="field" required maxLength={200} value={w.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <div><p className="mb-1.5 font-medium">What to do</p><PageEditor html={w.instructions} onChange={(instructions) => set({ instructions })} label="What to do" placeholder="Tell students what to write about, and how" /></div>
          <Lines label="Topics" hint="Each one becomes a heading in the notebook. Write a name, a colon, then what to cover." add="Loops: for, while and break" value={w.notebook.topics} most={25} long={240} onChange={(t) => book({ topics: t })} />
          <Lines label="What you mark on" hint="AI looks at each of these first. The final marks are always yours." add="Has a drawing or a table" value={w.notebook.criteria} most={12} long={200} onChange={(criteria) => book({ criteria })} />
          <div><p className="mb-2 font-medium">Paper</p><PaperPicker value={w.notebook.theme ?? "cream"} onChange={(theme) => book({ theme })} /></div>
          <LinkFields value={w.links} onChange={(links) => set({ links })} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Group (optional)"><input className="field" list="nb-topics" maxLength={80} value={w.topic} onChange={(e) => set({ topic: e.target.value })} /><datalist id="nb-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist></Field>
            <Field label="Points"><input className="field" type="number" min={1} max={1000} value={w.points ?? ""} onChange={(e) => set({ points: e.target.value ? Number(e.target.value) : null })} /></Field>
            <Field label="Due (optional)" hint="India time."><input className="field" type="datetime-local" value={w.dueAt} onChange={(e) => set({ dueAt: e.target.value })} /></Field>
          </div>
          <Check label="Accept late work" hint="It is marked as late." checked={w.allowLate} onChange={(e) => set({ allowLate: e.target.checked })} />
          <div className="flex flex-wrap justify-end gap-2"><Button variant="secondary" disabled={pending} onClick={() => save("draft")}>Save as draft</Button><Button type="submit" disabled={pending}>{value && value.status === "published" ? "Save changes" : "Give to class"}</Button></div>
        </form>
      );
    }}</Modal>
  );
}
