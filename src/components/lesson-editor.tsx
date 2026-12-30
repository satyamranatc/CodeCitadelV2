"use client";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { NOTES_MAX, pageOfNotes, videoOf } from "@/lib/courses";
import type { ArtName } from "@/lib/roadmaps";
import { shrink } from "@/lib/shrink";
import { addPicture, draftNotes, saveLesson } from "@/server/actions/courses";
import { LinkFields, useAction } from "./client";
import { CoursePlayer } from "./course-player";
import { ImagePlus, Sparkle } from "./icons";
import { NotesBody } from "./notes-body";
import { Button, cx, Empty, Field, LinkButton } from "./ui";

interface Lesson { id: string; section: string; title: string; video: string; notes: string; links: { label: string; url: string }[] }
/** What each button puts in. The bar is where the cursor goes. */
const PUT: [name: string, text: string][] = [
  ["Heading", "## |"], ["List", "- |\n- "], ["Steps", "1. |\n2. "], ["Table", "| What | Why |\n| --- | --- |\n| | | |"], ["Code", "```bash\n|\n```"],
  ["Diagram", "```diagram\nYou -> GitHub: push|\nGitHub -> Your friend: pull\n```"], ["Picture this", "> Picture this: |"], ["Remember", "> Remember: |"], ["Careful", "> Careful: |"], ["Question", "? |\n= The answer"],
];

/** Writing a lesson, with the page a student will see beside it. */
export function LessonEditor({ course, art, lesson, sections, hasAi }: { course: string; art: ArtName; lesson: Lesson; sections: string[]; hasAi: boolean }) {
  const { pending, run } = useAction(), [f, setF] = useState(lesson), [video, setVideo] = useState(lesson.video && `https://youtu.be/${lesson.video}`), [saved, setSaved] = useState(JSON.stringify([lesson, lesson.video])), [busy, setBusy] = useState<"" | "ai" | "pic">(""), [tab, setTab] = useState<"write" | "page">("write");
  const area = useRef<HTMLTextAreaElement>(null), file = useRef<HTMLInputElement>(null), set = (d: Partial<Lesson>) => setF((x) => ({ ...x, ...d })), id = videoOf(video) ?? "", dirty = JSON.stringify([f, id]) !== saved, later = useDeferredValue(f.notes), blocks = pageOfNotes(later);
  useEffect(() => { if (!dirty) return; const stay = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", stay); return () => window.removeEventListener("beforeunload", stay); }, [dirty]);

  /** Goes in on a line of its own, and can be taken back with Undo. */
  function put(text: string) {
    const el = area.current; if (!el) return;
    el.focus(); const at = el.selectionEnd, before = el.value.slice(0, at), gap = !before || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n", all = gap + text, bar = all.indexOf("|");
    const clean = /^\| What/.test(text) ? all : all.replace("|", ""), stop = /^\| What/.test(text) || bar < 0 ? clean.length : bar;
    el.setSelectionRange(at, at);
    if (!document.execCommand("insertText", false, clean)) set({ notes: before + clean + el.value.slice(at) });
    el.setSelectionRange(at + stop, at + stop);
  }
  async function picture(chosen?: File) {
    if (!chosen) return;
    setBusy("pic");
    try { const p = await shrink(chosen), r = await addPicture({ id: course, data: p.data }); if (r.ok) put(`![Say what it shows](picture:${r.data!.id})`); else toast.error(r.message); } catch { toast.error("That picture couldn’t be opened. Try a JPEG or PNG."); }
    setBusy(""); if (file.current) file.current.value = "";
  }
  const write = () => { setBusy("ai"); run(async () => { const r = await draftNotes({ id: course, title: f.title, about: f.notes.slice(0, 3000) }).finally(() => setBusy("")); return r; }, (d) => { if (d) { const old = f.notes; set({ notes: d.notes }); toast.success("Draft ready. Read it and change what you like.", old.trim() ? { action: { label: "Undo", onClick: () => set({ notes: old }) } } : undefined); } }); };
  const save = () => run(() => saveLesson({ id: course, lesson: lesson.id, title: f.title, section: f.section, video, notes: f.notes, links: f.links.filter((l) => l.url.trim()) }), () => setSaved(JSON.stringify([f, id])));
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} onKeyDown={(e) => { if (e.key === "s" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (dirty && !pending) save(); } }}>
      <div className="sticky top-0 z-20 -mx-4 mb-5 flex flex-wrap items-center justify-between gap-3 bg-bg/95 px-4 py-3 sm:-mx-1 sm:px-1"><h1 className="min-w-0 flex-1 truncate text-xl sm:text-2xl">{f.title || "Lesson"}</h1><span className="text-sm text-muted" aria-live="polite">{pending ? "Saving" : dirty ? "Not saved yet" : "Saved"}</span><LinkButton variant="secondary" href={`/learn/${course}/${lesson.id}`}>View</LinkButton><Button type="submit" disabled={pending || !dirty}>Save</Button></div>
      <div role="group" aria-label="Show" className="mb-4 flex rounded-xl bg-sunken p-1 xl:hidden">{([["write", "Write"], ["page", "What students see"]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={cx("min-h-11 flex-1 rounded-lg font-medium", tab === k ? "bg-surface shadow-sm" : "text-muted")}>{n}</button>)}</div>
      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-2">
        <div className={cx("space-y-5", tab !== "write" && "max-xl:hidden")}>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2"><Field label="Name"><input className="field" required maxLength={120} value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field><Field label="Section"><input className="field" list="lesson-sections" maxLength={80} value={f.section} onChange={(e) => set({ section: e.target.value })} /><datalist id="lesson-sections">{sections.filter(Boolean).map((s) => <option key={s} value={s} />)}</datalist></Field></div>
          <Field label="YouTube link" hint={video && !id ? <span className="text-danger">This isn’t a YouTube video link. Use Share, then Copy link.</span> : "Leave it empty for a lesson that is only to read."}><input className="field" maxLength={300} value={video} onChange={(e) => setVideo(e.target.value)} placeholder="https://youtu.be/…" /></Field>
          <div>
            <div className="mb-1.5 flex items-end justify-between gap-3"><label htmlFor="lesson-notes" className="font-medium">Notes</label>{hasAi && <Button variant="quiet" size="sm" disabled={busy !== "" || !f.title.trim()} onClick={write}><Sparkle aria-hidden />{busy === "ai" ? "Writing, about 20 seconds" : f.notes.trim() ? "Rewrite with AI" : "Draft with AI"}</Button>}</div>
            <div className="overflow-hidden rounded-xl border border-line-strong bg-surface focus-within:border-brand">
              <div role="group" aria-label="Add to the notes" className="flex flex-wrap gap-0.5 border-b border-line bg-sunken/60 p-1.5">{PUT.map(([n, t]) => <button key={n} type="button" onClick={() => put(t)} className="min-h-9 rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-surface hover:text-ink pointer-coarse:min-h-11">{n}</button>)}<button type="button" disabled={busy !== ""} onClick={() => file.current?.click()} className="flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-surface hover:text-ink pointer-coarse:min-h-11"><ImagePlus aria-hidden className="size-4.5" />{busy === "pic" ? "Adding" : "Picture"}</button><input ref={file} type="file" accept="image/*" hidden onChange={(e) => void picture(e.target.files?.[0])} /></div>
              <textarea id="lesson-notes" ref={area} rows={22} maxLength={NOTES_MAX} value={f.notes} onChange={(e) => set({ notes: e.target.value })} onPaste={(e) => { const img = [...e.clipboardData.files].find((x) => x.type.startsWith("image/")); if (img) { e.preventDefault(); void picture(img); } }} placeholder={"Write like you talk in class. The buttons above add headings, diagrams and questions.\n\nYou can paste a screenshot here too."} className="block min-h-96 w-full resize-y bg-transparent p-4 font-mono text-[0.9375rem] leading-relaxed outline-none" />
            </div>
          </div>
          <fieldset><legend className="mb-2 font-medium">Helpful links</legend><LinkFields value={f.links} onChange={(links) => set({ links })} /></fieldset>
        </div>
        <section aria-label="What students see" className={cx("min-w-0 overflow-hidden rounded-2xl border border-line bg-surface p-4 sm:p-7 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:overflow-y-auto", tab !== "page" && "max-xl:hidden")}>
          {id && <div className="mb-6"><CoursePlayer key={id} video={id} title={f.title} /></div>}
          {blocks.length ? <NotesBody blocks={blocks} art={art} flush /> : !id && <Empty title="Nothing here yet">Add a video or write some notes, and you will see the lesson here.</Empty>}
        </section>
      </div>
    </form>
  );
}
