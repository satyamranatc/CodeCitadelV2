"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import useSWR from "swr";
import { fmtTimeShort, plural } from "@/lib/format";
import { answerLive, askQuestion, closeQuestion, draftWithAi, endLive, joinLive, markLiveAnswer, sayLive, startLive, unsayLive } from "@/server/actions/live";
import type { LiveRoom as Room, LiveState } from "@/server/live";
import type { LiveCodes } from "@/server/live-lab";
import { ActionButton, CodeInput, ThemeToggle, useAction } from "./client";
import { ChevronLeft, Code2, MessageCircle, Plus, Send, Trash2, X } from "./icons";
import Link from "./link";
import { LabTab, type Shared } from "./live-lab";
import { Avatar, Badge, Button, cx, Empty, Field, LinkButton, LiveDot, Meter, Panel } from "./ui";

type Activity = Room["activities"][number];

const fetcher = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as LiveState & { shared?: LiveCodes }; };
/** Everyone's latest code in the class lab. Opening another lab starts it again. */
function merge(old: Shared | null, next: LiveCodes): Shared {
  const by = old?.key === next.key ? { ...old.by } : {};
  for (const c of next.codes) if (c.at >= (by[c.user]?.at ?? 0)) by[c.user] = c;
  return { key: next.key, by };
}

/**
 * While a class is live, one open stream brings every change, and the code in its lab as people type.
 * If a network blocks streams it asks every 5 seconds instead. Hidden tabs do neither.
 */
function useLive(classId: string, initial: LiveState) {
  const [streaming, setStreaming] = useState(false), [shared, setShared] = useState<Shared | null>(null);
  const { data = initial, error, mutate } = useSWR(`/api/live/${classId}?lab=1`, fetcher, { refreshInterval: streaming ? 0 : 5000, fallbackData: initial, onSuccess: (d) => { if (d.shared) setShared((o) => merge(o, d.shared!)); } });
  const live = data.live;
  useEffect(() => {
    if (!live) return;
    let source: EventSource | undefined, silent: ReturnType<typeof setTimeout> | undefined, blocked = false;
    const stop = () => { clearTimeout(silent); source?.close(); source = undefined; setStreaming(false); };
    const start = () => {
      if (source || blocked || document.hidden) return;
      source = new EventSource(`/api/live/${classId}/stream?lab=1`);
      silent = setTimeout(() => { blocked = true; stop(); }, 10_000);
      source.onmessage = (e) => { clearTimeout(silent); setStreaming(true); void mutate(JSON.parse(e.data) as LiveState, { revalidate: false }); };
      source.addEventListener("code", (e) => setShared((o) => merge(o, JSON.parse((e as MessageEvent<string>).data) as LiveCodes)));
      source.onerror = () => setStreaming(false); // it reconnects by itself; asking covers the gap
    };
    const visible = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener("visibilitychange", visible);
    return () => { document.removeEventListener("visibilitychange", visible); stop(); };
  }, [live, classId, mutate]);
  return { data, error, mutate, shared };
}

/** Before a class: the teacher starts it, and students wait. Both go to the room the moment it is live. */
export function LiveLobby({ classId, canTeach, archived }: { classId: string; canTeach: boolean; archived: boolean }) {
  const router = useRouter(), { data, mutate } = useSWR(`/api/live/${classId}`, fetcher, { refreshInterval: 10_000 }), live = data?.live;
  useEffect(() => { if (live) router.replace(`/live/${classId}`); }, [live, classId, router]);
  if (!canTeach) return <Empty title="No live class right now">This page switches over on its own when your teacher starts.</Empty>;
  return <Empty title="Start a live class" action={!archived && <StartForm classId={classId} refresh={() => void mutate()} />}>{archived ? "Restore this class first." : "It opens on its own page, with a Discussion and a Lab. Students are told on their home page, and attendance is taken as they join."}</Empty>;
}

export type LiveTab = "discussion" | "lab";
/** The live class, on a page of its own: talk and questions on one tab, code on the other. Both stay open, so switching never loses typing. */
export function LiveRoom({ classId, className, me, initial, canTeach, hasAi, tab: first }: { classId: string; className: string; me: string; initial: LiveState; canTeach: boolean; hasAi: boolean; tab: LiveTab }) {
  const { data, error, mutate, shared } = useLive(classId, initial), refresh = () => void mutate();
  const [tab, setTab] = useState(first), joining = useRef(""), room = data.live ? data : null;
  const last = room?.messages.findLast((m) => !m.mine)?.id ?? "", current = room?.activities.find((a) => a.open)?.id ?? "";
  // What was already there when Discussion was last on screen. Anything else gets a dot while the lab is open.
  const [read, setRead] = useState({ last, current });
  if (tab === "discussion" && (read.last !== last || read.current !== current)) setRead({ last, current });
  useEffect(() => {
    if (!room || canTeach || room.joined || joining.current === room.id) return;
    joining.current = room.id; // opening the page is joining, so nobody forgets to press a button
    void joinLive({ id: classId }).then(() => mutate());
  }, [room, canTeach, classId, mutate]);
  const go = (t: LiveTab) => { setTab(t); window.history.replaceState(null, "", `/live/${classId}${t === "lab" ? "?tab=lab" : ""}`); };

  if (!room) return <main id="main" className="mx-auto grid min-h-dvh max-w-2xl content-center px-4"><Empty title="The live class has ended" action={<LinkButton href={`/classes/${classId}`}>Back to {className}</LinkButton>}>{canTeach ? "Attendance and answers are kept on the Live class tab. Students’ code is on the Labs tab." : "Your answers are on the Live class tab. Code you wrote in the lab is saved in your Labs."}</Empty></main>;
  const news = current && current !== read.current ? "New question" : last !== read.last ? "New message" : "";
  const tabs = [["discussion", "Discussion", MessageCircle, news], ["lab", "Lab", Code2, tab !== "lab" && room.lab ? "Open" : ""]] as const;
  return (
    <div className="app flex h-dvh flex-col">
      <header className="shrink-0 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex flex-wrap items-center gap-x-3 px-3 sm:px-5 lg:grid lg:min-h-16 lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-h-14 min-w-0 flex-1 items-center gap-2">
            <Link href={`/classes/${classId}`} className="-ml-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><ChevronLeft className="size-6" aria-hidden /><span className="sr-only">Back to {className}</span></Link>
            <div className="min-w-0 leading-tight"><h1 className="truncate text-base!">{room.title}</h1><p className="truncate text-sm text-muted">{error ? "Reconnecting" : `${plural(room.presentCount, "student")} here, ${room.title.includes(className) ? `started ${fmtTimeShort(room.startedAt)}` : className}`}</p></div>
            <Badge tone="danger"><LiveDot />Live</Badge>
          </div>
          <div role="tablist" aria-label="Live class" className="order-last flex w-full gap-1 rounded-xl bg-sunken p-1 max-lg:mb-3 lg:order-none lg:w-80">{tabs.map(([k, label, Icon, dot]) => (
            <button key={k} type="button" role="tab" id={`tab-${k}`} aria-controls={`panel-${k}`} aria-selected={tab === k} onClick={() => go(k)} className={cx("inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg font-medium transition-colors", tab === k ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}><Icon className="size-4.5" aria-hidden />{label}{dot && <span className="inline-flex text-danger" title={dot}><LiveDot /><span className="sr-only">{dot}</span></span>}</button>
          ))}</div>
          <div className="flex items-center justify-end gap-1"><ThemeToggle className="size-11!" />{canTeach && <ActionButton size="sm" variant="danger" action={async () => { const r = await endLive({ id: classId }); refresh(); return r; }} confirm={{ title: "End the live class?", body: "Any open question and the lab close. Attendance, answers and code are kept.", cta: "End class" }}>End class</ActionButton>}</div>
        </div>
      </header>
      <main id="main" className="min-h-0 flex-1">
        <div role="tabpanel" id="panel-discussion" aria-labelledby="tab-discussion" className={cx("h-full", tab !== "discussion" && "hidden")}><Discussion room={room} classId={classId} canTeach={canTeach} hasAi={hasAi} refresh={refresh} /></div>
        <div role="tabpanel" id="panel-lab" aria-labelledby="tab-lab" className={cx("h-full", tab !== "lab" && "hidden")}><LabTab room={room} classId={classId} me={me} canTeach={canTeach} shared={shared} shown={tab === "lab"} refresh={refresh} /></div>
      </main>
    </div>
  );
}

type Pane = "chat" | "questions" | "people";
/** The conversation has most of the room. Questions and who is here sit beside it, and on a phone each gets the screen in turn. */
function Discussion({ room, classId, canTeach, hasAi, refresh }: { room: Room; classId: string; canTeach: boolean; hasAi: boolean; refresh: () => void }) {
  const current = room.activities.find((a) => a.open), past = room.activities.filter((a) => a !== current), unanswered = !canTeach && current && !current.mine ? current : null;
  const [pane, setPane] = useState<Pane>(unanswered ? "questions" : "chat"), [side, setSide] = useState<Exclude<Pane, "chat">>("questions"), [asking, setAsking] = useState(false);
  const show = (p: Pane) => { setPane(p); if (p !== "chat") setSide(p); };
  const names: [Pane, string][] = [["chat", "Chat"], ["questions", "Questions"], ...(canTeach ? [["people", `Here ${room.presentCount}/${room.roster.length}`] as [Pane, string]] : [])];
  const choice = (on: boolean) => cx("num inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-2 font-medium whitespace-nowrap transition-colors", on ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink");
  const question = (a: Activity) => canTeach ? <TeacherQuestion key={a.id} a={a} classId={classId} present={room.presentCount} refresh={refresh} /> : <StudentQuestion key={a.id} a={a} classId={classId} refresh={refresh} />;
  return (
    <div className="mx-auto flex h-full max-w-[100rem] flex-col gap-3 p-3 sm:p-4">
      <div role="group" aria-label="Show" className="flex shrink-0 rounded-xl bg-line/70 p-1 lg:hidden">{names.map(([k, label]) => <button key={k} type="button" aria-pressed={pane === k} onClick={() => show(k)} className={choice(pane === k)}>{label}{k === "questions" && current && <span className="inline-flex text-danger"><LiveDot /><span className="sr-only">Open question</span></span>}</button>)}</div>
      {unanswered && pane === "chat" && <button type="button" onClick={() => show("questions")} className="flex shrink-0 items-center gap-3 rounded-xl border border-brand bg-brand-soft px-4 py-3 text-left lg:hidden"><span className="min-w-0 flex-1"><span className="block text-sm text-brand-strong">New question</span><span className="block truncate font-medium">{unanswered.question}</span></span><span className="font-medium text-brand-strong">Answer</span></button>}
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_26rem] xl:grid-cols-[minmax(0,1fr)_32rem]">
        <div className={cx("min-h-0", pane !== "chat" && "max-lg:hidden")}><Chat classId={classId} messages={room.messages} canTeach={canTeach} refresh={refresh} /></div>
        <aside className={cx("flex min-h-0 flex-col gap-3", pane === "chat" && "max-lg:hidden")}>
          {canTeach && <div role="group" aria-label="Beside the chat" className="flex shrink-0 rounded-xl bg-line/70 p-1 max-lg:hidden">{names.slice(1).map(([k, label]) => <button key={k} type="button" aria-pressed={side === k} onClick={() => show(k)} className={choice(side === k)}>{label}</button>)}</div>}
          <div className={cx("min-h-0 flex-1 space-y-4 overflow-y-auto", side !== "questions" && "hidden")}>
            {canTeach && !asking && <Button className="w-full" onClick={() => setAsking(true)}><Plus aria-hidden />Ask a question</Button>}
            {/* Kept while closed, so a half-written question is still there. */}
            {canTeach && <div className={cx(!asking && "hidden")}><Ask classId={classId} hasAi={hasAi} replacing={Boolean(current)} refresh={refresh} close={() => setAsking(false)} /></div>}
            {current ? question(current) : !canTeach && <Empty title="No question right now">When your teacher asks one, it appears here by itself.</Empty>}
            {past.length > 0 && <section><h2 className="mb-3 text-base!">Earlier questions</h2><div className="space-y-4">{past.map(question)}</div></section>}
            {canTeach && !asking && !room.activities.length && <p className="px-6 py-10 text-center text-muted">Ask a multiple choice or coding question. Answers and the class&rsquo;s result show up here.</p>}
          </div>
          {canTeach && side === "people" && <People room={room} />}
        </aside>
      </div>
    </div>
  );
}

function People({ room }: { room: Room }) {
  const here = room.roster.filter((s) => s.present), away = room.roster.filter((s) => !s.present), share = room.roster.length ? (here.length / room.roster.length) * 100 : 0;
  return (
    <Panel className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="border-b border-line p-5"><p className="mb-3"><strong className="num text-2xl font-semibold">{here.length}</strong> <span className="text-muted">of {plural(room.roster.length, "student")} here today</span></p><Meter value={share} label={`${Math.round(share)}% here`} /></div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">{([["Here", here], ["Not here yet", away]] as const).map(([title, list]) => list.length > 0 && <section key={title}><h3 className="mb-1.5 text-sm! text-muted">{title}</h3><ul>{list.map((s) => <li key={s.id} className={cx("flex items-center gap-3 py-1.5", !s.present && "text-muted")}><Avatar name={s.name} photo={s.photo} className={cx("size-9 text-sm", !s.present && "opacity-50")} /><span className="truncate">{s.name}</span></li>)}</ul></section>)}</div>
    </Panel>
  );
}

/** Messages this close together from one person read as one turn, under one name. */
const TURN_MS = 5 * 60_000;
/** What the class is saying. It follows the newest message unless someone has scrolled up to read. */
function Chat({ classId, messages, canTeach, refresh }: { classId: string; messages: Room["messages"]; canTeach: boolean; refresh: () => void }) {
  const [text, setText] = useState(""), [sending, setSending] = useState(false), list = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), end = useRef(true);
  useEffect(() => {
    // Also runs when the chat comes back on screen, since a hidden box can't be scrolled.
    const l = list.current!, down = new ResizeObserver(() => { if (end.current) l.scrollTop = l.scrollHeight; });
    down.observe(l); down.observe(inner.current!);
    return () => down.disconnect();
  }, []);
  const send = async () => {
    const said = text.trim();
    if (!said || sending) return;
    setSending(true); end.current = true;
    const r = await sayLive({ id: classId, text: said }).catch(() => ({ ok: false as const, message: "Couldn't reach the server. Check your connection and try again." }));
    setSending(false);
    if (!r.ok) return void toast.error(r.message);
    setText(""); refresh();
  };
  return (
    <section aria-label="Class chat" className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <div ref={list} onScroll={(e) => { const l = e.currentTarget; if (l.clientHeight) end.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }} role="log" aria-label="Messages" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto">
        <div ref={inner} className="mx-auto flex min-h-full max-w-3xl flex-col justify-end px-4 py-5 sm:px-6">
          {messages.length ? messages.map((m, i) => {
            const before = messages[i - 1], more = before && before.name === m.name && before.mine === m.mine && before.staff === m.staff && m.at - before.at < TURN_MS;
            return (
              <div key={m.id} className={cx("group relative -mx-2 flex gap-3 rounded-lg px-2 hover:bg-sunken", more ? "py-0.5" : "mt-3 py-1 first:mt-0")}>
                {more ? <span className="w-9 shrink-0" /> : <Avatar name={m.name} className="mt-0.5 size-9 text-sm" />}
                <div className="min-w-0 flex-1 pr-9">{!more && <p className="flex items-center gap-2"><span className="truncate font-medium">{m.mine ? "You" : m.name}</span>{m.staff && <Badge tone="brand">Teacher</Badge>}<span className="num text-sm whitespace-nowrap text-muted">{fmtTimeShort(m.at)}</span></p>}
                  <p className="break-words whitespace-pre-wrap">{m.text}</p></div>
                {(m.mine || canTeach) && <ActionButton size="sm" variant="quiet" className="absolute! top-0 right-0 min-h-8! px-2! text-muted! transition-opacity focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100" action={async () => { const r = await unsayLive({ id: classId, messageId: m.id }); refresh(); return r; }}><Trash2 aria-hidden /><span className="sr-only">Remove message</span></ActionButton>}
              </div>
            );
          }) : <div className="m-auto max-w-sm text-center"><span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-brand-soft text-brand"><MessageCircle className="size-6" aria-hidden /></span><h2 className="text-lg!">{canTeach ? "Start the discussion" : "Say something to the class"}</h2><p className="mt-1 text-muted">{canTeach ? "Students’ doubts show up here, and everyone sees your replies." : "Stuck on something? Ask here. Your teacher and the whole class can see it."}</p></div>}
        </div>
      </div>
      <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); void send(); }}><div className="mx-auto flex max-w-3xl items-end gap-2 sm:px-3">
        <textarea className="field max-h-32 resize-none [field-sizing:content]" rows={1} maxLength={1000} aria-label="Your message" placeholder="Message the class" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} />
        <Button type="submit" disabled={sending || !text.trim()}><Send aria-hidden /><span className="max-sm:sr-only">Send</span></Button>
      </div></form>
    </section>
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
    <Panel className={cx("p-5", a.open && "border-brand!")}>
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
    <Panel className={cx("p-5", a.open && "border-brand!")}>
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
function Ask({ classId, hasAi, replacing, refresh, close }: { classId: string; hasAi: boolean; replacing: boolean; refresh: () => void; close: () => void }) {
  const { pending, run } = useAction(); const [d, setD] = useState(blank), [prompt, setPrompt] = useState("");
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p })), mcq = d.type === "mcq";
  const draft = () => run(() => draftWithAi({ type: d.type, prompt, language: d.language }), (r) => { if (r) { set(r as Partial<Draft>); setPrompt(""); } });
  const send = () => { const { options, correctAnswer, language, starterCode, testCases, ...rest } = d; run(() => askQuestion({ id: classId, ...rest, ...(mcq ? { options: options.filter((o) => o.text.trim()), correctAnswer } : { language, starterCode, testCases: testCases.filter((t) => t.output.trim()) }) }), () => { setD(blank(d.type, d.language)); close(); refresh(); }); };
  return (
    <Panel className="p-5"><form className="space-y-5" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <div className="space-y-3"><div className="flex items-center justify-between gap-3"><h2 className="text-lg!">Ask the class</h2><button type="button" onClick={close} className="-mr-2 grid size-10 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink"><X className="size-5" aria-hidden /><span className="sr-only">Close</span></button></div><fieldset className="flex gap-5"><legend className="sr-only">Question type</legend>{(["mcq", "practical"] as const).map((t) => <label key={t} className="flex items-center gap-2 font-medium"><input type="radio" name="asktype" className="size-4.5 accent-brand" checked={d.type === t} onChange={() => set({ type: t, marks: t === "mcq" ? 1 : 5 })} />{t === "mcq" ? "Multiple choice" : "Coding"}</label>)}</fieldset></div>
      {hasAi && <div className="flex flex-col gap-2 rounded-lg bg-sunken p-3 sm:flex-row"><input className="field" aria-label="What should the question be about?" placeholder="Describe a question, e.g. list slicing with negative steps" value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (prompt.trim()) draft(); } }} maxLength={2000} /><Button variant="secondary" disabled={pending || !prompt.trim()} onClick={draft}>Draft with AI</Button></div>}
      <Field label="Question"><textarea className="field" rows={3} required maxLength={4000} value={d.question} onChange={(e) => set({ question: e.target.value })} /></Field>
      {mcq ? <fieldset><legend className="mb-2 font-medium">Options <span className="font-normal text-muted">(select the correct one)</span></legend><div className="grid gap-2">{d.options.map((o, i) => <div key={o.id} className="flex items-center gap-2.5"><input type="radio" name="live-correct" aria-label={`${o.id} is correct`} className="size-5 shrink-0 accent-brand" checked={d.correctAnswer === o.id} onChange={() => set({ correctAnswer: o.id })} /><span className="w-4 font-medium">{o.id}</span><input className="field" aria-label={`Option ${o.id}`} value={o.text} onChange={(e) => set({ options: d.options.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} /></div>)}</div></fieldset>
        : <><Field label="Language"><input className="field max-w-52" required value={d.language} onChange={(e) => set({ language: e.target.value })} /></Field><div><p className="mb-2 font-medium">Test cases</p>{d.testCases.map((t, i) => { const edit = (p: object) => set({ testCases: d.testCases.map((x, j) => (j === i ? { ...x, ...p } : x)) }); return <div key={i} className="mb-2 grid grid-cols-2 gap-2"><textarea rows={1} className="field font-mono text-sm" aria-label={`Input ${i + 1}`} placeholder="Input" value={t.input} onChange={(e) => edit({ input: e.target.value })} /><textarea rows={1} className="field font-mono text-sm" aria-label={`Expected output ${i + 1}`} placeholder="Expected output" value={t.output} onChange={(e) => edit({ output: e.target.value })} /></div>; })}{d.testCases.length < 5 && <Button size="sm" variant="quiet" onClick={() => set({ testCases: [...d.testCases, { input: "", output: "" }] })}>Add test case</Button>}</div></>}
      <div className="grid gap-5 sm:grid-cols-[8rem_1fr]"><Field label="Marks"><input className="field" type="number" min={1} max={50} required value={Number.isNaN(d.marks) ? "" : d.marks} onChange={(e) => set({ marks: e.target.valueAsNumber })} /></Field><Field label="Explanation (optional)"><input className="field" maxLength={2000} value={d.explanation} onChange={(e) => set({ explanation: e.target.value })} /></Field></div>
      <div className="flex flex-wrap items-center gap-4"><Button type="submit" disabled={pending}>Send to class</Button>{replacing && <p className="text-sm text-muted">This closes the question that&rsquo;s open now.</p>}</div>
    </form></Panel>
  );
}
