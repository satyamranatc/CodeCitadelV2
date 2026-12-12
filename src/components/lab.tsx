"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { countLines, langOf, spent, type LabFile } from "@/lib/labs";
import { deleteLab, saveLab } from "@/server/actions/labs";
import { ActionButton, CopyButton } from "./client";
import { CloudOff, Check, Play, Trash2 } from "./icons";
import { LangMark } from "./lab-bits";
import { Button, cx } from "./ui";

const HOST = "https://onecompiler.com";
/** Time stops a minute after the last key press or run, so leaving the page open doesn't count. */
const IDLE_MS = 60_000, REPORT_S = 30;
type Message = { language?: string; files?: LabFile[]; action?: string; result?: { stderr?: string; exception?: string } | null };
const same = (a: LabFile[], b: LabFile[]) => a.length === b.length && a.every((f, i) => f.content.trim() === b[i]!.content.trim() && f.name === b[i]!.name);

export interface LabStart { id: string; title: string; lang: string; files: LabFile[]; task: string; saved: boolean; today: number }

/** The editor and compiler are OneCompiler's, shown in our frame. It tells this page about every change and run. */
export function LabRoom({ start }: { start: LabStart }) {
  const lang = langOf(start.lang)!, router = useRouter(), frame = useRef<HTMLIFrameElement>(null);
  const [title, setTitle] = useState(start.title), [dark, setDark] = useState<boolean | null>(null), [ready, setReady] = useState(false), [slow, setSlow] = useState(false), [turn, setTurn] = useState(0), [side, setSide] = useState<"code" | "output">("code");
  const [state, setState] = useState<"new" | "saving" | "saved" | "failed">(start.saved ? "saved" : "new"), [running, setRunning] = useState(false), [today, setToday] = useState(start.today);
  // What the editor holds right now. Nothing on this page draws it, so it doesn't need to redraw anything.
  const now = useRef({ files: start.files, title: start.title, exists: start.saved, peak: countLines(start.files), last: 0, ready: false, dirty: false, saving: false, asked: 0 });
  const count = useRef({ seconds: 0, runs: 0, ok: 0, lines: 0 }), timer = useRef<ReturnType<typeof setTimeout>>(undefined), saveRef = useRef<() => void>(() => {});
  const { id, task } = start, key = start.lang;

  const later = useCallback((ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => saveRef.current(), ms); }, []);
  const save = useCallback(async () => {
    const n = now.current;
    if (!n.dirty) return;
    if (n.saving) return later(800);
    n.saving = true; n.dirty = false; setState("saving");
    const r = await saveLab({ id, lang: key, task, title: n.title.trim() || lang.name, files: n.files }).catch(() => null);
    n.saving = false;
    if (r?.ok) { if (!n.exists) { n.exists = true; window.history.replaceState(null, "", `/labs/${id}`); } setState(n.dirty ? "saving" : "saved"); return; }
    n.dirty = true; setState("failed");
    // No answer means no connection, so try again. A refusal won't change by itself.
    if (r) toast.error(r.message, { id: "lab" }); else later(5000);
  }, [id, key, task, lang.name, later]);
  useEffect(() => { saveRef.current = () => void save(); }, [save]);
  const touch = useCallback(() => { now.current.dirty = true; later(1500); }, [later]);

  /** Sends what was counted since the last report. If it doesn't arrive, it is added back for the next one. */
  const report = useCallback(() => {
    const c = count.current;
    if (!c.seconds && !c.runs) return;
    count.current = { seconds: 0, runs: 0, ok: 0, lines: 0 };
    fetch("/api/labs/time", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: key, ...c, ...(now.current.exists ? { id } : {}) }) })
      .then(async (r) => { if (r.ok) setToday(((await r.json()) as { today: number }).today); else if (r.status >= 500) throw new Error(); })
      .catch(() => { const x = count.current; count.current = { seconds: x.seconds + c.seconds, runs: x.runs + c.runs, ok: x.ok + c.ok, lines: x.lines + c.lines }; });
  }, [id, key]);

  useEffect(() => {
    const read = () => setDark(document.documentElement.classList.contains("dark")); read();
    const watch = new MutationObserver(read); watch.observe(document.documentElement, { attributeFilter: ["class"] });
    const tick = setInterval(() => { const n = now.current; if (document.visibilityState === "visible" && n.last && Date.now() - n.last < IDLE_MS) count.current.seconds++; if (count.current.seconds >= REPORT_S) report(); }, 1000);
    const leave = () => { if (document.visibilityState === "hidden") { saveRef.current(); report(); } };
    document.addEventListener("visibilitychange", leave); window.addEventListener("pagehide", report);
    return () => { watch.disconnect(); clearInterval(tick); document.removeEventListener("visibilitychange", leave); window.removeEventListener("pagehide", report); clearTimeout(timer.current); saveRef.current(); report(); };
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
        if (!e.data.result?.stderr && !e.data.result?.exception) count.current.ok++;
      }
    };
    window.addEventListener("message", hear);
    return () => { clearInterval(fill); clearTimeout(wait); clearTimeout(shown); window.removeEventListener("message", hear); };
  }, [dark, turn, key, touch]);

  const play = () => {
    const n = now.current; setSide("output");
    tell({ eventType: "triggerRun" }); n.last = Date.now(); n.asked = 1; count.current.runs++;
    // A program can wait for typing for as long as it likes, so the button doesn't wait with it.
    setRunning(true); setTimeout(() => setRunning(false), 2500);
    if (!n.exists) touch();
  };
  const src = `${HOST}/embed/${key}?${new URLSearchParams({ hideLanguageSelection: "true", hideNew: "true", hideTitle: "true", hideRun: "true", hideEditorOptions: "true", listenToEvents: "true", codeChangeEvent: "true", fontSize: "15", ...(dark ? { theme: "dark" } : {}) })}`;
  return (
    <div className="flex h-[calc(100dvh-11.5rem)] min-h-[34rem] flex-col lg:h-[calc(100dvh-4.5rem)]">
      <div className="mb-3 flex items-center gap-3">
        <LangMark lang={key} className="size-11 text-base max-sm:hidden" />
        <div className="min-w-0 flex-1">
          <input aria-label="Name of this program" value={title} maxLength={100} onChange={(e) => { setTitle(e.target.value); now.current.title = e.target.value; touch(); }} className="-ml-1.5 block w-full rounded-md bg-transparent px-1.5 text-xl font-semibold text-ellipsis hover:bg-sunken focus:bg-sunken" />
          <p className="flex items-center gap-1.5 text-sm text-muted" aria-live="polite">{state === "saved" ? <><Check className="size-4 text-brand" aria-hidden />Saved</> : state === "saving" ? "Saving" : state === "failed" ? <><CloudOff className="size-4 text-danger" aria-hidden />Not saved yet</> : <><span className="max-sm:hidden">Saves by itself once you type</span><span className="sm:hidden">Not started</span></>}<span className="text-line-strong" aria-hidden>·</span><span className="num">{spent(today)}<span className="max-sm:hidden"> today</span></span></p>
        </div>
        <div className="flex items-center gap-2">
          {state !== "new" && <ActionButton variant="quiet" className="px-3!" action={() => { now.current.dirty = false; return deleteLab({ id }); }} goTo="/labs" confirm={{ title: "Delete this program?", body: "The code is deleted for good. Your coding time stays.", cta: "Delete" }}><Trash2 aria-hidden /><span className="sr-only">Delete</span></ActionButton>}
          <Button onClick={play} disabled={!ready || running} className="min-w-28"><Play filled aria-hidden className={cx(running && "animate-pulse")} />{running ? "Running" : "Run"}</Button>
        </div>
      </div>
      {task && <details open className="mb-3 rounded-xl bg-brand-soft px-4 py-3"><summary className="cursor-pointer font-medium text-brand-strong">Your task</summary><p className="mt-1">{task}</p></details>}
      {/* Phones get one side at a time. The editor gives 40px to its file list and splits the rest 60/40, so it is drawn wider than the screen and slid across. */}
      <div role="group" aria-label="Show" className="relative mb-3 grid grid-cols-2 rounded-xl bg-sunken p-1 sm:hidden"><span aria-hidden className={cx("absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-surface shadow-sm transition-transform duration-200", side === "output" && "translate-x-full")} />{([["code", "Code"], ["output", "Output"]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className={cx("relative min-h-10 font-medium transition-colors", side === k ? "text-ink" : "text-muted")}>{label}</button>)}</div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-line bg-surface">
        {dark !== null && <iframe key={`${dark}${turn}`} ref={frame} src={src} title={`${lang.name} editor`} allow="clipboard-read; clipboard-write" sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads" className={cx("absolute top-0 left-0 h-full w-full max-w-none border-0 transition-transform duration-300 ease-out max-sm:w-[calc(100%/0.6+40px)]", side === "code" ? "max-sm:-translate-x-10" : "max-sm:translate-x-[calc(-40%-24px)]")} />}
        {!ready && <div className="absolute inset-0 grid place-items-center bg-surface p-6 text-center">{slow ? <div><h2 className="text-lg">The editor didn&rsquo;t open</h2><p className="mt-1 text-muted">Check your internet, then try again.</p><div className="mt-4 flex justify-center gap-2"><Button onClick={() => { setSlow(false); setTurn((t) => t + 1); }}>Try again</Button><Button variant="secondary" onClick={() => router.push("/labs")}>Back to Labs</Button></div></div> : <div role="status"><LangMark lang={key} className="mx-auto mb-3 size-14 animate-pulse text-xl" />Opening {lang.name}</div>}</div>}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-sm text-muted"><p>Code runs on OneCompiler. Keep passwords out of it.</p>{ready && <span className="shrink-0 max-sm:hidden"><CopyNow read={() => now.current.files} /></span>}</div>
    </div>
  );
}
function CopyNow({ read }: { read: () => LabFile[] }) {
  const [text, setText] = useState("");
  return <span onPointerEnter={() => setText(read().map((f) => f.content).join("\n"))} onFocus={() => setText(read().map((f) => f.content).join("\n"))}><CopyButton text={text} label="Copy code" /></span>;
}
