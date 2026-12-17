"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { countLines, langOf, spent, type LabFile } from "@/lib/labs";
import type { Ran, Review } from "@/lib/review";
import type { Problem } from "@/server/labs";
import type { LogicProblem } from "@/server/logic";
import { checkWork } from "@/server/actions/checks";
import { judge as mark, saveSolve } from "@/server/actions/logic";
import { deleteLab, reviewLab, saveLab } from "@/server/actions/labs";
import { runnerFailed, runTests } from "./checks";
import { ActionButton, CopyButton } from "./client";
import { FocusButton } from "./focus";
import { CloudOff, Check, Play, Sparkle, Trash2 } from "./icons";
import { LangMark } from "./lab-bits";
import { JudgePanel, type Verdict } from "./judge";
import { ProblemPanel, ReviewPanel, type Found } from "./lab-panels";
import { Button, cx } from "./ui";

const HOST = "https://onecompiler.com";
/** Time stops a minute after the last key press or run, so leaving the page open doesn't count. */
const IDLE_MS = 60_000, REPORT_S = 30;
type Message = { language?: string; files?: LabFile[]; action?: string; result?: { stdout?: string; output?: string; stderr?: string; exception?: string } | null };
const same = (a: LabFile[], b: LabFile[]) => a.length === b.length && a.every((f, i) => f.content.trim() === b[i]!.content.trim() && f.name === b[i]!.name);

export interface LabStart { id: string; title: string; lang: string; files: LabFile[]; task: string; saved: boolean; today: number; /** Null when the AI isn’t set up, so there is no Check button. */ review?: Review | null }

/** Inside a live class every change goes straight to `push`, for screens that can be reached directly, and is saved every `pace()` ms while typing. Both must keep the same identity, or the editor reloads. */
export interface LiveLink { classId: string; pace: () => number; name: string; push: (key: string, files: LabFile[], out: string) => number }

/** The editor and compiler are OneCompiler's, shown in our frame. It tells this page about every change and run. */
export function LabRoom({ start, problem, live, judge, hasAi = false }: { hasAi?: boolean; start: LabStart; problem?: Problem; live?: LiveLink; judge?: LogicProblem }) {
  const lang = langOf(start.lang)!, router = useRouter(), frame = useRef<HTMLIFrameElement>(null);
  const [title, setTitle] = useState(start.title), [dark, setDark] = useState<boolean | null>(null), [ready, setReady] = useState(false), [slow, setSlow] = useState(false), [turn, setTurn] = useState(0), [side, setSide] = useState<"task" | "code" | "output">(problem || judge || start.task ? "task" : "code");
  const [checking, setChecking] = useState<"" | "check" | "turn in">(""), [found, setFound] = useState<Found | null>(null), [grade, setGrade] = useState(problem?.grade ?? null), [verdict, setVerdict] = useState<Verdict | null>(null), [review, setReview] = useState(start.review ?? null);
  const free = !problem && !judge && !live, canReview = free && hasAi, panel = Boolean(problem || judge || (free && (start.task || review || checking)));
  const heard = useRef<((ran: Ran, out: string) => void) | null>(null);
  const [state, setState] = useState<"new" | "saving" | "saved" | "failed">(start.saved ? "saved" : "new"), [running, setRunning] = useState(false), [today, setToday] = useState(start.today);
  // What the editor holds right now. Nothing on this page draws it, so it doesn't need to redraw anything.
  const now = useRef({ files: start.files, title: start.title, exists: start.saved, peak: countLines(start.files), out: "", last: 0, ready: false, dirty: false, saving: false, asked: 0 });
  const count = useRef({ seconds: 0, runs: 0, ok: 0, lines: 0 }), timer = useRef<ReturnType<typeof setTimeout>>(undefined), saveRef = useRef<() => void>(() => {});
  const { id, task } = start, key = start.lang, room = live?.classId, quiz = judge?.id, pace = live?.pace, push = live?.push, rev = useRef(0);

  const later = useCallback((ms: number) => { if (pace && timer.current) return; clearTimeout(timer.current); timer.current = setTimeout(() => { timer.current = undefined; saveRef.current(); }, ms); }, [pace]);
  const save = useCallback(async () => {
    const n = now.current;
    if (!n.dirty) return;
    if (n.saving) return later(300);
    n.saving = true; n.dirty = false; setState("saving");
    if (room) {
      const sent = await fetch(`/api/live/${room}/code`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: id, files: n.files, out: n.out, ...(rev.current && { rev: rev.current }) }) }).catch(() => null);
      if (sent?.ok) { n.saving = false; n.exists = true; setState(n.dirty ? "saving" : "saved"); return; }
      // No answer means no connection. If the lab has just closed, the code still belongs in their own Labs, so it is saved there below.
      if (sent?.status !== 400) { n.saving = false; n.dirty = true; setState("failed"); later(3000); return; }
    }
    const r = await (quiz ? saveSolve({ id: quiz, lang: key, code: n.files[0]!.content }) : saveLab({ id, lang: key, task, title: n.title.trim() || lang.name, files: n.files })).catch(() => null);
    n.saving = false;
    if (r?.ok) { if (!n.exists) { n.exists = true; if (!room && !quiz) window.history.replaceState(null, "", `/labs/${id}`); } setState(n.dirty ? "saving" : "saved"); return; }
    n.dirty = true; setState("failed");
    // No answer means no connection, so try again. A refusal won't change by itself.
    if (r) toast.error(r.message, { id: "lab" }); else later(5000);
  }, [id, key, task, lang.name, later, room, quiz]);
  useEffect(() => { saveRef.current = () => void save(); }, [save]);
  const touch = useCallback(() => { const n = now.current; n.dirty = true; if (push) rev.current = push(id, n.files, n.out); later(pace?.() ?? 1500); }, [later, pace, push, id]);

  /** Sends what was counted since the last report. If it doesn't arrive, it is added back for the next one. */
  const report = useCallback(() => {
    const c = count.current;
    if (!c.seconds && !c.runs) return;
    count.current = { seconds: 0, runs: 0, ok: 0, lines: 0 };
    fetch("/api/labs/time", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: key, ...c, ...(now.current.exists && !quiz ? { id } : {}) }) })
      .then(async (r) => { if (r.ok) setToday(((await r.json()) as { today: number }).today); else if (r.status >= 500) throw new Error(); })
      .catch(() => { const x = count.current; count.current = { seconds: x.seconds + c.seconds, runs: x.runs + c.runs, ok: x.ok + c.ok, lines: x.lines + c.lines }; });
  }, [id, key, quiz]);

  useEffect(() => {
    const read = () => setDark(document.documentElement.classList.contains("dark")); read();
    const watch = new MutationObserver(read); watch.observe(document.documentElement, { attributeFilter: ["class"] });
    const tick = setInterval(() => { const n = now.current; if (document.visibilityState === "visible" && n.last && Date.now() - n.last < IDLE_MS) count.current.seconds++; if (count.current.seconds >= REPORT_S) report(); }, 1000);
    const leave = () => { if (document.visibilityState === "hidden") { saveRef.current(); report(); } };
    document.addEventListener("visibilitychange", leave); window.addEventListener("pagehide", report);
    return () => { watch.disconnect(); clearInterval(tick); document.removeEventListener("visibilitychange", leave); window.removeEventListener("pagehide", report); clearTimeout(timer.current); timer.current = undefined; saveRef.current(); report(); };
  }, [report]);

  const tell = (m: object) => frame.current?.contentWindow?.postMessage(m, HOST);
  useEffect(() => {
    if (dark === null) return;
    const n = now.current; let shown: ReturnType<typeof setTimeout>; n.ready = false;
    // The editor doesn't say when it has opened, so it is given the code until it repeats it back.
    const fill = setInterval(() => tell({ eventType: "populateCode", language: key, files: n.files }), 500), wait = setTimeout(() => setSlow(true), 15_000);
    const hear = (e: MessageEvent<Message>) => {
      if (e.origin !== HOST || e.source !== frame.current?.contentWindow || !e.data || typeof e.data !== "object" || !Array.isArray(e.data.files)) return;
      const files = e.data.files.filter((f) => typeof f?.name === "string" && typeof f.content === "string").map(({ name, content }) => ({ name, content }));
      if (!n.ready) { if (same(files, n.files)) { n.ready = true; clearInterval(fill); clearTimeout(wait); setSlow(false); /* It shows the code a moment before it accepts typing. */ shown = setTimeout(() => setReady(true), 1000); } return; }
      if (files.length && !same(files, n.files)) {
        const lines = countLines(files), more = lines - n.peak;
        // A big jump was pasted in. It is saved, but it isn't counted as written.
        if (more > 0 && more <= 3) count.current.lines += more;
        n.peak = Math.max(n.peak, lines); n.files = files; n.last = Date.now(); touch();
      }
      if (e.data.action === "runComplete") {
        n.last = Date.now(); setRunning(false);
        if (!n.asked) count.current.runs++; else n.asked--;
        const r = e.data.result; if (!r?.stderr && !r?.exception) count.current.ok++;
        const said = [r?.stdout ?? r?.output, r?.stderr, r?.exception].filter((t) => typeof t === "string" && t.trim()).join("\n").slice(0, 4000);
        heard.current?.(r?.stderr || r?.exception ? "failed" : "ok", said);
        if (room) { n.out = said; touch(); }
      }
    };
    window.addEventListener("message", hear);
    return () => { clearInterval(fill); clearTimeout(wait); clearTimeout(shown); window.removeEventListener("message", hear); };
  }, [dark, turn, key, touch, room]);

  const play = () => {
    const n = now.current; setSide("output");
    tell({ eventType: "triggerRun" }); n.last = Date.now(); n.asked = 1; count.current.runs++;
    // A program can wait for typing for as long as it likes, so the button doesn't wait with it.
    setRunning(true); setTimeout(() => setRunning(false), 2500);
    if (!n.exists) touch();
  };
  const check = async (turnIn: boolean) => {
    const p = problem!, n = now.current, file = n.files[0]!, code = file.content;
    setSide("task"); setChecking(turnIn ? "turn in" : "check"); n.last = Date.now(); count.current.runs++;
    const results = await runTests(key, [{ name: lang.files[0]!.name, content: code }], p.inputs).catch(() => null);
    if (!results) { setChecking(""); return runnerFailed(); }
    const r = await checkWork({ id: p.classId, classworkId: p.workId, code, key: p.key, results, turnIn }).catch(() => ({ ok: false as const, message: "Couldn't reach the server. Check your connection and try again." }));
    setChecking("");
    if (!r.ok) return void toast.error(r.message);
    setFound({ ...r.data!, given: turnIn }); if (turnIn) { setGrade(r.data!.marks); toast.success(r.message); }
  };
  /** For programs without tests: runs it here, then asks for a check of the code and what it printed. */
  const look = async () => {
    const n = now.current;
    setSide("task"); setChecking("check"); n.last = Date.now();
    // A web page has nothing to print, and some programs never finish, so it doesn't wait for ever.
    let { ran, out } = key === "html" ? { ran: "unknown" as Ran, out: "" } : await new Promise<{ ran: Ran; out: string }>((done) => {
      const end = (ran: Ran, out: string) => { clearTimeout(limit); heard.current = null; done({ ran, out }); }, limit = setTimeout(() => end("unknown", ""), 15_000);
      heard.current = end; n.asked = 1; count.current.runs++; tell({ eventType: "triggerRun" });
    });
    // With an empty input box a program that asks for something stops there. That isn't a mistake in it.
    if (ran === "failed" && /EOFError|NoSuchElementException|EOF when reading/.test(out)) { ran = "unknown"; out = "The input box was empty, so it stopped while waiting for input."; }
    const r = await reviewLab({ id, lang: key, task, title: n.title.trim() || lang.name, files: n.files, ran, out }).catch(() => ({ ok: false as const, message: "Couldn't reach the server. Check your connection and try again." }));
    setChecking("");
    if (!r.ok) { if (!task && !review) setSide("code"); return void toast.error(r.message); }
    setReview(r.data!);
  };
  const submit = async () => {
    const p = judge!, n = now.current, code = n.files[0]!.content;
    setSide("task"); setChecking("check"); n.last = Date.now(); count.current.runs++;
    const results = await runTests(key, [{ name: lang.files[0]!.name, content: code }], p.inputs).catch(() => null);
    if (!results) { setChecking(""); return runnerFailed(); }
    const r = await mark({ id: p.id, lang: key, code, key: p.key, results }).catch(() => ({ ok: false as const, message: "Couldn't reach the server. Check your connection and try again." }));
    setChecking("");
    if (!r.ok) return void toast.error(r.message);
    setVerdict(r.data!);
  };
  const src = `${HOST}/embed/${key}?${new URLSearchParams({ hideLanguageSelection: "true", hideNew: "true", hideTitle: "true", hideRun: "true", hideEditorOptions: "true", listenToEvents: "true", codeChangeEvent: "true", fontSize: "15", ...(problem || judge ? { hideNewFileOption: "true" } : {}), ...(dark ? { theme: "dark" } : {}) })}`;
  return (
    <div data-workspace={live ? undefined : "fit"} className={cx("flex flex-col", live ? "h-full min-h-0" : "h-[calc(100dvh-11.5rem-var(--strip,0rem))] min-h-[34rem] lg:h-[calc(100dvh-2rem-var(--strip,0rem))]")}>
      <div className="mb-3 flex items-center gap-3">
        <LangMark lang={key} className={cx("size-11 text-base max-sm:hidden", live && "hidden")} />
        <div className="min-w-0 flex-1">
          {live ? <h2 className="truncate text-lg">{live.name}</h2> : problem || judge ? <h1 className="truncate text-xl">{(problem ?? judge)!.title}</h1> : <input aria-label="Name of this program" value={title} maxLength={100} onChange={(e) => { setTitle(e.target.value); now.current.title = e.target.value; touch(); }} className="-ml-1.5 block w-full rounded-md bg-transparent px-1.5 text-xl font-semibold text-ellipsis hover:bg-sunken focus:bg-sunken" />}
          <p className="flex items-center gap-1.5 text-sm text-muted" aria-live="polite">{state === "saved" ? <><Check className="size-4 text-brand" aria-hidden />Saved</> : state === "saving" ? "Saving" : state === "failed" ? <><CloudOff className="size-4 text-danger" aria-hidden />Not saved yet</> : <><span className="max-sm:hidden">Saves by itself once you type</span><span className="sm:hidden">Not started</span></>}<span className="text-line-strong" aria-hidden>·</span><span className="num">{spent(today)}<span className="max-sm:hidden"> today</span></span></p>
        </div>
        <div className="flex items-center gap-2">
          {state !== "new" && !problem && !judge && !live && <ActionButton variant="quiet" className="px-3!" action={() => { now.current.dirty = false; return deleteLab({ id }); }} goTo="/labs" confirm={{ title: "Delete this program?", body: "The code is deleted for good. Your coding time stays.", cta: "Delete" }}><Trash2 aria-hidden /><span className="sr-only">Delete</span></ActionButton>}
          {!live && <FocusButton className="max-sm:hidden" />}
          {canReview && <Button variant="secondary" className="max-sm:px-3!" onClick={() => void look()} disabled={!ready || checking !== ""}><Sparkle aria-hidden className="max-sm:hidden" />{checking ? "Checking" : "Check"}</Button>}
          {problem && <Button variant="secondary" onClick={() => void check(false)} disabled={!ready || checking !== ""}>{checking === "check" ? "Checking" : "Check"}</Button>}
          {judge && <Button onClick={() => void submit()} disabled={!ready || checking !== ""} className="order-last min-w-28 max-sm:min-w-0">{checking ? "Checking" : "Submit"}</Button>}
          <Button variant={judge ? "secondary" : "primary"} onClick={play} disabled={!ready || running} className={cx("min-w-28", (problem || judge) && "max-sm:min-w-0")}><Play filled aria-hidden className={cx(running && "animate-pulse")} />{running ? "Running" : "Run"}</Button>
        </div>
      </div>
      {/* Phones get one side at a time. The editor gives 40px to its file list and splits the rest 60/40, so it is drawn wider than the screen and slid across. */}
      <div role="group" aria-label="Show" className="relative mb-3 flex rounded-xl bg-sunken p-1 sm:hidden">{([...(panel ? [["task", problem || judge ? "Problem" : review || checking ? "Check" : "Task"] as const] : []), ["code", "Code"], ["output", "Output"]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className={cx("min-h-10 flex-1 rounded-lg font-medium transition-colors", side === k ? "bg-surface text-ink shadow-sm" : "text-muted")}>{label}</button>)}</div>
      <div className="relative flex min-h-0 flex-1 gap-4">
      {judge && <JudgePanel p={judge} verdict={verdict} busy={checking !== ""} className={cx(side !== "task" && "max-sm:hidden")} />}
      {problem && <ProblemPanel p={problem} lang={key} found={found} grade={grade} checking={checking} ready={ready} onTurnIn={() => void check(true)} className={cx(side !== "task" && "max-sm:hidden")} />}
      {free && panel && <ReviewPanel task={task} review={review} checking={checking} className={cx(side !== "task" && "max-sm:hidden")} />}
      <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-2xl border border-line bg-surface">
        {dark !== null && <iframe key={`${dark}${turn}`} ref={frame} src={src} title={`${lang.name} editor`} allow="clipboard-read; clipboard-write" sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads" className={cx("absolute top-0 left-0 h-full w-full max-w-none border-0 transition-transform duration-300 ease-out max-sm:w-[calc(100%/0.6+40px)]", side === "code" ? "max-sm:-translate-x-10" : "max-sm:translate-x-[calc(-40%-24px)]")} />}
        {!ready && <div className="absolute inset-0 grid place-items-center bg-surface p-6 text-center">{slow ? <div><h2 className="text-lg">The editor didn&rsquo;t open</h2><p className="mt-1 text-muted">Check your internet, then try again.</p><div className="mt-4 flex justify-center gap-2"><Button onClick={() => { setSlow(false); setTurn((t) => t + 1); }}>Try again</Button><Button variant="secondary" onClick={() => router.push("/labs")}>Back to Labs</Button></div></div> : <div role="status"><LangMark lang={key} className="mx-auto mb-3 size-14 animate-pulse text-xl" />Opening {lang.name}</div>}</div>}
      </div></div>
      <div className="mt-2 flex items-center justify-between gap-3 text-sm text-muted"><p>Code runs on OneCompiler. Keep passwords out of it.</p>{ready && <span className="shrink-0 max-sm:hidden"><CopyNow read={() => now.current.files} /></span>}</div>
    </div>
  );
}
function CopyNow({ read }: { read: () => LabFile[] }) {
  const [text, setText] = useState("");
  return <span onPointerEnter={() => setText(read().map((f) => f.content).join("\n"))} onFocus={() => setText(read().map((f) => f.content).join("\n"))}><CopyButton text={text} label="Copy code" /></span>;
}
