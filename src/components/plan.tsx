"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { DayMark, DayState, PlanChoice, PlanDayView, PlanView } from "@/lib/app-api";
import type { Result } from "@/lib/action";
import { fmtDay, plural } from "@/lib/format";
import { WATCHED } from "@/lib/recording";
import { answerDay, markDay, moveDay, removeDay, removePlan, saveDay, startPlan } from "@/server/actions/plan";
import { ActionButton, Modal, useAction } from "./client";
import { ArrowRight, Check, HelpCircle, Play, Plus } from "./icons";
import { AddRecording, Recordings } from "./recording";
import type { SyllabusLink } from "@/lib/syllabus";
import { PartLinks } from "./syllabus-road";
import { Avatar, Badge, Button, cx, Field, LiveDot, Meter, Panel, Ring } from "./ui";

const EVERY_MS = 8000;
type Change = (call: () => Promise<Result<PlanView>>, then?: () => void) => void;
const go = (id: string) => { const el = document.getElementById(`day-${id}`); if (!el) return; for (let d = el.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true; el.querySelector("details")?.setAttribute("open", ""); el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };

/** The syllabus of a class. It keeps asking for changes, so when the teacher starts a class, everyone's page shows it. */
export function PlanBoard({ classId, first, links = {} }: { classId: string; first: PlanView; /** Where to read, practise and test each part. */ links?: Record<string, SyllabusLink[]> }) {
  const [plan, setPlan] = useState(first), changes = useRef(0), { pending, run } = useAction();
  useEffect(() => {
    let stop = false;
    const look = async () => {
      if (document.hidden) return;
      const before = changes.current, r = await fetch(`/api/classes/${classId}/plan`).catch(() => null);
      const next = r?.ok ? ((await r.json().catch(() => null)) as PlanView | null) : null;
      // An answer that was already on its way when something changed here is out of date.
      if (next && !stop && before === changes.current) setPlan(next);
    };
    const timer = setInterval(() => void look(), EVERY_MS + Math.random() * 3000);
    document.addEventListener("visibilitychange", look);
    return () => { stop = true; clearInterval(timer); document.removeEventListener("visibilitychange", look); };
  }, [classId]);
  const change: Change = (call, then) => { changes.current++; run(call, (next) => { changes.current++; if (next) setPlan(next); then?.(); }); };
  const answer = async (day: string, mark: DayMark) => {
    const was = plan, put = (m: DayMark) => setPlan((p) => ({ ...p, days: p.days.map((d) => (d.id === day ? { ...d, mark: m } : d)) }));
    changes.current++; put(mark);
    const r = await answerDay({ id: classId, day, mark }).catch(() => ({ ok: false as const, message: "Couldn't reach the server. Check your connection and try again." }));
    changes.current++;
    if (!r.ok) { put(was.days.find((d) => d.id === day)?.mark ?? ""); toast.error(r.message); }
  };

  const { days, canTeach, isStudent } = plan, done = days.filter((d) => d.state === "done"), taught = days.filter((d) => d.state !== "todo");
  const now = days.find((d) => d.state === "now"), focus = now ?? days.find((d) => d.state === "todo"), last = done.at(-1), left = days.length - done.length;
  const understood = taught.filter((d) => d.mark === "clear").length, percent = days.length ? (done.length / days.length) * 100 : 0;
  const parts = [...Map.groupBy(days, (d) => d.part)], open = (focus ?? last)?.part;
  const tools = { classId, change, pending, plan, answer }, toWatch = isStudent ? days.filter((d) => d.videos.some((v) => v.percent < WATCHED)).reverse() : [];
  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        <div className="flex items-center gap-5 p-5 pb-0 sm:gap-7 sm:p-7 sm:pb-0">
          <Ring value={percent} className="size-22 text-xl sm:size-26 sm:text-2xl" />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl break-words">{plan.name}</h2>
            <p className="num mt-1 text-lg">{done.length} of {plural(days.length, "class", "classes")} done</p>
            <p className="num mt-0.5 text-muted">{!days.length ? "Add the first class below." : !left ? "The whole syllabus is complete." : plan.finish ? `${left} to go. At this speed it ends around ${fmtDay(plan.finish)}.` : `${left} to go, 45 minutes each.`}</p>
            {isStudent && taught.length > 0 && <p className="num mt-2 font-medium text-brand-strong">You understood {understood} of {taught.length}</p>}
          </div>
        </div>
        <Climb days={days} />
      </Panel>

      <div className={cx("grid items-start gap-6", (canTeach || (isStudent && taught.length > 0)) && "lg:grid-cols-[minmax(0,1fr)_19rem]")}>
        <div className="min-w-0 space-y-6">
          {focus && <Today key={focus.id + focus.state} day={focus} no={days.indexOf(focus) + 1} {...tools} />}
          {!now && isStudent && last && !last.mark && <Panel className="p-5 sm:p-6"><p className="text-muted">Last class: {last.title}</p><p className="mt-0.5 mb-4 text-lg font-semibold">Did you understand it?</p><Answer day={last} answer={answer} /></Panel>}
          {canTeach && last && !last.videos.length && <Panel className="flex flex-wrap items-center gap-x-6 gap-y-3 p-5"><div className="min-w-0 flex-1 basis-56"><p className="text-muted">Recording of the last class</p><p className="mt-0.5 font-semibold break-words">{last.title}</p></div><AddRecording {...tools} day={last} trigger={<Button variant="secondary"><Plus />Add recording</Button>} /></Panel>}
          <section aria-label="All classes"><h2 className="mb-4">The full path</h2>
            <div className="space-y-3">{parts.map(([part, list]) => { const n = list.filter((d) => d.state === "done").length, full = n === list.length; return (
              <Panel key={part} className="overflow-hidden"><details open={part === open} >
                <summary className="flex min-h-17 items-center gap-4 px-5 py-3 [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1"><span className="block text-lg leading-snug font-semibold">{part || "Classes"}</span><span className="num block text-sm text-muted">{full ? `All ${plural(n, "class", "classes")} done` : n ? `${n} of ${list.length} done` : plural(list.length, "class", "classes")}</span></span>{full ? <Check filled className="size-7 text-brand" aria-label="Done" /> : n > 0 && <span className="w-20"><Meter value={(n / list.length) * 100} label={`${n} of ${list.length} done`} /></span>}</summary>
                <ol className="border-t border-line">{list.map((d) => <Day key={d.id} day={d} no={days.indexOf(d) + 1} next={d === focus} {...tools} />)}</ol>{(links[part || "Syllabus"]?.length ?? 0) > 0 && <div className="border-t border-line px-5 py-4"><PartLinks links={links[part || "Syllabus"]!} title={part} /></div>}
              </details></Panel>); })}</div>
            {plan.canEdit && <div className="mt-5 flex flex-wrap gap-2"><DayEditor {...tools} trigger={<Button variant="secondary"><Plus />Add a class at the end</Button>} part={days.at(-1)?.part ?? ""} /><ActionButton variant="quiet" action={removePlan.bind(null, { id: classId })} confirm={{ title: "Remove this syllabus?", body: "The plan, what is marked as done, and every student's answers on it are deleted. This can't be undone.", cta: "Remove syllabus" }}>Remove syllabus</ActionButton></div>}
          </section>
        </div>
        {canTeach ? <Studio plan={plan} taught={taught.length} /> : isStudent && taught.length > 0 && <aside className="space-y-5">
          {toWatch.length > 0 && <Panel className="p-5"><h2 className="text-base!">Recordings to watch</h2><ul className="mt-3 space-y-1">{toWatch.slice(0, 6).map((d) => <li key={d.id}><button type="button" onClick={() => go(d.id)} className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-1.5 text-left leading-snug hover:bg-sunken"><Play className="size-5 shrink-0 text-brand-strong" /><span className="min-w-0 flex-1">{d.title}</span>{d.missed && <Badge tone="gold">Absent</Badge>}</button></li>)}</ul>{toWatch.length > 6 && <p className="num mt-2 text-sm text-muted">And {toWatch.length - 6} more in the path.</p>}</Panel>}
          <Panel className="p-5"><h2 className="text-base!">Classes to look at again</h2>{taught.some((d) => d.mark === "stuck") ? <ul className="mt-3 space-y-1">{taught.filter((d) => d.mark === "stuck").map((d) => <li key={d.id}><button type="button" onClick={() => go(d.id)} className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 text-left hover:bg-sunken"><span className="num w-6 shrink-0 text-muted">{days.indexOf(d) + 1}</span>{d.title}</button></li>)}</ul> : <p className="mt-1.5 text-muted">When you tap &ldquo;I need help&rdquo; on a class, it is kept here until you understand it.</p>}</Panel></aside>}
      </div>
    </div>
  );
}

/** Every class is one step, and the stairs fill as the class climbs. */
function Climb({ days }: { days: PlanDayView[] }) {
  if (!days.length) return <div className="h-6" />;
  return <div aria-hidden className="mt-5 flex h-22 items-end gap-px px-5 sm:h-28 sm:gap-[3px] sm:px-7">{days.map((d, i) => <button key={d.id} type="button" tabIndex={-1} title={`${i + 1}. ${d.title}`} onClick={() => go(d.id)} className={cx("grow-y min-w-0 flex-1 cursor-pointer rounded-t-[3px] transition-[background-color,filter] duration-500 hover:brightness-90", d.state === "done" ? "bg-brand" : d.state === "now" ? "animate-[pulse-dot_1.6s_infinite]! bg-gold-mark" : "bg-brand-soft dark:bg-line")} style={{ height: `${14 + (86 * (i + 1)) / days.length}%`, animationDelay: `${Math.min(i * 10, 700)}ms` }} />)}</div>;
}

interface Tools { classId: string; change: Change; pending: boolean; plan: PlanView; answer: (day: string, mark: DayMark) => void }

/** The class that is running, or the one that comes next. */
function Today({ day: d, no, classId, change, pending, plan, answer }: Tools & { day: PlanDayView; no: number }) {
  const on = d.state === "now", set = (state: DayState) => change(() => markDay({ id: classId, day: d.id, state }));
  return (
    <Panel className={cx("animate-[pop_300ms_ease-out] p-5 sm:p-7", on && "border-2 border-brand")} aria-live="polite">
      <p className={cx("flex items-center gap-2 font-semibold", on ? "text-danger" : "text-brand-strong")}>{on && <LiveDot />}{on ? "Happening now" : no === 1 ? "First class" : "Next class"}<span className="num font-normal text-muted">Class {no}</span></p>
      <h3 className="mt-2 text-2xl leading-tight break-words sm:text-[1.75rem]">{d.title}</h3>
      <Details day={d} big />
      {plan.canTeach && <div className="mt-6 flex flex-wrap gap-2">{on ? <><Button disabled={pending} onClick={() => set("done")}><Check />Finish this class</Button><Button variant="quiet" disabled={pending} onClick={() => set("todo")}>Not started yet</Button></> : <><Button disabled={pending} onClick={() => set("now")}>Start this class<ArrowRight /></Button><Button variant="quiet" disabled={pending} onClick={() => set("done")}>Already taught</Button></>}</div>}
      {on && plan.isStudent && <div className="mt-6 border-t border-line pt-5"><p className="mb-3 font-semibold">Are you following?</p><Answer day={d} answer={answer} /></div>}
      {on && plan.canTeach && <p className="num mt-5 text-muted">{d.clear + d.stuck.length ? `${d.clear} understood, ${d.stuck.length} ${d.stuck.length === 1 ? "needs" : "need"} help${d.stuck.length ? `: ${d.stuck.join(", ")}` : ""}.` : "Students' answers show up here by themselves."}</p>}
    </Panel>
  );
}

function Details({ day: d, big }: { day: PlanDayView; big?: boolean }) {
  return (
    <div className="space-y-4">
      {d.goal && <p className={cx("max-w-[62ch]", big ? "mt-2 text-lg" : "font-medium")}>{big ? d.goal : <><span className="text-muted">After this class: </span>{d.goal}</>}</p>}
      {d.points.length > 0 && <ol className={cx("grid gap-x-8 gap-y-2.5", big && "mt-5 sm:grid-cols-2")}>{d.points.map((p, i) => <li key={i} className="flex gap-3"><span aria-hidden className="num grid size-6.5 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong">{i + 1}</span><span className="pt-px">{p}</span></li>)}</ol>}
      {d.practice && <p className="rounded-xl bg-sunken px-4 py-3"><span className="font-semibold">Try at home: </span>{d.practice}</p>}
      {d.note && <p className="prose-text">{d.note}</p>}
      {d.link && <a href={d.link} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center font-medium text-brand-strong underline">Open notes or video</a>}
    </div>
  );
}

function Answer({ day: d, answer }: { day: PlanDayView; answer: Tools["answer"] }) {
  const one = (mark: "clear" | "stuck", label: string, I: typeof Check) => { const on = d.mark === mark; return <button type="button" aria-pressed={on} onClick={() => answer(d.id, on ? "" : mark)} className={cx("inline-flex min-h-11 items-center gap-2 rounded-full border px-5 font-medium transition-[background-color,border-color,color,scale] active:scale-95", on ? (mark === "clear" ? "border-brand bg-brand text-on-brand" : "border-gold-mark bg-gold-soft text-gold") : "border-line-strong hover:bg-sunken")}><I filled={on} className={cx("size-5", on && "animate-[burst_320ms_ease-out]")} />{label}</button>; };
  return <div className="flex flex-wrap gap-2">{one("clear", "I understood", Check)}{one("stuck", "I need help", HelpCircle)}</div>;
}

function Day({ day: d, no, next, ...t }: Tools & { day: PlanDayView; no: number; next: boolean }) {
  const { classId, change, pending, plan, answer } = t, set = (state: DayState) => change(() => markDay({ id: classId, day: d.id, state })), taught = d.state !== "todo";
  return (
    <li id={`day-${d.id}`} className="scroll-mt-24 border-t border-line first:border-0"><details>
      <summary className="flex min-h-14 items-center gap-4 px-5 py-2.5 transition-colors hover:bg-sunken [&::-webkit-details-marker]:hidden">
        <span className={cx("num grid size-9 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold transition-colors duration-500", d.state === "done" ? "border-brand bg-brand text-on-brand" : d.state === "now" ? "border-gold-mark bg-gold-soft text-gold" : next ? "border-brand text-brand-strong" : "border-line text-muted")}>{no}</span>
        <span className="min-w-0 flex-1 leading-snug"><span className={cx("block break-words", (next || d.state === "now") && "font-semibold")}>{d.title}</span>{taught && d.at && <span className="block text-sm text-muted">{d.state === "now" ? "Happening now" : fmtDay(d.at)}</span>}</span>
        {d.videos.length > 0 && <Play className={cx("size-5 shrink-0", plan.isStudent && d.videos.some((v) => v.percent < WATCHED) ? "text-brand-strong" : "text-muted")} aria-label="Has a recording" />}
        {d.mark === "clear" && <Check filled className="size-5.5 shrink-0 text-brand" aria-label="You understood this" />}{d.mark === "stuck" && <Badge tone="gold">Need help</Badge>}
        {plan.canTeach && taught && d.clear + d.stuck.length > 0 && <span className="num shrink-0 text-right text-sm text-muted max-sm:hidden">{d.clear} understood{d.stuck.length > 0 && <span className="block font-medium text-gold">{d.stuck.length} need help</span>}</span>}
      </summary>
      <div className="space-y-5 px-5 pt-2 pb-6 sm:pl-18">
        <Details day={d} />
        <Recordings {...t} day={d} />
        {plan.isStudent && taught && <Answer day={d} answer={answer} />}
        {plan.canTeach && d.stuck.length > 0 && <p><span className="font-semibold">Need help: </span>{d.stuck.join(", ")}</p>}
        {plan.canTeach && <div className="-ml-3 flex flex-wrap items-center gap-1">
          {d.state !== "now" && <Button size="sm" variant="quiet" disabled={pending} onClick={() => set("now")}>{taught ? "Teach again" : "Start"}</Button>}
          {taught ? <Button size="sm" variant="quiet" disabled={pending} onClick={() => set("todo")}>Mark as not done</Button> : <Button size="sm" variant="quiet" disabled={pending} onClick={() => set("done")}>Mark as done</Button>}
          {taught && d.videos.length < 5 && <AddRecording {...t} day={d} />}
          {plan.canEdit && <>
          <DayEditor {...t} day={d} trigger={<Button size="sm" variant="quiet">Edit</Button>} part={d.part} />
          <DayEditor {...t} after={d.id} trigger={<Button size="sm" variant="quiet">Add after this</Button>} part={d.part} />
          <Button size="sm" variant="quiet" disabled={pending || no === 1} onClick={() => change(() => moveDay({ id: classId, day: d.id, by: -1 }))}>Move up</Button>
          <Button size="sm" variant="quiet" disabled={pending || no === plan.days.length} onClick={() => change(() => moveDay({ id: classId, day: d.id, by: 1 }))}>Move down</Button>
          <Modal title="Remove this class?" trigger={<Button size="sm" variant="quiet">Remove</Button>}>{(close) => <><p className="text-muted">&ldquo;{d.title}&rdquo; and everything students did on it are deleted from this syllabus.</p><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={pending} onClick={() => change(() => removeDay({ id: classId, day: d.id }), close)}>Remove class</Button></div></>}</Modal>
          </>}
        </div>}
      </div>
    </details></li>
  );
}

function DayEditor({ classId, change, pending, plan, day, after, part, trigger }: Tools & { day?: PlanDayView; after?: string; part: string; trigger: React.ReactNode }) {
  return (
    <Modal wide title={day ? "Edit this class" : "Add a class"} trigger={trigger}>{(close) => (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; change(() => saveDay({ ...f, id: classId, day: day?.id, after, points: f.points!.split("\n") }), close); }}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2"><Field label="Topic"><input name="title" required maxLength={160} defaultValue={day?.title} className="field" /></Field><Field label="Part of the course"><input name="part" maxLength={120} defaultValue={part} list="plan-parts" className="field" /></Field></div>
        <datalist id="plan-parts">{[...new Set(plan.days.map((d) => d.part))].filter(Boolean).map((p) => <option key={p} value={p} />)}</datalist>
        <Field label="What students can do after it"><input name="goal" maxLength={300} defaultValue={day?.goal} className="field" /></Field>
        <Field label="What you will cover" hint="One point on each line. Four or five fit in 45 minutes."><textarea name="points" rows={5} defaultValue={day?.points.join("\n")} className="field" /></Field>
        <Field label="Try at home"><textarea name="practice" rows={2} maxLength={1000} defaultValue={day?.practice} className="field" /></Field>
        <Field label="Note for students (optional)"><textarea name="note" rows={2} maxLength={2000} defaultValue={day?.note} className="field" /></Field>
        <Field label="Notes or video link (optional)"><input name="link" type="url" maxLength={1000} placeholder="https://" defaultValue={day?.link} className="field" /></Field>
        <Button type="submit" disabled={pending}>{day ? "Save" : "Add class"}</Button>
      </form>
    )}</Modal>
  );
}

/** What the teacher needs to see while the course runs: which classes to repeat, and who to sit with. */
function Studio({ plan, taught }: { plan: PlanView; taught: number }) {
  const hard = plan.days.filter((d) => d.stuck.length > 0).sort((a, b) => b.stuck.length - a.stuck.length).slice(0, 5);
  const people = [...plan.students].sort((a, b) => b.stuck - a.stuck || a.clear - b.clear);
  return (
    <aside className="space-y-5 lg:sticky lg:top-6">
      <Panel className="p-5"><h2 className="text-base!">Worth teaching again</h2>{hard.length ? <ul className="mt-2">{hard.map((d) => <li key={d.id}><button type="button" onClick={() => go(d.id)} className="-mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-1.5 text-left leading-snug hover:bg-sunken"><span className="min-w-0 flex-1">{d.title}</span><span className="num shrink-0 text-sm font-medium text-gold">{d.stuck.length} need help</span></button></li>)}</ul> : <p className="mt-1.5 text-muted">{taught ? "No one has asked for help." : "When a student needs help with a class, it shows here."}</p>}</Panel>
      <Panel className="p-5"><h2 className="text-base!">Students</h2>{people.length ? <ul className="mt-3 max-h-112 space-y-4 overflow-y-auto overscroll-contain">{people.map((p) => <li key={p.id} className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} /><div className="min-w-0 flex-1"><p className="mb-1.5 flex justify-between gap-2 leading-tight"><span className="truncate font-medium">{p.name}</span><span className="num shrink-0 text-sm text-muted">{p.clear} of {taught}</span></p><Meter value={taught ? (p.clear / taught) * 100 : 0} label={`Understood ${p.clear} of ${taught}`} />{p.stuck > 0 && <p className="num mt-1 text-sm text-gold">Needs help in {p.stuck}</p>}</div></li>)}</ul> : <p className="mt-1.5 text-muted">No students have joined yet.</p>}{people.length > 0 && <p className="mt-4 border-t border-line pt-3 text-sm text-muted">The numbers are classes each student says they understood.</p>}</Panel>
    </aside>
  );
}

/** For a class without a syllabus: look through a ready one and add it, or type your own. */
export function AddPlan({ classId, choices }: { classId: string; choices: PlanChoice[] }) {
  const { pending, run } = useAction();
  return (
    <section>
      <h2>Add a syllabus</h2><p className="mt-1 mb-5 max-w-[62ch] text-muted">Each one is planned class by class, 45 minutes at a time, for complete beginners. You can change anything after adding it.</p>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {choices.map((c) => <li key={c.key}><Modal wide title={c.name} trigger={<button type="button" className="lift flex h-full w-full flex-col rounded-2xl border border-line bg-surface p-5 text-left"><span className="text-xl font-semibold [font-stretch:110%]">{c.name}</span><span className="mt-1 flex-1 text-muted">{c.about}</span><span className="num mt-5 flex items-center justify-between font-medium text-brand-strong">{c.days} classes<ArrowRight className="size-5" /></span></button>}>{(close) => <>
          <p className="num text-muted">{c.days} classes of 45 minutes. With five classes a week, about {Math.ceil(c.days / 5)} weeks.</p>
          <div className="mt-5 space-y-5">{c.parts.map((p) => <div key={p.name}><h3 className="text-base!">{p.name}</h3><ul className="mt-1.5 grid grid-cols-1 list-disc gap-x-8 gap-y-1 pl-5 text-muted marker:text-brand sm:grid-cols-2">{p.titles.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div>
          <div className="sticky bottom-0 -mx-5 mt-6 border-t border-line bg-surface px-5 py-4 sm:-mx-7 sm:-mb-7 sm:px-7"><Button disabled={pending} onClick={() => run(() => startPlan({ id: classId, key: c.key }), close)}>Add this syllabus</Button></div>
        </>}</Modal></li>)}
        <li><Modal title="Write your own syllabus" trigger={<button type="button" className="lift flex h-full w-full flex-col rounded-2xl border border-dashed border-line-strong p-5 text-left"><span className="text-xl font-semibold [font-stretch:110%]">Write your own</span><span className="mt-1 flex-1 text-muted">For any other subject. Type one topic for each class.</span><span className="mt-5 flex items-center justify-between font-medium text-brand-strong">Start<Plus className="size-5" /></span></button>}>{(close) => (
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => startPlan({ id: classId, name: String(f.get("name")), topics: String(f.get("topics")) }), close); }}><Field label="Name"><input name="name" required maxLength={100} className="field" placeholder="Tally, morning batch" /></Field><Field label="Topics" hint="One class on each line. You can add details to each one later."><textarea name="topics" required rows={10} className="field" placeholder={"Introduction\nInstalling the software\nYour first entry"} /></Field><Button type="submit" disabled={pending}>Add syllabus</Button></form>)}</Modal></li>
      </ul>
    </section>
  );
}
