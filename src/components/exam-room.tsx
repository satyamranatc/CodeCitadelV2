"use client";
import { ArrowLeft, ArrowRight, Bookmark, Check as CheckIcon, CloudOff, Maximize, RefreshCw, Grid } from "./icons";
import Link from "./link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { FINAL_HEARTBEAT_MS, HEARTBEAT_MS, isLeaving, MAX_LEAVES, SAME_LEAVE_MS, type Signal } from "@/lib/exam-core";
import { fmtClock, plural } from "@/lib/format";
import { beginAttempt } from "@/server/actions/exams";
import type { Paper } from "@/server/exams";
import { Ask } from "./ask";
import { CodeView } from "./code-view";
import { Modal } from "./client";
import { ExamLab, startOf } from "./exam-lab";
import { Folded, HandedIn, markHandedIn, settled, Tick, Unfold, UNFOLDS_MS, type Built } from "./exam-moments";
import { Gate } from "./gate";
import { Button, buttonClass, cx } from "./ui";
import { useProctor } from "./use-proctor";

type Patch = { selected?: string | null; code?: string; marked?: boolean };
type Reply = { state: "ok"; deadline: number; serverNow: number; violations: number; leaves?: number; notices: { id: string; text: string }[] } | { state: "submitted"; reason: string } | { state: "moved" };

/** Was something answered? Code counts as soon as there is any. */
const answeredOne = (x: Paper["questions"][number]) => (x.practical ? Boolean(x.answerCode?.trim()) : Boolean(x.selected));

/** Per tab, so a second tab or phone counts as another device, but a reload does not. */
function deviceId() {
  try {
    const saved = sessionStorage.getItem("device");
    if (saved) return saved;
    const id = crypto.randomUUID(); sessionStorage.setItem("device", id); return id;
  } catch { return crypto.randomUUID(); }
}
const unsaved = {
  read(id: string): Record<string, Patch> { try { return JSON.parse(localStorage.getItem(`unsaved:${id}`) ?? "{}"); } catch { return {}; } },
  write(id: string, v: Record<string, Patch>) { try { if (Object.keys(v).length) localStorage.setItem(`unsaved:${id}`, JSON.stringify(v)); else localStorage.removeItem(`unsaved:${id}`); } catch {} },
};
/** In full screen, Chrome and Edge then let Escape reach the page, so one wrong key isn't counted as leaving. Holding Escape still leaves. */
const enterFullscreen = () => document.documentElement.requestFullscreen?.().then(() => (navigator as { keyboard?: { lock?: (keys: string[]) => Promise<void> } }).keyboard?.lock?.(["Escape"])).catch(() => {});

export function ExamRoom({ examId, title, minutes, monitored, resuming, word = "exam", built }: { examId: string; title: string; minutes: number; monitored: boolean; resuming: boolean; word?: "exam" | "quiz"; /** Their citadel before this exam, for those who have one. */ built: Built | null }) {
  const [paper, setPaper] = useState<Paper | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState("");
  const folded = useRef<HTMLDivElement>(null), [sheet, setSheet] = useState<{ from: DOMRect; turn: "open" | "away" | "back" } | null>(null);
  const leave = (turn: "away" | "back") => { setSheet((s) => s && { ...s, turn }); setTimeout(() => setSheet(null), 400); };
  async function start() {
    setBusy(true); setProblem("");
    const full = monitored ? enterFullscreen() : undefined; // must happen inside the click, before any await
    // The clock starts when the questions are asked for, so the paper unfolds first. Someone coming back has a clock that runs already, and waits for nothing.
    if (!resuming) {
      await settled(full);
      const from = folded.current?.getBoundingClientRect();
      if (from && !matchMedia("(prefers-reduced-motion: reduce)").matches) { setSheet({ from, turn: "open" }); await new Promise((r) => setTimeout(r, UNFOLDS_MS)); }
    }
    try {
      const device = deviceId(), r = await beginAttempt({ examId, deviceId: device });
      if (!r.ok || !r.data) { leave("back"); setProblem(r.message ?? "The exam couldn't start. Try again."); if (document.fullscreenElement) document.exitFullscreen(); }
      else {
        // Answers typed while offline in an earlier load of this page are newer than the server's copy.
        const kept = unsaved.read(r.data.attemptId);
        setPaper({ ...r.data, questions: r.data.questions.map((q) => { const p = kept[q.id]; return p ? { ...q, selected: p.selected !== undefined ? p.selected : q.selected, answerCode: p.code ?? q.answerCode, marked: p.marked ?? q.marked } : q; }) }); leave("away");
      }
    } catch { leave("back"); setProblem("Couldn't reach the server. Check your connection and try again."); }
    setBusy(false);
  }
  const opening = sheet && <Unfold from={sheet.from} turn={sheet.turn} />;
  if (paper) return <><Room paper={paper} word={word} built={built} />{opening}</>;
  return (
    <><Gate title={title} art={resuming ? undefined : <Folded ref={folded} />}>
      <p className="mt-3 text-muted">{resuming ? "Your timer is already running. Your saved answers are waiting." : `Your ${minutes} minutes start when you press the button.`} {monitored && `The exam opens in full screen. You get a warning each time you leave, and leaving more than ${MAX_LEAVES} times ends it.`}</p>
      {problem && <p role="alert" className="mt-5 rounded-lg bg-danger-soft p-4 text-danger">{problem}</p>}
      <div className="mt-8 flex gap-3 max-sm:*:flex-1"><Button onClick={start} disabled={busy}>{busy ? "Opening" : `${resuming ? "Continue" : "Start"} ${word}`}</Button><Link href={`/exams/${examId}`} className={buttonClass("secondary")}>Go back</Link></div>
    </Gate>{opening}</>
  );
}

function Room({ paper, word, built }: { paper: Paper; word: string; built: Built | null }) {
  const router = useRouter();
  const [questions, setQuestions] = useState(paper.questions), first = Math.max(0, paper.questions.findIndex((x) => !x.practical)), [index, setIndex] = useState(first);
  const [save, setSave] = useState<"saved" | "saving" | "offline">("saved");
  const [end, setEnd] = useState<null | "submitting" | { reason: string } | "moved">(null);
  const [violations, setViolations] = useState(paper.violations), [notice, setNotice] = useState<{ id: string; text: string } | null>(null);
  const clock = useRef({ deadline: paper.deadline, offset: 0 }), [left, setLeft] = useState(paper.deadline - paper.serverNow);
  const [way, setWay] = useState(1), [asking, setAsking] = useState(false), [picked, setPicked] = useState(""), [had] = useState(left);
  const gone = useRef({ count: paper.leaves, at: 0 }), [warned, setWarned] = useState(0), spot = useRef<Record<string, number>>({});
  const net = useRef({ dirty: {} as Record<string, Patch>, signals: [] as { type: Signal; at: number; durationMs: number; detail: string }[], sending: false, again: false, failed: false, sentAt: 0, index: first, ended: false, seen: new Set<string>(), timer: undefined as ReturnType<typeof setTimeout> | undefined });

  const finish = useCallback((reason: string) => {
    net.current.ended = true; unsaved.write(paper.attemptId, {});
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (reason === "student" || reason === "time") markHandedIn(paper.attemptId);
    setEnd({ reason });
  }, [paper.attemptId]);

  const again = useRef(() => {});
  /** Sends what's waiting. Anything that doesn't get through goes back in the queue. */
  const send = useCallback(async (path: "pulse" | "submit"): Promise<boolean> => {
    const n = net.current;
    if (n.ended) return true;
    if (n.sending) { n.again = true; return false; }
    n.sending = true; n.again = false; n.sentAt = Date.now();
    const answers = n.dirty, signals = n.signals.slice(0, 100);
    n.dirty = {}; n.signals = n.signals.slice(100);
    if (Object.keys(answers).length) setSave("saving");
    const body = JSON.stringify({ deviceId: deviceId(), current: n.index, answers: Object.entries(answers).map(([questionId, a]) => ({ questionId, ...a })), signals: signals.map((s) => ({ type: s.type, agoMs: Math.max(0, Date.now() - s.at), durationMs: s.durationMs, detail: s.detail })) });
    let ok = false;
    try {
      const res = await fetch(`/api/attempts/${paper.attemptId}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: body.length < 60_000 });
      if (!res.ok) throw Object.assign(new Error((await res.json().catch(() => null))?.message ?? ""), { status: res.status });
      const r = (await res.json()) as Reply | { ok: true };
      ok = true;
      if (path === "submit") finish("student");
      else if ("state" in r) {
        if (r.state === "submitted") finish(r.reason);
        else if (r.state === "moved") { n.ended = true; setEnd("moved"); }
        else {
          clock.current = { deadline: r.deadline, offset: r.serverNow - Date.now() };
          setViolations(r.violations);
          // The server keeps the count, so a reload or another device doesn't start it again.
          if (r.leaves !== undefined && r.leaves !== gone.current.count) { gone.current.count = r.leaves; setWarned((w) => (w ? r.leaves! : w)); }
          const fresh = r.notices.filter((x) => !n.seen.has(x.id)); r.notices.forEach((x) => n.seen.add(x.id));
          if (fresh.length) setNotice(fresh[fresh.length - 1]!);
        }
      }
      setSave("saved");
    } catch (e) {
      const merged = { ...answers };
      for (const [k, v] of Object.entries(n.dirty)) merged[k] = { ...merged[k], ...v };
      n.dirty = merged; n.signals = [...signals, ...n.signals];
      setSave("offline");
      if (path === "submit") toast.error((e as Error).message || "Not submitted yet. Check your connection and press Submit again. Your answers are kept on this device.");
    }
    n.sending = false; n.failed = !ok;
    if (!n.ended) unsaved.write(paper.attemptId, n.dirty);
    if (ok && n.again && !n.ended) again.current();
    return ok;
  }, [finish, paper.attemptId]);

  useEffect(() => { again.current = () => void send("pulse"); }, [send]);
  const soon = useCallback((ms: number) => { const n = net.current; clearTimeout(n.timer); n.timer = setTimeout(() => void send("pulse"), ms); }, [send]);
  const report = useCallback((type: Signal, durationMs = 0, detail = "") => {
    const n = net.current;
    if (n.ended || end === "submitting") return;
    n.signals.push({ type, at: Date.now(), durationMs, detail });
    if (isLeaving(type) && Date.now() - gone.current.at > SAME_LEAVE_MS) { gone.current = { count: gone.current.count + 1, at: Date.now() }; setWarned(gone.current.count); }
    if (isLeaving(type)) void send("pulse"); else soon(300); // timers slow down in hidden tabs, so that one goes now
  }, [send, soon, end]);

  const active = end === null;
  const strict = paper.monitoring === "strict";
  const full = useProctor({ on: active && paper.monitoring !== "off", strict, report, ownText: (t) => questions.some((q) => q.practical && ((q.answerCode ?? startOf(paper.language, q.code)).includes(t.trim()) || q.code.includes(t.trim()))) });

  const submit = useCallback(async () => {
    setEnd("submitting");
    const n = net.current;
    clearTimeout(n.timer);
    for (let i = 0; i < 40 && n.sending; i++) await new Promise((r) => setTimeout(r, 100)); // let a save in progress land first
    if (!(await send("submit")) && !n.ended) setEnd(null);
  }, [send]);

  useEffect(() => {
    if (paper.questions.length) Object.assign(net.current.dirty, unsaved.read(paper.attemptId));
    soon(0);
    const n = net.current;
    // Every save already counts as checking in, so this only speaks up after a quiet spell. It's quicker
    // near the end, so added time arrives before the exam closes, and after a failed save.
    const beat = setInterval(() => {
      const nearEnd = clock.current.deadline - (Date.now() + clock.current.offset) < 120_000;
      if (Date.now() - n.sentAt >= (n.failed || nearEnd ? FINAL_HEARTBEAT_MS : HEARTBEAT_MS)) void send("pulse");
    }, 2500);
    return () => { clearInterval(beat); clearTimeout(n.timer); };
  }, [send, soon, paper]);
  useEffect(() => {
    if (!active) return;
    let retryAt = 0;
    const spread = Math.random() * 3000; // a class runs out of time together; this keeps it from submitting in one instant
    const t = setInterval(() => {
      const ms = clock.current.deadline - (Date.now() + clock.current.offset);
      setLeft(ms);
      if (ms <= -spread && Date.now() >= retryAt) { retryAt = Date.now() + 4000; void submit(); }
    }, 500);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => { clearInterval(t); window.removeEventListener("beforeunload", warn); };
  }, [active, submit]);
  // An exam the student finished, or wrote until the time was up, adds a block to their citadel. One that was ended for them gets no show.
  const show = Boolean(built && end && typeof end === "object" && (end.reason === "student" || end.reason === "time"));
  // Straight to the result. If that takes unusually long, the button is there to press.
  useEffect(() => { if (!show && end && typeof end === "object" && end.reason !== "left") router.replace(`/attempts/${paper.attemptId}`); }, [end, show, router, paper.attemptId]);

  if (end === "moved") return <Gate title="This exam is open somewhere else"><p className="mt-3 text-muted">You opened it on another device or tab, so this one has stopped saving. Your teacher can see this.</p><Button className="mt-8 self-start" onClick={() => location.reload()}>Use this device instead</Button></Gate>;
  if (end && typeof end === "object" && end.reason === "left") return <Gate title={`Your ${word} has ended`}><p className="mt-3 text-muted">You left it more than {MAX_LEAVES} times. The answers you had saved were handed in, and your teacher can see what happened.</p><a href={`/attempts/${paper.attemptId}`} className={cx(buttonClass(), "mt-8 self-start")}>See your result</a></Gate>;
  if (show) return <HandedIn answers={questions.map(answeredOne)} built={built!} href={`/attempts/${paper.attemptId}`} late={left <= 0} />;
  if (end && typeof end === "object") return (
    <main className="grid min-h-dvh place-items-center px-4 text-center"><div role="status" className="animate-[pop_260ms_ease-out]"><span className="mx-auto grid size-20 place-items-center rounded-full bg-brand-soft text-brand"><CheckIcon filled className="size-11 animate-[burst_420ms_ease-out]" /></span><h1 className="mt-6 text-2xl">Submitted</h1><p className="mt-1.5 text-muted">Opening your result</p><a href={`/attempts/${paper.attemptId}`} className="mt-6 inline-flex min-h-11 animate-[fade_300ms_4s_backwards] items-center font-medium text-brand-strong underline">Open it now</a></div></main>
  );

  const q = questions[index]!, done = answeredOne;
  const mustReturn = strict && !full;
  // Choosing an answer and writing code are two kinds of work, so a paper with both gets a tab for each. A paper with one kind has no tabs.
  const groups = [false, true].map((practical) => ({ practical, name: practical ? "Coding" : "MCQ", at: questions.flatMap((x, i) => (x.practical === practical ? [i] : [])) })).filter((g) => g.at.length), group = groups.find((g) => g.practical === q.practical)!, nth = group.at.indexOf(index), other = groups.find((g) => g !== group), after = groups[groups.indexOf(group) + 1];
  const answered = questions.filter(done).length, mine = group.at.filter((i) => done(questions[i]!)).length, flagged = questions.filter((x) => x.marked).length;
  function change(patch: Patch) {
    // The starter code was already there, so it isn't something that just appeared.
    const before = q.answerCode ?? startOf(paper.language, q.code ?? "");
    if (patch.code !== undefined) {
      const added = patch.code.length - before.length, n = net.current;
      const pasted = n.signals.some((s) => s.type === "paste" && Date.now() - s.at < 1000);
      // Tools that type answers in for you don't fire a paste event, but they do add a lot at once.
      if (added > 150 && !pasted && patch.code !== startOf(paper.language, q.code) && paper.monitoring !== "off") queueMicrotask(() => report("large_insert", 0, `${added} characters`));
    }
    setQuestions((all) => all.map((x, i) => (i === index ? { ...x, selected: patch.selected !== undefined ? patch.selected : x.selected, answerCode: patch.code ?? x.answerCode, marked: patch.marked ?? x.marked } : x)));
    const n = net.current;
    n.dirty[q.id] = { ...n.dirty[q.id], ...patch };
    unsaved.write(paper.attemptId, n.dirty);
    setSave((s) => (s === "offline" ? s : "saving"));
    soon(patch.code !== undefined ? 3000 : 1200);
  }
  const go = (i: number) => { if (i < 0 || i >= questions.length || i === index) return; setPicked(""); setWay(i > index ? 1 : -1); spot.current[String(q.practical)] = index; net.current.index = i; setIndex(i); window.scrollTo({ top: 0 }); };
  const step = (by: number) => { const to = group.at[nth + by]; if (to !== undefined) go(to); }, open = (g: (typeof groups)[number]) => go(spot.current[String(g.practical)] ?? g.at[0]!);
  const ended = nth === group.at.length - 1, last = ended && !after, pick = (id: string) => { setPicked(q.selected === id ? "" : `${q.id}${id}`); change({ selected: q.selected === id ? null : id }); };
  // Letters or numbers choose, arrows move. Not while typing code, and not while a dialog is open.
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || asking || warned > 0 || mustReturn || !active || (e.target as HTMLElement).closest("textarea, input, select, [role=tab]")) return;
    const n = "abcdefgh".indexOf(e.key.toLowerCase()), i = n >= 0 && e.key.length === 1 ? n : /^[1-8]$/.test(e.key) ? Number(e.key) - 1 : -1, option = q.practical ? undefined : q.options[i];
    if (option) { if (q.selected !== option.id) pick(option.id); } else if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1); else return;
    e.preventDefault();
  };
  // A press is needed to open full screen, and this is one.
  const back = () => { setWarned(0); if (!document.fullscreenElement) void enterFullscreen(); };
  // One soft beat when each of these moments comes, and none when the exam was that short to begin with.
  const low = left < 5 * 60_000, beat = left < 60_000 ? had >= 60_000 && "clock-one" : low && had >= 5 * 60_000 && "clock-five";
  const palette = (then?: () => void) => <ol className="mt-4 grid grid-cols-6 gap-2.5 lg:grid-cols-5 lg:gap-2">{group.at.map((i, k) => [questions[i]!, i, k] as const).map(([x, i, k]) => <li key={x.id}><button onClick={() => { go(i); then?.(); }} aria-current={i === index ? "step" : undefined} data-done={done(x) ? "" : undefined} aria-label={`Question ${k + 1}, ${done(x) ? "answered" : "not answered"}${x.marked ? ", marked to check" : ""}`} className={cx("num relative isolate grid aspect-square w-full place-items-center rounded-lg bg-sunken font-medium transition-[color,scale,box-shadow] duration-200 hover:scale-105 active:scale-95", done(x) ? "text-on-brand" : "text-ink", i === index && "ring-2 ring-ink ring-offset-2 ring-offset-surface")}><span aria-hidden className="square-fill" />{k + 1}{x.marked && <span className="absolute -top-1 -right-1 size-3 animate-[burst_320ms_ease-out] rounded-full border-2 border-surface bg-gold-mark" />}</button></li>)}</ol>;
  const watched = paper.monitoring !== "off" && <p className="mt-5 border-t border-line pt-4 text-sm text-muted">{violations ? `${plural(violations, "alert")} recorded${strict && paper.violationLimit ? `. The exam is submitted at ${paper.violationLimit}.` : "."}` : "Monitoring is on. No alerts so far."}</p>;

  return (
    <div className={cx("app flex min-h-dvh flex-col", q.practical && !mustReturn && "lg:h-dvh lg:min-h-[40rem]", strict && "select-none [&_textarea]:select-text")}><Keys on={onKey} />
      <header className="sticky top-0 z-20 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
        <div className={cx("mx-auto flex items-center gap-2.5 px-4 py-2 sm:gap-4 sm:px-8 sm:py-2.5", q.practical ? "max-w-[110rem]" : "max-w-6xl")}>
          <div className="min-w-0 flex-1"><h1 className="truncate text-[0.9375rem]! leading-snug sm:text-lg!">{paper.title}</h1>
            <p className="flex items-center gap-1.5 text-sm text-muted" role="status">{save === "saved" ? <><CheckIcon className="size-4 text-brand" />Saved</> : save === "saving" ? <><RefreshCw className="size-4" />Saving</> : <span className="flex items-center gap-1.5 text-warn"><CloudOff className="size-4" />Offline, answers kept here</span>}</p></div>
          <p className={cx("num rounded-xl px-2 py-1 text-xl font-semibold transition-colors duration-500 [font-stretch:110%] sm:px-3 sm:text-2xl", low && "bg-danger-soft text-danger", beat)} aria-label="Time left">{fmtClock(left)}</p>
          <span className="sr-only" aria-live="assertive">{low && left > 4.9 * 60_000 ? "Five minutes left" : left < 60_000 && left > 55_000 ? "One minute left" : ""}</span>
          <Modal title={`Submit your ${word}?`} open={asking} onOpenChange={setAsking} trigger={<Button disabled={end === "submitting"} className={cx(!last && answered < questions.length && "max-lg:border-line! max-lg:bg-surface! max-lg:text-brand-strong!", "max-sm:px-3.5!")}>{end === "submitting" ? "Submitting" : "Submit"}</Button>}>{(close) => <><p>{groups.length > 1 ? groups.map((g) => `${g.name}: ${g.at.filter((i) => done(questions[i]!)).length} of ${g.at.length} answered.`).join(" ") : <>You&rsquo;ve answered {answered} of {plural(questions.length, "question")}.</>}{flagged > 0 && ` ${plural(flagged, "question is", "questions are")} marked to check again.`}</p><p className="mt-1 text-muted">You can&rsquo;t change your answers after this.</p><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={close}>Keep working</Button><Button onClick={() => { close(); void submit(); }}>Submit {word}</Button></div></>}</Modal>
        </div>
        {groups.length > 1 && <div role="tablist" aria-label="Parts of the exam" className={cx("mx-auto flex gap-2 px-4 pb-2.5 sm:px-8", q.practical ? "max-w-[110rem]" : "max-w-6xl")}>{groups.map((g) => { const on = g === group, n = g.at.filter((i) => done(questions[i]!)).length; return <button key={g.name} type="button" role="tab" aria-selected={on} tabIndex={on ? 0 : -1} onClick={() => !on && open(g)} onKeyDown={(e) => { if (/^Arrow(Left|Right)$/.test(e.key) && other) { e.preventDefault(); open(other); (e.currentTarget.parentElement!.children[groups.indexOf(other)] as HTMLElement).focus(); } }} className={cx("inline-flex min-h-11 items-center justify-center gap-2.5 rounded-xl px-4 font-semibold transition-colors duration-200 max-sm:flex-1 sm:min-w-36", on ? "bg-brand text-on-brand" : "bg-sunken text-muted hover:text-ink")}>{g.name}<span className={cx("num text-sm font-medium", on ? "opacity-85" : "")}>{n} of {g.at.length}<span className="sr-only"> answered</span></span></button>; })}</div>}
        {/* One mark for each question, so what was skipped shows at a glance. A long paper gets a plain bar. */}
        {questions.length <= 30 ? <div aria-hidden className="mx-auto flex max-w-6xl gap-1 px-4 pb-2.5 sm:px-8 lg:hidden">{group.at.map((i) => [questions[i]!, i] as const).map(([x, i]) => <span key={x.id} className={cx("h-1.5 flex-1 rounded-full transition-colors duration-300", x.marked ? "bg-gold-mark" : done(x) ? "bg-brand" : i === index ? "bg-brand-mid" : "bg-line")} />)}</div> : null}
        <div className={cx("h-1 bg-line", questions.length <= 30 && "max-lg:hidden")} role="progressbar" aria-label="Questions answered" aria-valuenow={answered} aria-valuemin={0} aria-valuemax={questions.length}><div className="h-full origin-left rounded-r-full bg-brand transition-transform duration-500 ease-out" style={{ transform: `scaleX(${answered / questions.length})` }} /></div>
      </header>
      {mustReturn ? <main className="mx-auto max-w-md px-4 py-24"><h2 className="text-2xl">Go back to full screen to continue</h2><p className="mt-2 text-muted">Your timer is still running. Leaving full screen was recorded.</p><Button className="mt-6" onClick={enterFullscreen}><Maximize />Return to full screen</Button></main> : (
        <main className={cx("mx-auto grid w-full flex-1 gap-x-12 gap-y-8 px-4 py-4 max-sm:pb-8 sm:px-8", q.practical ? "max-w-[110rem] sm:py-5 lg:min-h-0 lg:grid-rows-[minmax(0,1fr)]" : "max-w-6xl sm:py-8 lg:grid-cols-[minmax(0,1fr)_17.5rem]")}>
          <div className={cx("flex min-w-0 flex-col", q.practical ? "lg:min-h-0" : "lg:justify-center")}>
            {notice && <div role="alert" className="mb-6 flex animate-[pop_240ms_ease-out] items-start justify-between gap-4 rounded-xl bg-gold-soft p-4 text-gold"><p><strong className="font-semibold">Your teacher:</strong> {notice.text}</p><button className="font-medium underline" onClick={() => setNotice(null)}>Dismiss</button></div>}
            <div key={q.id} className={cx("question", q.practical && "lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(22rem,5fr)_minmax(0,8fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-5")} style={{ "--way": way } as CSSProperties}>
              <div className={cx("max-sm:rounded-2xl max-sm:border max-sm:border-line max-sm:bg-surface max-sm:p-4 max-sm:pt-2", q.practical && "rounded-2xl border border-line bg-surface p-5 pt-3 lg:overflow-y-auto lg:p-6 lg:pt-4")}><div className="flex items-center justify-between gap-3"><p className="text-muted"><span className="font-semibold text-ink">Question {nth + 1}</span><span className="max-sm:hidden"> of {group.at.length}</span><span className="max-sm:ml-2">{<span className="max-sm:hidden">, </span>}{plural(q.marks, "mark")}</span></p><button aria-pressed={q.marked} onClick={() => change({ marked: !q.marked })} className={cx("flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-medium transition-[background-color,color,scale] active:scale-95 max-sm:-mr-2 max-sm:text-sm", q.marked ? "bg-gold-soft text-gold" : "text-muted hover:bg-surface hover:text-ink")}><Bookmark key={String(q.marked)} filled={q.marked} className={cx("size-5", q.marked && "animate-[burst_320ms_ease-out]")} />{q.marked ? "Marked to check" : "Check later"}</button></div>
              {q.practical ? <Ask text={q.text} className="mt-2 text-lg leading-relaxed" /> : <div className="prose-text mt-1.5 text-lg leading-snug font-semibold break-words sm:mt-3 sm:text-2xl">{q.text}</div>}
              {/* eslint-disable-next-line @next/next/no-img-element -- teachers link images from any host */}
              {q.imageUrl && <img src={q.imageUrl} alt="Shown with the question" className="mt-4 max-h-96 max-w-full rounded-xl sm:mt-5" />}
              {q.code && !q.practical && <CodeView code={q.code} lang={paper.language} className="mt-4 max-sm:text-[0.9375rem] sm:mt-5" />}
              {q.practical && q.samples.length > 0 && <div className="mt-6 space-y-5">{q.samples.map((s, i) => <section key={i}><h3 className="mb-2 text-lg">{q.samples.length > 1 ? `Example ${i + 1}` : "Example"}</h3><dl className="space-y-3">{([["Input", s.input || "(none)"], ["Output", s.output]] as const).map(([k, v]) => <div key={k}><dt className="mb-1 font-medium">{k}</dt><dd><CodeView code={v} /></dd></div>)}</dl></section>)}</div>}
              {q.practical && <p className="mt-5 text-muted">Read the input and print only the answer.{q.hidden > 0 && ` Your code is also tried with ${plural(q.hidden, "hidden test")} when it is marked.`}</p>}</div>
              {q.practical ? (
                <div className="mt-4 min-h-0 lg:mt-0"><ExamLab language={paper.language} value={q.answerCode ?? startOf(paper.language, q.code ?? "")} starter={startOf(paper.language, q.code ?? "")} samples={q.samples} hidden={q.hidden} onChange={(code) => change({ code })} /></div>
              ) : (
                <div role="radiogroup" aria-label="Options" className="mt-4 space-y-2.5 sm:mt-7 sm:space-y-3">{q.options.map((o, i) => { const on = q.selected === o.id; return <button key={o.id} role="radio" aria-checked={on} onClick={() => pick(o.id)} className={cx("group flex min-h-15 w-full items-center gap-3.5 rounded-2xl border-2 px-3.5 py-2.5 text-left text-base leading-snug sm:min-h-16 sm:gap-4 sm:px-4 sm:py-3 sm:text-lg transition-[background-color,border-color,translate,scale] duration-200 active:scale-[0.985]", on ? "border-brand bg-brand-soft" : "border-line bg-surface hover:-translate-y-0.5 hover:border-brand-mid")}><span className={cx("grid size-9 shrink-0 place-items-center rounded-xl font-semibold sm:size-10 transition-colors duration-200", on ? "bg-brand text-on-brand" : "bg-sunken text-muted group-hover:bg-brand-soft group-hover:text-brand-strong")}>{"ABCDEFGH"[i]}</span><span className="min-w-0 flex-1 break-words">{o.text}</span>{on && <Tick fresh={picked === `${q.id}${o.id}`} />}</button>; })}</div>
              )}
            </div>
          </div>
          {!q.practical && <aside className="self-start rounded-2xl border border-line bg-surface p-5 max-lg:hidden lg:sticky lg:top-24"><h2 className="text-base!" aria-live="polite">{mine === group.at.length ? "All answered" : `${mine} of ${group.at.length} answered`}</h2>
            {palette()}
            {watched}</aside>}
        </main>
      )}
      {!mustReturn && <footer className="sticky bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"><div className={cx("mx-auto flex items-center justify-between gap-2.5 px-4 py-2.5 sm:gap-3 sm:px-8 sm:py-3", q.practical ? "max-w-[110rem]" : "max-w-6xl")}>
        <Button variant="secondary" disabled={nth === 0} className="max-sm:px-3!" onClick={() => step(-1)}><ArrowLeft /><span className="max-sm:sr-only">Previous</span></Button>
        {/* The list of questions sits under the thumb on a phone, and beside the question on a wide screen. */}
        <span className={cx(!q.practical && "lg:hidden")}><Modal title={mine === group.at.length ? "All answered" : `${mine} of ${group.at.length} answered`} trigger={<button type="button" aria-label={`Question ${nth + 1} of ${group.at.length}. Show all questions`} className="num flex min-h-11 items-center gap-2 rounded-lg bg-sunken px-3.5 font-semibold"><Grid className="size-4.5 text-muted" aria-hidden />{nth + 1} of {group.at.length}</button>}>{(close) => <>{palette(close)}{watched}</>}</Modal></span>
        <p className="text-sm text-muted max-lg:hidden [@media(hover:none)]:hidden">{q.practical ? "Your code saves as you type. Ctrl or ⌘ with Enter checks it" : <>Press <kbd className="key">A</kbd> to <kbd className="key">{"ABCDEFGH"[q.options.length - 1]}</kbd> to answer, <kbd className="key">←</kbd> <kbd className="key">→</kbd> to move</>}</p>
        {last ? <Button disabled={end === "submitting"} className="max-sm:flex-1" onClick={() => setAsking(true)}>Finish {word}</Button> : ended && after ? <Button className="max-sm:flex-1" onClick={() => open(after)}>Go to {after.name}<ArrowRight /></Button> : <Button variant={done(q) ? "primary" : "secondary"} className="duration-300! max-sm:flex-1" onClick={() => step(1)}>{done(q) ? <>Next<span className="max-sm:sr-only"> question</span></> : <>Skip<span className="max-sm:sr-only"> for now</span></>}<ArrowRight /></Button>}
      </div></footer>}
      <Modal title={warned > MAX_LEAVES ? `Your ${word} is ending` : `You left the ${word}`} open={active && warned > 0} onOpenChange={(o) => { if (!o) back(); }}>{() => warned > MAX_LEAVES ? <p role="alert">You left more than {MAX_LEAVES} times, so it is being handed in with the answers you saved.</p> : <div role="alert">
        <p className="text-lg font-semibold">{warned === MAX_LEAVES ? "This is your last warning." : `Warning ${warned} of ${MAX_LEAVES}.`}</p>
        <div aria-hidden className="mt-3 flex gap-1.5">{Array.from({ length: MAX_LEAVES }, (_, i) => <span key={i} className={cx("h-2 flex-1 rounded-full", i < warned ? "bg-danger" : "bg-line")} />)}</div>
        <p className="mt-4">{warned === MAX_LEAVES ? `If you leave once more, your ${word} ends straight away.` : `Leaving more than ${MAX_LEAVES} times ends your ${word}.`} Switching tabs, opening another app and leaving full screen all count.</p>
        <p className="mt-1 text-muted">Your teacher can see this. Your timer is still running.</p>
        <div className="mt-6 flex justify-end"><Button onClick={back}>Back to the {word}</Button></div></div>}</Modal>
    </div>
  );
}
function Keys({ on }: { on: (e: KeyboardEvent) => void }) {
  useEffect(() => { window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on); });
  return null;
}
