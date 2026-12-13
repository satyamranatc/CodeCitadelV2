"use client";
import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { fmtTime, plural } from "@/lib/format";
import { LANGS, langOf } from "@/lib/labs";
import { answerLive, askQuestion, closeLiveLab, closeQuestion, draftWithAi, endLive, joinLive, markLiveAnswer, openLiveLab, startLive } from "@/server/actions/live";
import type { LiveRoom as Room, LiveState } from "@/server/live";
import { ActionButton, CodeInput, useAction } from "./client";
import { LangMark } from "./lab-bits";
import { Avatar, Badge, Button, cx, Empty, Field, LinkButton, LiveDot, Panel, Ring } from "./ui";

type Activity = Room["activities"][number];
const fetcher = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as LiveState; };

/**
 * While a class is live, one open stream brings every change. If a network blocks streams it asks
 * every 5 seconds instead, and every 20 while waiting for a class to start. Hidden tabs do neither.
 */
function useLive(classId: string, initial: LiveState) {
  const [streaming, setStreaming] = useState(false);
  const { data = initial, error, mutate } = useSWR(`/api/live/${classId}`, fetcher, { refreshInterval: (d) => (streaming ? 0 : d?.live ? 5000 : 20_000), fallbackData: initial, keepPreviousData: true });
  const live = data.live;
  useEffect(() => {
    if (!live) return;
    let source: EventSource | undefined, silent: ReturnType<typeof setTimeout> | undefined, blocked = false;
    const stop = () => { clearTimeout(silent); source?.close(); source = undefined; setStreaming(false); };
    const start = () => {
      if (source || blocked || document.hidden) return;
      source = new EventSource(`/api/live/${classId}/stream`);
      silent = setTimeout(() => { blocked = true; stop(); }, 10_000);
      source.onmessage = (e) => { clearTimeout(silent); setStreaming(true); void mutate(JSON.parse(e.data) as LiveState, { revalidate: false }); };
      source.onerror = () => setStreaming(false); // it reconnects by itself; asking covers the gap
    };
    const visible = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener("visibilitychange", visible);
    return () => { document.removeEventListener("visibilitychange", visible); stop(); };
  }, [live, classId, mutate]);
  return { data, error, mutate };
}

export function LiveClass({ classId, initial, canTeach, hasAi, archived }: { classId: string; initial: LiveState; canTeach: boolean; hasAi: boolean; archived: boolean }) {
  const { data, error, mutate } = useLive(classId, initial);
  const joining = useRef("");
  const room = data.live ? data : null;
  useEffect(() => {
    if (!room || canTeach || room.joined || joining.current === room.id) return;
    joining.current = room.id; // opening the page is joining, so nobody forgets to press a button
    void joinLive({ id: classId }).then(() => mutate());
  }, [room, canTeach, classId, mutate]);

  if (!room) {
    if (!canTeach) return <Empty title="No live class right now">This page switches over on its own when your teacher starts.</Empty>;
    return <Empty title="Start a live class" action={!archived && <StartForm classId={classId} refresh={() => void mutate()} />}>{archived ? "Restore this class first." : "Students are told on their home page. Attendance is taken as they join, and you can send questions for them to answer."}</Empty>;
  }
  const current = room.activities.find((a) => a.open), past = room.activities.filter((a) => a !== current);
  return (
    <>
      <Panel className="mb-6 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6"><div><h2 className="flex items-center gap-3"><Badge tone="danger"><LiveDot />Live</Badge>{room.title}</h2><p className="mt-1 text-muted">Started {fmtTime(room.startedAt)}, {plural(room.presentCount, "student")} here{error ? ". Reconnecting" : ""}</p></div>
        {canTeach && <ActionButton variant="danger" action={async () => { const r = await endLive({ id: classId }); void mutate(); return r; }} confirm={{ title: "End the live class?", body: "Any open question closes. Attendance and answers are kept.", cta: "End class" }}>End class</ActionButton>}</Panel>
      <div className={cx("grid items-start gap-6", canTeach && "lg:grid-cols-[minmax(0,1fr)_18rem]")}>
        <div className="space-y-6">
          {!canTeach && room.lab && <StudentLab classId={classId} lab={room.lab} />}
          {current ? canTeach ? <TeacherQuestion key={current.id} a={current} classId={classId} present={room.presentCount} refresh={() => void mutate()} /> : <StudentQuestion key={current.id} a={current} classId={classId} refresh={() => void mutate()} /> : !canTeach && <Empty title="Waiting for the next question">It will appear here by itself. Keep this page open.</Empty>}
          {canTeach && <Ask classId={classId} hasAi={hasAi} replacing={Boolean(current)} refresh={() => void mutate()} />}
          {past.length > 0 && <section><h2 className="mb-3">Earlier questions</h2><div className="space-y-3">{past.map((a) => canTeach ? <TeacherQuestion key={a.id} a={a} classId={classId} present={room.presentCount} refresh={() => void mutate()} /> : <StudentQuestion key={a.id} a={a} classId={classId} refresh={() => void mutate()} />)}</div></section>}
        </div>
        {canTeach && <aside className="space-y-6"><Panel className="p-5"><div className="flex items-center gap-4"><Ring value={room.roster.length ? (room.presentCount / room.roster.length) * 100 : 0} className="size-18 text-base"><strong className="font-semibold">{room.presentCount}</strong><span className="block text-xs text-muted">of {room.roster.length}</span></Ring><h2 className="text-base!">Here today</h2></div><ul className="mt-3 max-h-[32rem] overflow-y-auto">{[...room.roster].sort((a, b) => Number(b.present) - Number(a.present)).map((s) => <li key={s.id} className={cx("flex items-center gap-2 py-1.5", !s.present && "text-muted")}><Avatar name={s.name} photo={s.photo} className={cx("size-8 text-xs transition-opacity duration-500", !s.present && "opacity-40")} /><span className="truncate">{s.name}</span>{!s.present && <span className="ml-auto text-sm">absent</span>}</li>)}</ul></Panel>
          <TeacherLab classId={classId} lab={room.lab} refresh={() => void mutate()} /></aside>}
      </div>
    </>
  );
}
type RoomLab = Room["lab"];
/** Students code along in their own copy of the class's lab. It opens in a new tab so live questions keep arriving here. */
function StudentLab({ classId, lab }: { classId: string; lab: NonNullable<RoomLab> }) {
  return (
    <Panel className="flex flex-wrap items-center gap-4 border-brand p-5 sm:p-6">
      <LangMark lang={lab.lang} />
      <div className="min-w-0 flex-1"><h2>Your teacher opened a {langOf(lab.lang)?.name ?? ""} lab</h2>{lab.task ? <p className="prose-text mt-1 text-muted">{lab.task}</p> : <p className="mt-1 text-muted">Write and run your code there. Your teacher can see it as you type.</p>}</div>
      <LinkButton href={`/labs/new?live=${classId}`} target="_blank">Open the lab</LinkButton>
    </Panel>
  );
}
/** The teacher opens one lab for the whole class, then watches every student's code on its own page. */
function TeacherLab({ classId, lab, refresh }: { classId: string; lab: RoomLab; refresh: () => void }) {
  const { pending, run } = useAction(), [lang, setLang] = useState("python"), [task, setTask] = useState("");
  if (lab) return (
    <Panel className="p-5">
      <div className="flex items-center gap-3"><LangMark lang={lab.lang} className="size-10 text-sm" /><div><h2 className="text-base!">Class lab is open</h2><p className="text-sm text-muted">{langOf(lab.lang)?.name}</p></div></div>
      {lab.task && <p className="prose-text mt-3 text-sm">{lab.task}</p>}
      <div className="mt-4 grid gap-2"><LinkButton href={`/classes/${classId}/labs`} target="_blank">Watch students&rsquo; code</LinkButton>
        <ActionButton variant="secondary" action={async () => { const r = await closeLiveLab({ id: classId }); refresh(); return r; }} confirm={{ title: "Close the class lab?", body: "Students keep what they wrote in their own Labs. You can still read it on the Labs tab.", cta: "Close lab" }}>Close lab</ActionButton></div>
    </Panel>
  );
  return (
    <Panel className="p-5"><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => openLiveLab({ id: classId, lang, task }), () => { setTask(""); refresh(); }); }}>
      <div><h2 className="text-base!">Open a lab for the class</h2><p className="mt-1 text-sm text-muted">Everyone codes in their own copy. You see each student&rsquo;s code as they type.</p></div>
      <Field label="Language"><select className="field" value={lang} onChange={(e) => setLang(e.target.value)}>{LANGS.map((l) => <option key={l.key} value={l.key}>{l.name}</option>)}</select></Field>
      <Field label="Task (optional)"><textarea className="field" rows={3} maxLength={1000} placeholder="e.g. Ask for two numbers and print the larger one" value={task} onChange={(e) => setTask(e.target.value)} /></Field>
      <Button type="submit" className="w-full" disabled={pending}>Open lab</Button>
    </form></Panel>
  );
}

function StartForm({ classId, refresh }: { classId: string; refresh: () => void }) {
  const { pending, run } = useAction();
  return <form className="flex max-w-xl flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); const title = String(new FormData(e.currentTarget).get("title")); run(() => startLive({ id: classId, title }), refresh); }}><input name="title" className="field" aria-label="Today's topic" placeholder="Today's topic (optional)" maxLength={120} /><Button type="submit" disabled={pending}>Start live class</Button></form>;
}

/** Bars grow as votes land. Students only see them once the question has closed. */
function Votes({ a }: { a: Activity }) {
  return <ul className="mt-4 space-y-2">{a.options.map((o) => { const n = a.counts?.[o.id] ?? 0, share = a.responses ? Math.round((n / a.responses) * 100) : 0, right = o.id === a.correctAnswer, mine = a.mine?.option === o.id; return (
    <li key={o.id} className={cx("relative flex min-h-12 items-center gap-3 overflow-hidden rounded-lg border px-3 py-2", right ? "border-brand" : "border-line")}><span aria-hidden className={cx("absolute inset-y-0 left-0 transition-[width] duration-500 ease-out", right ? "bg-brand-soft" : "bg-sunken")} style={{ width: `${share}%` }} /><span className="relative font-semibold">{o.id}</span><span className="relative min-w-0 flex-1 break-words">{o.text}</span><span className="relative text-sm whitespace-nowrap text-muted">{[mine && "your answer", right && "correct"].filter(Boolean).join(", ")}</span><span className="num relative w-20 text-right font-medium">{share}% <span className="font-normal text-muted">({n})</span></span></li>); })}</ul>;
}
const Samples = ({ a }: { a: Activity }) => a.samples.length ? <div className="mt-4 grid gap-2 sm:grid-cols-2">{a.samples.map((s, i) => <pre key={i} className="code-block">{`Input\n${s.input || "(none)"}\n\nOutput\n${s.output}`}</pre>)}</div> : null;

function TeacherQuestion({ a, classId, present, refresh }: { a: Activity; classId: string; present: number; refresh: () => void }) {
  // This screen is often on a projector, so an open question keeps its answer to itself.
  const [peek, setPeek] = useState(false), secret = a.open && !peek;
  return (
    <Panel className={cx("p-5 sm:p-6", a.open && "border-brand")}>
      <div className="flex flex-wrap items-start justify-between gap-3"><p className="num text-muted">{a.responses} of {present} answered{!secret && a.correct !== null && a.responses > 0 && !a.answers.some((x) => x.pending) ? `, ${Math.round((a.correct / a.responses) * 100)}% correct` : ""}</p>{a.open && <ActionButton size="sm" action={async () => { const r = await closeQuestion({ id: classId, activityId: a.id }); refresh(); return r; }}>Close and show result</ActionButton>}</div>
      <p className="prose-text mt-2 text-lg font-medium">{a.question}</p>
      {a.type === "mcq" ? secret ? <ul className="mt-4 space-y-2">{a.options.map((o) => <li key={o.id} className="flex min-h-12 items-center gap-3 rounded-lg border border-line px-3 py-2"><span className="font-semibold">{o.id}</span><span className="min-w-0 break-words">{o.text}</span></li>)}</ul> : <Votes a={a} /> : <><Samples a={a} /><div className="mt-5 space-y-2">{a.answers.map((r) => <details key={r.id} className="rounded-lg border border-line"><summary className="flex items-center gap-3 px-4 py-3"><span className="flex-1 font-medium">{r.name}</span><Badge tone={r.pending ? "warn" : r.isCorrect ? "brand" : "danger"}>{r.pending ? "To mark" : `${r.marks} of ${a.marks}`}</Badge></summary><div className="space-y-3 border-t border-line p-4"><pre className="code-block">{r.code}</pre>{r.feedback && <p className="prose-text">{r.feedback}</p>}<Mark classId={classId} id={r.id} max={a.marks} marks={r.marks} refresh={refresh} /></div></details>)}</div></>}
      {a.open && a.type === "mcq" && <Button size="sm" variant="quiet" className="mt-3 -ml-3" onClick={() => setPeek(!peek)}>{peek ? "Hide votes and answer" : "Show votes and answer"}</Button>}
      {!secret && a.explanation && <p className="prose-text mt-4 text-muted">{a.explanation}</p>}
    </Panel>
  );
}
function Mark({ classId, id, max, marks, refresh }: { classId: string; id: string; max: number; marks: number; refresh: () => void }) {
  const { pending, run } = useAction();
  return <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); const m = Number(new FormData(e.currentTarget).get("marks")); run(() => markLiveAnswer({ id: classId, responseId: id, marks: m }), refresh); }}><Field label={`Marks out of ${max}`}><input name="marks" type="number" min={0} max={max} step="0.5" defaultValue={marks} className="field w-28" /></Field><Button type="submit" variant="secondary" disabled={pending}>Save marks</Button></form>;
}

function StudentQuestion({ a, classId, refresh }: { a: Activity; classId: string; refresh: () => void }) {
  const { pending, run } = useAction(); const [code, setCode] = useState(a.mine?.code || a.starterCode);
  const answer = (d: { option?: string; code?: string }) => run(() => answerLive({ id: classId, activityId: a.id, ...d }), refresh);
  const status = a.mine ? a.type === "practical" ? a.mine.pending ? "Being marked" : `${a.mine.marks} of ${a.marks} marks` : a.open ? "Answer sent" : a.mine.isCorrect ? "Correct" : "Not correct" : a.open ? `${plural(a.marks, "mark")}` : "Not answered";
  const good = a.mine && (a.type === "practical" ? !a.mine.pending && a.mine.marks > 0 : a.open || a.mine.isCorrect);
  return (
    <Panel className={cx("p-5 sm:p-6", a.open && "border-brand")}>
      <div className="flex items-center justify-between gap-3"><p className="text-muted">{a.open ? "Answer now" : "Closed"}</p><Badge tone={good ? "brand" : a.mine ? (a.mine.pending ? "warn" : "danger") : "neutral"}>{status}</Badge></div>
      <p className={cx("prose-text mt-3 font-medium", a.open ? "text-xl" : "text-lg")}>{a.question}</p>
      {a.type === "mcq" ? a.open ? (
        <><div role="radiogroup" aria-label="Options" className="mt-5 space-y-2.5">{a.options.map((o) => { const on = a.mine?.option === o.id; return <button key={o.id} role="radio" aria-checked={on} disabled={pending || (a.mine !== null && a.mine.changesLeft === 0)} onClick={() => !on && answer({ option: o.id })} className={cx("flex min-h-14 w-full items-center gap-4 rounded-xl border px-4 py-3 text-left text-lg transition-[background-color,border-color,scale] active:scale-[0.99]", on ? "border-brand bg-brand-soft ring-1 ring-brand" : "border-line-strong enabled:hover:border-brand disabled:text-muted")}><span className={cx("grid size-8 shrink-0 place-items-center rounded-md font-semibold", on ? "bg-brand text-on-brand" : "bg-sunken text-muted")}>{o.id}</span><span className="min-w-0 break-words">{o.text}</span></button>; })}</div>{a.mine && <p className="mt-3 text-sm text-muted">{a.mine.changesLeft ? `You can change your answer ${a.mine.changesLeft === 2 ? "twice" : "once more"}. The result shows when the question closes.` : "Your answer is locked. The result shows when the question closes."}</p>}</>
      ) : <Votes a={a} /> : (
        <><Samples a={a} />{a.open ? <div className="mt-5"><Field label={`Your ${a.language} code`}><CodeInput value={code} onChange={setCode} maxLength={20000} /></Field><Button className="mt-3" disabled={pending || !code.trim()} onClick={() => answer({ code })}>{a.mine ? "Send again" : "Send answer"}</Button></div> : a.mine && <pre className="code-block mt-4">{a.mine.code}</pre>}{a.mine?.feedback && <p className="prose-text mt-4 rounded-lg bg-brand-soft p-4">{a.mine.feedback}</p>}</>
      )}
      {a.explanation && <p className="prose-text mt-4 text-muted">{a.explanation}</p>}
    </Panel>
  );
}

interface Draft { type: "mcq" | "practical"; question: string; options: { id: string; text: string }[]; correctAnswer: string; explanation: string; language: string; starterCode: string; testCases: { input: string; output: string }[]; marks: number }
const blank = (type: Draft["type"] = "mcq", language = "python"): Draft => ({ type, question: "", options: ["A", "B", "C", "D"].map((id) => ({ id, text: "" })), correctAnswer: "", explanation: "", language, starterCode: "", testCases: [{ input: "", output: "" }], marks: type === "mcq" ? 1 : 5 });
function Ask({ classId, hasAi, replacing, refresh }: { classId: string; hasAi: boolean; replacing: boolean; refresh: () => void }) {
  const { pending, run } = useAction(); const [d, setD] = useState(blank), [prompt, setPrompt] = useState("");
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p })), mcq = d.type === "mcq";
  const draft = () => run(() => draftWithAi({ type: d.type, prompt, language: d.language }), (r) => { if (r) { set(r as Partial<Draft>); setPrompt(""); } });
  const send = () => { const { options, correctAnswer, language, starterCode, testCases, ...rest } = d; run(() => askQuestion({ id: classId, ...rest, ...(mcq ? { options: options.filter((o) => o.text.trim()), correctAnswer } : { language, starterCode, testCases: testCases.filter((t) => t.output.trim()) }) }), () => { setD(blank(d.type, d.language)); refresh(); }); };
  return (
    <Panel className="p-5 sm:p-6"><form className="space-y-5" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2>Ask the class</h2><fieldset className="flex gap-5"><legend className="sr-only">Question type</legend>{(["mcq", "practical"] as const).map((t) => <label key={t} className="flex items-center gap-2 font-medium"><input type="radio" name="asktype" className="size-4.5 accent-brand" checked={d.type === t} onChange={() => set({ type: t, marks: t === "mcq" ? 1 : 5 })} />{t === "mcq" ? "Multiple choice" : "Coding"}</label>)}</fieldset></div>
      {hasAi && <div className="flex flex-col gap-2 rounded-lg bg-sunken p-3 sm:flex-row"><input className="field" aria-label="What should the question be about?" placeholder="Describe a question, e.g. list slicing with negative steps" value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (prompt.trim()) draft(); } }} maxLength={2000} /><Button variant="secondary" disabled={pending || !prompt.trim()} onClick={draft}>Draft with AI</Button></div>}
      <Field label="Question"><textarea className="field" rows={3} required maxLength={4000} value={d.question} onChange={(e) => set({ question: e.target.value })} /></Field>
      {mcq ? <fieldset><legend className="mb-2 font-medium">Options <span className="font-normal text-muted">(select the correct one)</span></legend><div className="grid gap-2 sm:grid-cols-2">{d.options.map((o, i) => <div key={o.id} className="flex items-center gap-2.5"><input type="radio" name="live-correct" aria-label={`${o.id} is correct`} className="size-5 shrink-0 accent-brand" checked={d.correctAnswer === o.id} onChange={() => set({ correctAnswer: o.id })} /><span className="w-4 font-medium">{o.id}</span><input className="field" aria-label={`Option ${o.id}`} value={o.text} onChange={(e) => set({ options: d.options.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} /></div>)}</div></fieldset>
        : <><Field label="Language"><input className="field max-w-52" required value={d.language} onChange={(e) => set({ language: e.target.value })} /></Field><div><p className="mb-2 font-medium">Test cases</p>{d.testCases.map((t, i) => { const edit = (p: object) => set({ testCases: d.testCases.map((x, j) => (j === i ? { ...x, ...p } : x)) }); return <div key={i} className="mb-2 grid grid-cols-2 gap-2"><textarea rows={1} className="field font-mono text-sm" aria-label={`Input ${i + 1}`} placeholder="Input" value={t.input} onChange={(e) => edit({ input: e.target.value })} /><textarea rows={1} className="field font-mono text-sm" aria-label={`Expected output ${i + 1}`} placeholder="Expected output" value={t.output} onChange={(e) => edit({ output: e.target.value })} /></div>; })}{d.testCases.length < 5 && <Button size="sm" variant="quiet" onClick={() => set({ testCases: [...d.testCases, { input: "", output: "" }] })}>Add test case</Button>}</div></>}
      <div className="grid gap-5 sm:grid-cols-[8rem_1fr]"><Field label="Marks"><input className="field" type="number" min={1} max={50} required value={Number.isNaN(d.marks) ? "" : d.marks} onChange={(e) => set({ marks: e.target.valueAsNumber })} /></Field><Field label="Explanation (optional)"><input className="field" maxLength={2000} value={d.explanation} onChange={(e) => set({ explanation: e.target.value })} /></Field></div>
      <div className="flex flex-wrap items-center gap-4"><Button type="submit" disabled={pending}>Send to class</Button>{replacing && <p className="text-sm text-muted">This closes the question that&rsquo;s open now.</p>}</div>
    </form></Panel>
  );
}
