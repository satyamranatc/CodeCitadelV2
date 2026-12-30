"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { clock, COURSE_ART, COURSE_LEVELS } from "@/lib/courses";
import type { ArtName } from "@/lib/roadmaps";
import type { LessonRow, LessonView } from "@/server/courses";
import { addLessons, deleteCourse, deleteLesson, keepPlace, markLesson, moveLesson, publishCourse, saveCourse, setLength } from "@/server/actions/courses";
import { ActionButton, Modal, useAction } from "./client";
import { CoursePlayer } from "./course-player";
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, Plus, Play, X } from "./icons";
import Link from "./link";
import { RoadArt } from "./roadmap-art";
import { Sparks } from "./sparks";
import { Button, cx, Empty, Field, LinkButton, Meter, Panel } from "./ui";

/* ---- Watching ---- */
type Sections = { name: string; items: LessonRow[] }[];
/** The lessons of a course, with a tick on those that are done. `here` is the one that is open. */
export function Lessons({ course, sections, done, here, tight, just }: { course: string; sections: Sections; done: string[]; here?: string; tight?: boolean; /** The lesson that was ticked a moment ago. */ just?: string }) {
  const all = sections.flatMap((s) => s.items);
  return <>{sections.map((s, k) => { const n = s.items.filter((l) => done.includes(l.id)).length; return (
    <div key={s.name || k} className={cx(k > 0 && "border-t border-line")}>
      {(s.name || sections.length > 1) && <div className={cx("flex items-baseline justify-between gap-4 bg-sunken/60", tight ? "px-4 py-2.5" : "px-5 py-3 sm:px-6")}><h3 className={tight ? "text-sm!" : "text-base!"}>{s.name || "Start here"}</h3><span className="num text-sm whitespace-nowrap text-muted">{n ? `${n} of ${s.items.length}` : s.items.length}</span></div>}
      <ol>{s.items.map((l) => { const on = l.id === here, read = done.includes(l.id), Kind = l.video ? Play : BookOpen; return (
        <li key={l.id}><Link href={`/learn/${course}/${l.id}`} aria-current={on ? "page" : undefined} className={cx("flex items-center gap-3.5 transition-colors", tight ? "min-h-12 px-4 py-2" : "min-h-14 px-5 py-2.5 sm:px-6", on ? "bg-brand-soft" : "hover:bg-sunken")}>
          {read ? <Check filled aria-hidden className={cx("size-7 shrink-0 text-brand", l.id === just && "stamp")} /> : <span aria-hidden className={cx("num grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold", on ? "bg-surface text-brand-strong" : "bg-sunken text-muted")}>{all.indexOf(l) + 1}</span>}
          <span className={cx("min-w-0 flex-1 leading-snug", on ? "font-semibold text-brand-strong" : "font-medium", tight && "text-[0.9375rem]")}>{l.title}{read && <span className="sr-only">, done</span>}</span>
          <span className="num flex shrink-0 items-center gap-1.5 text-sm text-muted"><Kind aria-hidden className="size-4" />{l.seconds ? clock(l.seconds) : l.video ? <span className="sr-only">Video</span> : "Read"}</span>
        </Link></li>); })}</ol>
    </div>); })}</>;
}

/** One lesson: the video, what to press next, the notes below and every other lesson beside it. */
export function LessonRoom({ view: v, isStudent, children }: { view: LessonView; isStudent: boolean; children: ReactNode }) {
  const router = useRouter(), { course, lesson } = v, [done, setDone] = useState(v.done), [busy, setBusy] = useState(false), [just, setJust] = useState(""), read = done.includes(lesson.id), n = course.sections.flatMap((s) => s.items).filter((l) => done.includes(l.id)).length, all = n === course.count;
  async function mark(on: boolean, quiet = false) {
    if (!isStudent || on === done.includes(lesson.id)) return true;
    const old = done; setJust(on ? lesson.id : ""); setDone(on ? [...done, lesson.id] : done.filter((x) => x !== lesson.id)); setBusy(true);
    const r = await markLesson({ id: course.id, lesson: lesson.id, on }).catch(() => ({ ok: false as const, message: "Couldn’t reach the server. Check your connection and try again." })); setBusy(false);
    if (!r.ok) { setDone(old); toast.error(r.message); return false; }
    if (on && r.data?.percent === 100) toast.success("That was the last one. You finished the course!"); else if (quiet) toast.success("Watched. This lesson is ticked.");
    return true;
  }
  const list = <Lessons course={course.id} sections={course.sections} done={done} here={lesson.id} just={just} tight />;
  const progress = isStudent && <div className="px-4 pb-3.5"><p className="num mb-2 flex justify-between text-sm text-muted"><span>{n} of {course.count} done</span><span>{Math.round((n / course.count) * 100)}%</span></p><div className="overflow-hidden rounded-full"><Meter value={(n / course.count) * 100} label={`${n} of ${course.count} lessons done`} /></div></div>;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0">
        {lesson.video && <CoursePlayer key={lesson.id} video={lesson.video} title={lesson.title} start={v.start} onTime={isStudent && !read ? (sec) => void keepPlace({ id: course.id, lesson: lesson.id, place: sec }).catch(() => {}) : undefined} onDone={() => void mark(true, true)} onLength={course.canEdit && !lesson.seconds ? (sec) => void setLength({ id: course.id, lesson: lesson.id, seconds: sec }).catch(() => {}) : undefined} />}
        <header className={cx("flex flex-wrap items-start justify-between gap-x-6 gap-y-4", lesson.video && "mt-5 sm:mt-6")}>
          <div className="min-w-0 flex-1 basis-72"><p className="text-muted"><span className="num">Lesson {v.n} of {course.count}</span>{lesson.section && `, ${lesson.section}`}</p><h1 className="mt-1 text-2xl break-words sm:text-3xl">{lesson.title}</h1></div>
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            {course.canEdit && <LinkButton variant="secondary" href={`/learn/${course.id}/edit/${lesson.id}`}>Edit lesson</LinkButton>}
            {isStudent && (read ? <Button variant="secondary" disabled={busy} onClick={() => void mark(false)} title="Press to take the tick away"><span className="relative"><Check filled aria-hidden className={cx("text-brand", just && "stamp")} />{just && <Sparks size="size-9!" />}</span>Done</Button> : <Button variant={v.after ? "secondary" : "primary"} disabled={busy} onClick={() => void mark(true)}>Mark as done</Button>)}
            {v.after && <Button className="max-sm:flex-1" disabled={busy} onClick={() => void mark(true).then((ok) => { if (ok) router.push(`/learn/${course.id}/${v.after!.id}`); })}>Next lesson<ArrowRight aria-hidden /></Button>}
          </div>
        </header>
        <details className="group mt-5 overflow-hidden rounded-2xl border border-line bg-surface lg:hidden"><summary className="flex min-h-13 items-center justify-between gap-4 px-4 font-medium"><span>All lessons{isStudent && <span className="num ml-2 font-normal text-muted">{n} of {course.count} done</span>}</span></summary><div className="border-t border-line">{list}</div></details>
        {all && isStudent && <div className="mt-6 flex items-center gap-5 rounded-3xl bg-brand-soft p-5 sm:p-6"><RoadArt name="trophy" cheer={Boolean(just)} className="size-20 shrink-0" /><div><h2 className="text-xl">You finished {course.title}</h2><p className="mt-1 text-muted">Tell the others what you learnt. Saying it in your own words is how it stays.</p><LinkButton size="sm" className="mt-3" href="/community?write=win">Share it</LinkButton></div></div>}
        {children}
        <nav aria-label="Lessons before and after" className="mt-14 grid grid-cols-1 gap-3 border-t border-line pt-6 sm:grid-cols-2">{v.before ? <Link href={`/learn/${course.id}/${v.before.id}`} className="group flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 hover:border-brand"><ArrowLeft aria-hidden className="size-5 shrink-0 text-muted" /><span className="min-w-0"><span className="block text-sm text-muted">Before this</span><span className="block truncate font-medium">{v.before.title}</span></span></Link> : <span />}{v.after && <Link href={`/learn/${course.id}/${v.after.id}`} className="group flex min-h-16 items-center justify-end gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-right hover:border-brand"><span className="min-w-0"><span className="block text-sm text-muted">After this</span><span className="block truncate font-medium">{v.after.title}</span></span><ArrowRight aria-hidden className="size-5 shrink-0 text-muted" /></Link>}</nav>
      </div>
      <aside aria-label="All lessons" className="sticky top-4 flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl border border-line bg-surface max-lg:hidden">
        <div className="flex items-center gap-3 px-4 pt-4 pb-3"><RoadArt name={course.art} className="size-11 shrink-0" /><div className="min-w-0"><Link href={`/learn/${course.id}`} className="block leading-tight font-semibold hover:text-brand-strong">{course.title}</Link>{!course.published && <span className="text-sm text-warn">Draft</span>}</div></div>
        {progress}<div className="min-h-0 overflow-y-auto overscroll-contain border-t border-line">{list}</div>
      </aside>
    </div>
  );
}

/* ---- Making a course ---- */
interface Details { topic: string; title: string; summary: string; level: 1 | 2 | 3; art: ArtName; learn: string[] }
function Fields({ f, set, topics, narrow }: { f: Details; set: (d: Partial<Details>) => void; topics: string[]; narrow?: boolean }) {
  return <>
    <Field label="Name of the course"><input className="field" required maxLength={100} value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Git from zero" /></Field>
    <div className={cx("grid grid-cols-1 gap-5 sm:grid-cols-2", narrow && "xl:grid-cols-1")}>
      <Field label="Topic" hint="Pick one, or type a new one."><input className="field" list="course-topics" required maxLength={60} value={f.topic} onChange={(e) => set({ topic: e.target.value })} /><datalist id="course-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist></Field>
      <fieldset className="min-w-0"><legend className="mb-1.5 font-medium">Level</legend><div className="flex rounded-xl bg-sunken p-1">{([1, 2, 3] as const).map((n) => <button key={n} type="button" aria-pressed={f.level === n} onClick={() => set({ level: n })} className={cx("min-h-10 flex-1 rounded-lg px-2 font-medium transition-colors", f.level === n ? "bg-surface shadow-sm" : "text-muted hover:text-ink")}>{COURSE_LEVELS[n]}</button>)}</div></fieldset>
    </div>
  </>;
}
export function NewCourse({ topics, children }: { topics: string[]; children: ReactNode }) {
  const router = useRouter(), { pending, run } = useAction(), [f, setF] = useState<Details>({ topic: "", title: "", summary: "", level: 1, art: "rocket", learn: [] });
  return <Modal title="Make a course" trigger={children}><form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => saveCourse(f), (d) => { if (d) router.push(`/learn/${d.id}/edit`); }); }}><Fields f={f} set={(d) => setF((x) => ({ ...x, ...d }))} topics={topics} /><p className="text-muted">It starts as a draft. Students see it when you publish it.</p><Button type="submit" disabled={pending} className="w-full">Next: add lessons</Button></form></Modal>;
}
export function CourseDetails({ id, first, topics }: { id: string; first: Details; topics: string[] }) {
  const { pending, run } = useAction(), [f, setF] = useState(first), [learn, setLearn] = useState(first.learn.join("\n")), set = (d: Partial<Details>) => setF((x) => ({ ...x, ...d })), same = JSON.stringify({ ...f, learn }) === JSON.stringify({ ...first, learn: first.learn.join("\n") });
  return (
    <form className="space-y-5 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); run(() => saveCourse({ id, ...f, learn: learn.split("\n") })); }}>
      <Fields narrow f={f} set={set} topics={topics} />
      <Field label="What it is about"><textarea className="field" rows={3} maxLength={600} value={f.summary} onChange={(e) => set({ summary: e.target.value })} placeholder="Two sentences a student reads before starting." /></Field>
      <Field label="After it, a student can" hint="One on each line."><textarea className="field" rows={4} maxLength={1700} value={learn} onChange={(e) => setLearn(e.target.value)} placeholder={"Save their work with Git\nWork on one project with a friend"} /></Field>
      <fieldset><legend className="mb-2 font-medium">Character</legend><div className="flex flex-wrap gap-1.5">{COURSE_ART.map((a) => <button key={a} type="button" aria-pressed={f.art === a} aria-label={a} onClick={() => set({ art: a })} className={cx("grid size-14 place-items-center rounded-xl border-2 transition-colors", f.art === a ? "border-brand bg-brand-soft" : "border-transparent hover:bg-sunken")}><RoadArt name={a} className="size-11" /></button>)}</div></fieldset>
      <Button type="submit" variant="secondary" disabled={pending || same}>{pending ? "Saving" : "Save details"}</Button>
    </form>
  );
}
export function AddLessons({ id, sections }: { id: string; sections: string[] }) {
  const { pending, run } = useAction(), [lines, setLines] = useState(""), [section, setSection] = useState(sections.at(-1) ?? "");
  return (
    <form className="space-y-4 rounded-2xl bg-brand-soft p-5" onSubmit={(e) => { e.preventDefault(); run(() => addLessons({ id, section, lines }), () => setLines("")); }}>
      <Field label="Add lessons" hint="One YouTube link on each line. Unlisted videos work, private ones don’t. The names come from YouTube, or write your own before the link."><textarea className="field font-mono text-sm" rows={4} required value={lines} onChange={(e) => setLines(e.target.value)} placeholder={"https://youtu.be/…\nWhat is a branch? https://youtu.be/…"} /></Field>
      <div className="flex flex-wrap items-end gap-3"><Field label="Section" className="min-w-48 flex-1"><input className="field" list="course-sections" maxLength={80} value={section} onChange={(e) => setSection(e.target.value)} placeholder="Getting started" /><datalist id="course-sections">{sections.filter(Boolean).map((s) => <option key={s} value={s} />)}</datalist></Field><Button type="submit" disabled={pending}><Plus aria-hidden />{pending ? "Adding" : "Add"}</Button></div>
    </form>
  );
}
export function EditLessons({ id, sections }: { id: string; sections: Sections }) {
  const all = sections.flatMap((s) => s.items), { pending, run } = useAction(), move = (lesson: string, by: 1 | -1) => run(() => moveLesson({ id, lesson, by })), tap = "grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink disabled:opacity-35";
  if (!all.length) return <Empty title="No lessons yet">Paste your first YouTube link above. You can paste a whole list at once.</Empty>;
  return <Panel className="overflow-hidden">{sections.map((s, k) => <div key={s.name || k} className={cx(k > 0 && "border-t border-line")}>{(s.name || sections.length > 1) && <h3 className="bg-sunken/60 px-4 py-2.5 text-base!">{s.name || "No section"}</h3>}
    <ol>{s.items.map((l) => { const i = all.indexOf(l); return <li key={l.id} className="flex items-center gap-1 border-t border-line py-1.5 pr-2 pl-4 first:border-0"><Link href={`/learn/${id}/edit/${l.id}`} className="group flex min-h-11 min-w-0 flex-1 items-center gap-3"><span className="num w-5 shrink-0 text-right text-sm text-muted">{i + 1}</span><span className="min-w-0"><span className="block truncate font-medium group-hover:text-brand-strong">{l.title}</span><span className="block text-sm text-muted">{l.video ? "Video" : "To read"}{l.seconds ? `, ${clock(l.seconds)}` : ""}{l.reads ? ", with notes" : l.video ? ", no notes yet" : ", empty"}</span></span></Link>
      <button type="button" aria-label={`Move ${l.title} up`} disabled={pending || i === 0} onClick={() => move(l.id, -1)} className={tap}><ArrowDown className="size-4.5 rotate-180" /></button><button type="button" aria-label={`Move ${l.title} down`} disabled={pending || i === all.length - 1} onClick={() => move(l.id, 1)} className={tap}><ArrowDown className="size-4.5" /></button>
      <ActionButton variant="quiet" size="sm" className="size-11! px-0! text-muted!" action={deleteLesson.bind(null, { id, lesson: l.id })} confirm={{ title: "Delete this lesson?", body: `“${l.title}” goes away with its notes. Your video stays on YouTube.`, cta: "Delete lesson" }}><X aria-label={`Delete ${l.title}`} className="size-4.5" /></ActionButton></li>; })}</ol></div>)}</Panel>;
}
export const PublishCourse = ({ id, on }: { id: string; on: boolean }) => on ? <ActionButton variant="secondary" action={publishCourse.bind(null, { id, on: false })} confirm={{ title: "Hide this course?", body: "Students can’t open it until you publish it again. Their progress is kept.", cta: "Hide course" }}>Hide</ActionButton> : <ActionButton action={publishCourse.bind(null, { id, on: true })}>Publish</ActionButton>;
export const DeleteCourse = ({ id, title }: { id: string; title: string }) => <ActionButton variant="danger" action={deleteCourse.bind(null, { id })} goTo="/learn" confirm={{ title: "Delete this course?", body: `“${title}” goes away for everyone, with all its notes and every student’s progress. Your videos stay on YouTube. This can’t be undone.`, cta: "Delete course" }}>Delete course</ActionButton>;
