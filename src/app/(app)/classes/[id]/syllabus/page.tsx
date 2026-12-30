import { Check } from "@/components/icons";
import type { Metadata } from "next";
import { ActionButton } from "@/components/client";
import { LectureEditor, SubmitPractice, Tick } from "@/components/syllabus";
import { AddPlan, PlanBoard } from "@/components/plan";
import { Badge, Empty, Meter, Panel, Ring, Section, cx } from "@/components/ui";
import { fmtDay, plural, youtubeId } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { isLearnerRole } from "@/lib/rbac";
import { deleteLecture } from "@/server/actions/classes";
import { classForPage, progressIn, subjectOf } from "@/server/classes";
import { PartLinks } from "@/components/syllabus-road";
import { syllabusOf } from "@/server/syllabus";
import { planChoices, planView } from "@/server/plan";
export const metadata: Metadata = { title: "Syllabus" };

export default async function Syllabus({ params }: PageProps<"/classes/[id]/syllabus">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  const canEdit = user.role === "admin", [subject, progress, plan, all] = await Promise.all([subjectOf(batch), progressIn(batch._id), planView(batch._id, batch.students, user, canTeach), syllabusOf([{ id, subjectId: batch.subjectId }])]);
  const links = Object.fromEntries((all.get(id)?.parts ?? []).map((p) => [p.title, p.links]));
  const mine = progress.find((p) => String(p.studentId) === user.id);
  const steps = new Set(mine?.completedSteps), lecturesDone = new Set(mine?.completedLectures.map(String));
  const tasks = new Set(mine?.completedAssignmentTasks);
  const modules = [...(subject?.modules ?? [])].sort((a, b) => a.order - b.order), assignments = [...(subject?.assignments ?? [])].sort((a, b) => a.order - b.order);
  const lectures = [...batch.lectures].sort((a, b) => +new Date(b.date) - +new Date(a.date));
  const allSteps = modules.flatMap((m) => m.roadmapSteps), doneCount = allSteps.filter((s) => steps.has(s)).length;
  const classDone = (s: string) => progress.filter((p) => p.completedSteps.includes(s)).length;
  return (
    <div className="space-y-12">
      {plan ? <PlanBoard classId={id} first={plan} links={links} /> : canEdit && <AddPlan classId={id} choices={planChoices()} />}
      {!subject ? !plan && !canEdit && <Empty title="No syllabus yet">{canTeach ? "The admin adds the syllabus. You teach from it and mark each class here." : "This class doesn't have a syllabus yet."}</Empty> : <>
        {!plan && <section><div className="mb-6 flex items-center gap-5">{isLearnerRole(user.role) && <Ring value={allSteps.length ? (doneCount / allSteps.length) * 100 : 0} className="size-20 text-lg" />}<div><h2>{subject.name} roadmap</h2><p className="text-muted">{isLearnerRole(user.role) ? `${doneCount} of ${allSteps.length} topics done` : `${plural(modules.length, "module")}, ${plural(allSteps.length, "topic")}`}</p></div></div>
          <ol className="relative space-y-3 before:absolute before:inset-y-6 before:left-5 before:w-0.5 before:bg-line">{modules.map((m, i) => { const n = m.roadmapSteps.filter((s) => steps.has(s)).length, total = m.roadmapSteps.length; return (
            <li key={String(m._id)} className="relative pl-14"><span aria-hidden className={cx("num absolute top-2.5 left-0 grid size-10 place-items-center rounded-full border-2 font-semibold", isLearnerRole(user.role) && total > 0 && n === total ? "border-brand bg-brand text-on-brand" : n > 0 ? "border-brand bg-surface text-brand-strong" : "border-line bg-surface text-muted")}>{isLearnerRole(user.role) && total > 0 && n === total ? <Check className="size-5" /> : i + 1}</span><Panel className="overflow-hidden"><details><summary className="flex min-h-15 items-center gap-4 px-5 py-3"><span className="min-w-0 flex-1 font-medium">{m.title}{isLearnerRole(user.role) && n > 0 && n < total && <span className="mt-2 block max-w-52"><Meter value={(n / total) * 100} label={`${n} of ${total} done`} /></span>}</span>{isLearnerRole(user.role) ? n === total && total > 0 ? <Badge tone="brand">Done</Badge> : <span className="num text-sm text-muted">{n} of {total}</span> : <span className="text-sm text-muted">{plural(total, "topic")}</span>}</summary>
              <div className="border-t border-line px-5 py-4">{m.description && <p className="mb-3 text-muted">{m.description}</p>}{m.roadmapSteps.map((s) => isLearnerRole(user.role) ? <Tick key={s} classId={id} kind="step" item={s} done={steps.has(s)} label={s} /> : <p key={s} className="flex justify-between gap-4 py-1.5"><span>{s}</span><span className="num text-sm whitespace-nowrap text-muted">{classDone(s)} of {batch.students.length} done</span></p>)}<div className="mt-3"><PartLinks links={links[m.title.trim()] ?? []} title={m.title} /></div></div></details></Panel></li>); })}</ol></section>}
        {assignments.length > 0 && <Section title="Practice assignments"><div className="space-y-3">{assignments.map((a) => {
          const sub = mine?.assignmentSubmissions.find((s) => s.assignmentCode === a.code), all = progress.filter((p) => p.assignmentSubmissions.some((s) => s.assignmentCode === a.code)).length;
          return <Panel key={a.code} className="overflow-hidden"><details><summary className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4"><span className="flex-1 font-medium">{a.title}</span><span className="text-sm text-muted">{a.level}</span>{canTeach ? <span className="num text-sm text-muted">{plural(all, "submission")}</span> : sub && <Badge tone={sub.evaluation ? "brand" : "warn"}>{sub.evaluation ? `${sub.evaluation.percentage}%, ${sub.evaluation.grade}` : "In review"}</Badge>}</summary>
            <div className="space-y-5 border-t border-line p-5"><p>{a.objective}</p>{a.parts.map((p, pi) => <div key={p.title}><h3 className="mb-1">{p.title}</h3>{isLearnerRole(user.role) ? p.tasks.map((t, ti) => { const key = `${a.code}::${pi}::${ti}`; return <Tick key={key} classId={id} kind="task" item={key} done={tasks.has(key)} label={t} />; }) : <ul className="list-disc space-y-1 pl-5">{p.tasks.map((t) => <li key={t}>{t}</li>)}</ul>}</div>)}{a.bonusChallenge && <p><strong className="font-semibold">Bonus.</strong> {a.bonusChallenge}</p>}
              {sub?.evaluation && <div className="rounded-lg bg-brand-soft p-4"><p>{sub.evaluation.summary}</p><ul className="mt-3 space-y-1">{sub.evaluation.partScores.map((p) => <li key={p.partTitle}><strong className="num font-semibold">{p.score}/{p.maxScore}</strong> {p.partTitle}. {p.remarks}</li>)}</ul>{sub.evaluation.improvements.length > 0 && <><p className="mt-3 font-medium">Work on next</p><ul className="list-disc pl-5">{sub.evaluation.improvements.map((x) => <li key={x}>{x}</li>)}</ul></>}</div>}
              {isLearnerRole(user.role) && <SubmitPractice classId={id} code={a.code} again={Boolean(sub)} />}</div></details></Panel>; })}</div></Section>}
      </>}
      <Section title="Lectures" end={canEdit && <LectureEditor classId={id} modules={modules.map((m) => m.title)} />}>
        {lectures.length ? <Panel className="overflow-hidden"><ul>{lectures.map((l) => { const yt = youtubeId(l.youtubeUrl), lid = String(l._id); return (
          <li key={lid} className="border-t border-line first:border-0"><details><summary className="px-5 py-4 marker:text-brand"><span className="font-medium">{l.title}</span><span className="ml-2 text-sm text-muted">{fmtDay(l.date)}</span></summary><div className="space-y-4 px-5 pb-5">
            {l.description && <p className="prose-text text-muted">{l.description}</p>}
            {yt && <div className="aspect-video max-w-2xl overflow-hidden rounded-lg bg-sunken"><iframe className="size-full" loading="lazy" src={`https://www.youtube-nocookie.com/embed/${yt}`} title={l.title} allow="fullscreen; picture-in-picture" /></div>}
            <p className="flex flex-wrap items-center gap-x-5 gap-y-2">{l.youtubeUrl && !yt && <a className="tap font-medium text-brand-strong underline" href={l.youtubeUrl} target="_blank" rel="noreferrer">Open video</a>}{l.notesUrl && <a className="tap font-medium text-brand-strong underline" href={l.notesUrl} target="_blank" rel="noreferrer">Open notes</a>}</p>
            {canEdit ? <div className="flex gap-1"><LectureEditor classId={id} modules={modules.map((m) => m.title)} value={{ lectureId: lid, title: l.title, description: l.description, moduleTitle: l.moduleTitle, youtubeUrl: l.youtubeUrl, notesUrl: l.notesUrl }} /><ActionButton size="sm" variant="quiet" action={deleteLecture.bind(null, { id, lectureId: lid })} confirm={{ title: "Delete this lecture?", body: "Students will no longer see it. This can't be undone.", cta: "Delete" }}>Delete</ActionButton></div> : isLearnerRole(user.role) && <Tick classId={id} kind="lecture" item={lid} done={lecturesDone.has(lid)} label="I've watched this" />}
          </div></details></li>); })}</ul></Panel> : <Panel className="p-5 text-muted">No lectures added yet.</Panel>}</Section>
    </div>
  );
}
