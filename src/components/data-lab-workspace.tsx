"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { colorLines, type Kind } from "@/lib/code-color";
import {
  buildDataLabScript,
  DATASETS,
  parseDataLabOutput,
  TRACKS,
  type CheckItem,
  type DataTask,
  type TableOutput,
} from "@/lib/data-lab";
import { saveDataLabCode, submitDataLab } from "@/server/actions/data-lab";
import {
  ArrowLeft,
  ArrowRight,
  Bulb,
  Check,
  Copy,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Sparkle,
  Trash2,
  Trophy,
} from "./icons";
import Link from "./link";
import { Badge, Button, cx, LinkButton } from "./ui";

interface TaskNavItem {
  id: string;
  order: number;
  level: 1 | 2 | 3 | 4;
  title: string;
  points: number;
  solved: boolean;
  open: boolean;
}

export interface DataLabWorkspaceProps {
  task: DataTask;
  initialCode: string;
  initialSolved: boolean;
  trackPoints: number;
  trackMaxPoints: number;
  levelLeftToUnlock: number;
  next: { id: string; title: string; level: number; points: number } | null;
  allTasks: TaskNavItem[];
}

interface CellOutput {
  execCount: number;
  text: string;
  stderr: string;
  table: TableOutput | null;
  chartPng: string | null;
  ms: number;
}

interface NotebookCell {
  id: string;
  code: string;
  output: CellOutput | null;
}

const CELL_SPLIT = "\n# %%\n";
const TINT: Record<Kind, string> = {
  word: "text-brand-strong font-medium",
  text: "text-[#0f766e] dark:text-[#5eead4]",
  number: "text-[#b45309] dark:text-[#fcd34d]",
  note: "text-muted italic",
  "": "",
};
const CODE_FONT = "font-mono text-[0.875rem] leading-[1.6] [tab-size:4] whitespace-pre";
const PAIR: Record<string, string> = { "{": "}", "(": ")", "[": "]", '"': '"', "'": "'" };
const CLOSE = new Set(Object.values(PAIR));

function splitCells(source: string): NotebookCell[] {
  const parts = source.split(/\r?\n# %%\r?\n/).filter((p, i, arr) => arr.length === 1 || p.length > 0);
  return (parts.length ? parts : [source]).map((code, idx) => ({
    id: `cell-${idx + 1}`,
    code,
    output: null,
  }));
}

function joinCells(cells: NotebookCell[]): string {
  return cells.map((c) => c.code.replace(/\s+$/, "")).join(CELL_SPLIT) + "\n";
}

/**
 * Lightweight, instant Jupyter-style Python code cell with line numbers,
 * syntax highlighting, auto-indent, bracket pairing, and Shift+Enter execution.
 */
function JupyterCodeEditor({
  value,
  onChange,
  onRunCell,
  onFocus,
  label,
}: {
  value: string;
  onChange: (next: string) => void;
  onRunCell: () => void;
  onFocus: () => void;
  label: string;
}) {
  const lines = useMemo(() => colorLines(value, "python", "cell.py"), [value]);
  const minRows = Math.max(4, lines.length + 1);

  const put = (el: HTMLTextAreaElement, text: string, back = 0) => {
    if (!document.execCommand("insertText", false, text)) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
      onChange(el.value);
    }
    if (back) el.setSelectionRange(el.selectionStart - back, el.selectionStart - back);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.shiftKey || e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      onRunCell();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      return;
    }
    if (e.nativeEvent.isComposing || e.metaKey || e.ctrlKey) return;

    const el = e.currentTarget;
    const s = el.selectionStart;
    const end = el.selectionEnd;
    const start = value.lastIndexOf("\n", s - 1) + 1;
    const row = value.slice(start, s);
    const pad = /^[ \t]*/.exec(row)![0];
    const next = value[end] ?? "";
    const last = value[s - 1] ?? "";
    const some = s !== end;

    if (e.key === "Tab") {
      e.preventDefault();
      if (!e.shiftKey && !value.slice(s, end).includes("\n")) return put(el, "    ");
      const stop = value.indexOf("\n", Math.max(s, end - 1));
      const to = stop < 0 ? value.length : stop;
      const old = value.slice(start, to);
      const text = old
        .split("\n")
        .map((l) => (e.shiftKey ? l.replace(/^( {1,4}|\t)/, "") : l && `    ${l}`))
        .join("\n");
      if (text === old) return;
      el.setSelectionRange(start, to);
      put(el, text);
      if (some) el.setSelectionRange(start, start + text.length);
      else {
        const pos = Math.max(start, s - (old.length - text.length));
        el.setSelectionRange(pos, pos);
      }
    } else if (e.key === "Enter") {
      const deeper = /[{([]\s*$/.test(row) || /:\s*$/.test(row);
      const closes = /^[})\]]/.test(next);
      e.preventDefault();
      put(el, `\n${pad}${deeper ? "    " : ""}${deeper && closes ? `\n${pad}` : ""}`, deeper && closes ? pad.length + 1 : 0);
    } else if (CLOSE.has(e.key) && next === e.key && !some && last !== "\\") {
      e.preventDefault();
      el.setSelectionRange(s + 1, s + 1);
    } else if (
      PAIR[e.key] &&
      !some &&
      !/[\w"']/.test(next) &&
      !(/["']/.test(e.key) && /[\w"'\\]/.test(last))
    ) {
      e.preventDefault();
      put(el, e.key + PAIR[e.key]!, 1);
    } else if (e.key === "Backspace" && !some && next && PAIR[last] === next) {
      e.preventDefault();
      el.setSelectionRange(s - 1, s + 1);
      document.execCommand("delete");
    }
  };

  return (
    <div className="overflow-x-auto bg-sunken/45 dark:bg-[#0d1117]/80">
      <div className="flex min-w-max">
        <div
          aria-hidden
          className={cx(
            CODE_FONT,
            "sticky left-0 z-10 min-w-10 border-r border-line/80 bg-sunken/70 py-3 pr-2.5 pl-2 text-right text-muted/65 select-none dark:bg-[#0d1117]",
          )}
        >
          {Array.from({ length: minRows }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <div className="relative grid flex-1 pr-4">
          <div
            aria-hidden
            className={cx(CODE_FONT, "pointer-events-none col-start-1 row-start-1 py-3 pl-3.5")}
            style={{ minHeight: `${minRows * 1.6 + 1.5}em` }}
          >
            {lines.map((l, i) => (
              <div key={i} className="min-h-[1.6em]">
                {l.map(([k, t], j) => (
                  <span key={j} className={TINT[k]}>
                    {t}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <textarea
            aria-label={label}
            value={value}
            rows={minRows}
            maxLength={30_000}
            onFocus={onFocus}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            wrap="off"
            className={cx(
              CODE_FONT,
              "col-start-1 row-start-1 resize-none overflow-hidden bg-transparent py-3 pl-3.5 text-transparent caret-ink outline-none selection:bg-brand/25 selection:text-transparent",
            )}
          />
        </div>
      </div>
    </div>
  );
}

/** Rich Jupyter-style HTML table for Pandas DataFrames and Series. */
function JupyterTable({ table }: { table: TableOutput }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full border-collapse text-left font-mono text-xs">
        <thead className="bg-sunken/90 text-muted">
          <tr>
            <th className="border-r border-b border-line px-2.5 py-1.5 font-semibold">
              {table.indexName || (table.kind === "series" ? "index" : "")}
            </th>
            {table.columns.map((c, i) => (
              <th key={i} className="border-b border-line px-2.5 py-1.5 font-semibold whitespace-nowrap text-ink">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, ri) => (
            <tr key={ri} className={cx("border-b border-line/70 last:border-0", ri % 2 === 1 && "bg-sunken/35")}>
              <th className="border-r border-line bg-sunken/40 px-2.5 py-1 font-semibold whitespace-nowrap text-muted">
                {r.index}
              </th>
              {r.values.map((v, vi) => (
                <td
                  key={vi}
                  className={cx(
                    "px-2.5 py-1 whitespace-nowrap",
                    v === "NaN" ? "italic text-danger" : "text-ink",
                  )}
                >
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-line bg-sunken/40 px-2.5 py-1 font-mono text-[0.7rem] text-muted">
        {table.kind === "dataframe"
          ? `${table.shape[0]} rows × ${table.shape[1]} columns`
          : `Series · length ${table.shape[0]}`}
        {table.truncated ? " (showing first 30 rows)" : ""}
      </div>
    </div>
  );
}

export function DataLabWorkspace({
  task,
  initialCode,
  initialSolved,
  trackPoints: startPoints,
  trackMaxPoints,
  levelLeftToUnlock: startLeft,
  next: startNext,
  allTasks,
}: DataLabWorkspaceProps) {
  const track = TRACKS[task.track];
  const dataset = DATASETS[task.dataset];

  const [cells, setCells] = useState<NotebookCell[]>(() => splitCells(initialCode));
  const [activeCellId, setActiveCellId] = useState<string>(() => splitCells(initialCode)[0]!.id);
  const [execSeq, setExecSeq] = useState(0);
  const [runningCellId, setRunningCellId] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const [mobileTab, setMobileTab] = useState<"notebook" | "data">("notebook");
  const [showSetup, setShowSetup] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const [checks, setChecks] = useState<CheckItem[] | null>(null);
  const [passed, setPassed] = useState<boolean | null>(null);
  const [solved, setSolved] = useState(initialSolved);
  const [points, setPoints] = useState(startPoints);
  const [justAwarded, setJustAwarded] = useState(0);
  const [unlockedNext, setUnlockedNext] = useState(false);
  const [leftToUnlock, setLeftToUnlock] = useState(startLeft);
  const [nextTask, setNextTask] = useState(startNext);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "idle">("idle");

  const cellsRef = useRef(cells);
  const execSeqRef = useRef(execSeq);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const verdictRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    cellsRef.current = cells;
  }, [cells]);

  useEffect(() => {
    execSeqRef.current = execSeq;
  }, [execSeq]);

  useEffect(() => {
    import("@/lib/runner").then((m) => m.warm("python")).catch(() => null);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const scheduleSave = useCallback(
    (nextCells: NotebookCell[]) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      setSaveState("saving");
      const joined = joinCells(nextCells);
      saveTimer.current = setTimeout(async () => {
        const res = await saveDataLabCode({ taskId: task.id, code: joined }).catch(() => null);
        setSaveState(res?.ok ? "saved" : "idle");
      }, 1400);
    },
    [task.id],
  );

  const updateCellCode = useCallback(
    (cellId: string, nextCode: string) => {
      setCells((prev) => {
        const next = prev.map((c) => (c.id === cellId ? { ...c, code: nextCode } : c));
        cellsRef.current = next;
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave],
  );

  const addCellAfter = (afterId?: string) => {
    const newId = `cell-${Date.now()}`;
    setCells((prev) => {
      const idx = afterId ? prev.findIndex((c) => c.id === afterId) : prev.length - 1;
      const insertAt = idx >= 0 ? idx + 1 : prev.length;
      const next = [...prev.slice(0, insertAt), { id: newId, code: "", output: null }, ...prev.slice(insertAt)];
      cellsRef.current = next;
      scheduleSave(next);
      return next;
    });
    setActiveCellId(newId);
  };

  const deleteCell = (cellId: string) => {
    setCells((prev) => {
      if (prev.length <= 1) return prev;
      const idx = prev.findIndex((c) => c.id === cellId);
      const next = prev.filter((c) => c.id !== cellId);
      cellsRef.current = next;
      scheduleSave(next);
      if (activeCellId === cellId) {
        setActiveCellId(next[Math.max(0, idx - 1)]!.id);
      }
      return next;
    });
  };

  const handleReset = () => {
    const fresh = splitCells(task.starter);
    cellsRef.current = fresh;
    setCells(fresh);
    setActiveCellId(fresh[0]!.id);
    setExecSeq(0);
    setChecks(null);
    setPassed(null);
    setJustAwarded(0);
    scheduleSave(fresh);
    toast("Kernel restarted & reset to starter code");
  };

  const runCell = async (cellId: string) => {
    if (runningCellId || checking) return;
    const list = cellsRef.current;
    const idx = list.findIndex((c) => c.id === cellId);
    if (idx < 0) return;

    const priorCode = list
      .slice(0, idx)
      .map((c) => c.code)
      .join("\n\n");
    const targetCode = list[idx]!.code;

    setRunningCellId(cellId);
    const t0 = performance.now();
    try {
      const { runPython } = await import("@/lib/runner");
      const script = buildDataLabScript(task, targetCode, false, priorCode);
      const res = await runPython(script);
      if (!res) {
        toast.error("Couldn't reach the Python kernel. Check your internet and try again.");
        return;
      }
      const parsed = parseDataLabOutput(res.stdout);
      const nextCount = execSeqRef.current + 1;
      execSeqRef.current = nextCount;
      setExecSeq(nextCount);
      const out: CellOutput = {
        execCount: nextCount,
        text: parsed.text,
        stderr: res.stderr.trim(),
        table: parsed.table,
        chartPng: parsed.chartPng,
        ms: Math.round(performance.now() - t0),
      };
      setCells((prev) => prev.map((c) => (c.id === cellId ? { ...c, output: out } : c)));
    } finally {
      setRunningCellId(null);
    }
  };

  const checkNotebook = async () => {
    if (runningCellId || checking) return;
    const list = cellsRef.current;
    const lastCell = list[list.length - 1]!;
    const priorCode = list
      .slice(0, -1)
      .map((c) => c.code)
      .join("\n\n");
    const fullCode = joinCells(list);

    setChecking(true);
    setRunningCellId(lastCell.id);
    setJustAwarded(0);
    setUnlockedNext(false);
    const t0 = performance.now();

    try {
      const { runPython } = await import("@/lib/runner");
      const script = buildDataLabScript(task, lastCell.code, true, priorCode);
      const res = await runPython(script);
      if (!res) {
        toast.error("Couldn't reach the Python kernel. Check your internet and try again.");
        return;
      }

      const parsed = parseDataLabOutput(res.stdout);
      const nextCount = execSeqRef.current + 1;
      execSeqRef.current = nextCount;
      setExecSeq(nextCount);

      const out: CellOutput = {
        execCount: nextCount,
        text: parsed.text,
        stderr: res.stderr.trim(),
        table: parsed.table,
        chartPng: parsed.chartPng,
        ms: Math.round(performance.now() - t0),
      };
      setCells((prev) => prev.map((c) => (c.id === lastCell.id ? { ...c, output: out } : c)));

      const resultChecks = parsed.check?.checks ?? [
        {
          label: "Code runs cleanly",
          ok: false,
          note: res.stderr.trim().split("\n").at(-1) || "No check result returned.",
        },
      ];
      const didPass = Boolean(parsed.check?.passed);
      setChecks(resultChecks);
      setPassed(didPass);

      const saved = await submitDataLab({
        taskId: task.id,
        code: fullCode,
        passed: didPass,
      }).catch(() => null);

      if (saved?.ok && saved.data && didPass) {
        setSolved(true);
        setPoints(saved.data.trackPoints);
        setLeftToUnlock(saved.data.leftToUnlock);
        setNextTask(saved.data.next);
        if (saved.data.isNew) {
          setJustAwarded(saved.data.pointsAwarded);
          setUnlockedNext(saved.data.unlockedNext);
          toast.success(`Solved! +${saved.data.pointsAwarded} pts earned`);
        } else {
          toast.success("All checks passed!");
        }
      }
      setTimeout(() => verdictRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    } finally {
      setChecking(false);
      setRunningCellId(null);
    }
  };

  const copyColumn = (col: string) => {
    const snippet = `df["${col}"]`;
    navigator.clipboard?.writeText(snippet).catch(() => null);
    toast.success(`Copied ${snippet}`);
  };

  const currentIdx = allTasks.findIndex((t) => t.id === task.id);
  const busy = Boolean(runningCellId) || checking;

  return (
    <div data-workspace className="flex flex-col gap-3">
      {/* Top Notebook Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            href={`/data-lab/${task.track}`}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-medium text-muted hover:bg-sunken hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden />
            <span className="hidden sm:inline">{track.name}</span>
          </Link>
          <span className="h-5 w-px bg-line" aria-hidden />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="brand">Level {task.level}</Badge>
              <Badge tone={solved ? "brand" : "gold"}>
                {solved ? `Solved · +${task.points} pts` : `+${task.points} pts`}
              </Badge>
              <button
                type="button"
                onClick={() => setShowPicker((v) => !v)}
                className="num inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-muted hover:bg-sunken hover:text-ink"
              >
                Q{currentIdx + 1}/{allTasks.length}
              </button>
              <span className="hidden font-mono text-xs text-muted md:inline">
                {task.id}.ipynb
              </span>
            </div>
            <h1 className="mt-0.5 truncate text-base font-semibold sm:text-lg">{task.title}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-xs font-semibold text-gold sm:inline-flex">
            <Trophy className="size-3.5" aria-hidden />
            <span className="num">{points} / {trackMaxPoints} pts</span>
          </div>
          {saveState !== "idle" && (
            <span className="hidden text-xs text-muted xl:inline">
              {saveState === "saving" ? "Saving…" : "Saved"}
            </span>
          )}
          <Button size="sm" onClick={() => void checkNotebook()} disabled={busy}>
            <Check className="size-4" aria-hidden />
            {checking ? "Checking…" : "Check answer"}
          </Button>
        </div>
      </div>

      {/* Quick Question Switcher */}
      {showPicker && (
        <div className="rounded-2xl border border-line bg-surface p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">{track.name} challenges</p>
            <button type="button" onClick={() => setShowPicker(false)} className="text-xs text-muted hover:text-ink">
              Close
            </button>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
            {allTasks.map((item) => {
              const active = item.id === task.id;
              if (!item.open) {
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-xl border border-dashed border-line px-2.5 py-2 text-xs text-muted opacity-70"
                  >
                    <Lock className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">L{item.level} · {item.title}</span>
                  </div>
                );
              }
              return (
                <Link
                  key={item.id}
                  href={`/data-lab/${task.track}/${item.id}`}
                  onClick={() => setShowPicker(false)}
                  className={cx(
                    "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition-colors",
                    active
                      ? "border-brand bg-brand-soft font-semibold text-brand-strong"
                      : "border-line hover:bg-sunken",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {item.solved ? (
                      <Check filled className="size-4 shrink-0 text-brand" aria-label="Solved" />
                    ) : (
                      <span className="num text-muted">#{item.order}</span>
                    )}
                    <span className="truncate">{item.title}</span>
                  </span>
                  <span className="num shrink-0 text-muted">+{item.points}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-sunken p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("notebook")}
          className={cx(
            "min-h-9 rounded-lg text-sm font-medium transition-colors",
            mobileTab === "notebook" ? "bg-surface text-ink shadow-xs" : "text-muted",
          )}
        >
          Notebook
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("data")}
          className={cx(
            "min-h-9 rounded-lg text-sm font-medium transition-colors",
            mobileTab === "data" ? "bg-surface text-ink shadow-xs" : "text-muted",
          )}
        >
          Task &amp; Dataset ({dataset.filename})
        </button>
      </div>

      {/* Main JupyterLab Split Layout */}
      <div className="grid gap-3 lg:h-[calc(100dvh-10.5rem)] lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
        {/* Left Sidebar: Task Brief + Dataset Explorer */}
        <aside
          className={cx(
            "flex min-h-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-surface p-4",
            mobileTab !== "data" && "hidden lg:flex",
          )}
        >
          <div>
            <p className="text-xs font-semibold tracking-wide text-brand-strong uppercase">Challenge</p>
            <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink">{task.ask}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-muted hover:bg-sunken hover:text-ink"
              >
                <Bulb className="size-3.5 text-gold" aria-hidden />
                {showHint ? "Hide hint" : "Show hint"}
              </button>
              {task.level < 4 && leftToUnlock > 0 && (
                <span className="text-xs text-muted">
                  Solve {leftToUnlock} more in Level {task.level} to unlock Level {task.level + 1}
                </span>
              )}
            </div>
            {showHint && (
              <div className="mt-2.5 rounded-xl border border-gold/30 bg-gold-soft/50 px-3 py-2 text-xs leading-relaxed text-ink">
                {task.hint}
              </div>
            )}
          </div>

          <hr className="border-line" />

          {/* Variable & Dataset Explorer */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">Data Explorer</p>
                <h2 className="text-sm font-semibold">
                  {dataset.title}{" "}
                  <code className="ml-1 rounded bg-sunken px-1.5 py-0.5 text-xs font-normal">{dataset.filename}</code>
                </h2>
              </div>
              <Badge tone="neutral">{dataset.rows.length} rows</Badge>
            </div>
            <p className="mt-1 text-xs text-muted">{dataset.about}</p>

            {/* Click-to-copy column pills */}
            <p className="mt-2.5 text-[0.7rem] text-muted">Click a column to copy <code className="font-mono">df[&quot;col&quot;]</code>:</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {dataset.columns.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  title={`${c.note} — click to copy df["${c.name}"]`}
                  onClick={() => copyColumn(c.name)}
                  className="inline-flex items-center gap-1 rounded-md border border-line bg-sunken/70 px-1.5 py-0.5 font-mono text-[0.7rem] transition-colors hover:border-brand hover:bg-brand-soft/60"
                >
                  <span className="font-semibold text-ink">{c.name}</span>
                  <span className="text-muted">{c.type}</span>
                  <Copy className="size-2.5 text-muted" aria-hidden />
                </button>
              ))}
            </div>

            {/* Dataset preview table */}
            <div className="mt-3 overflow-x-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-left font-mono text-xs">
                <thead className="bg-sunken text-muted">
                  <tr>
                    {dataset.columns.map((c) => (
                      <th key={c.name} className="border-b border-line px-2 py-1.5 font-semibold whitespace-nowrap">
                        {c.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dataset.rows.map((row, rIdx) => (
                    <tr key={rIdx} className={cx("border-b border-line last:border-0", rIdx % 2 === 1 && "bg-sunken/30")}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={cx(
                            "px-2 py-1 whitespace-nowrap",
                            cell === "NaN" ? "italic text-danger" : "text-ink",
                          )}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </aside>

        {/* Right: Authentic Jupyter Notebook Sandbox */}
        <section
          className={cx(
            "flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface",
            mobileTab !== "notebook" && "hidden lg:flex",
          )}
        >
          {/* JupyterLab Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sunken/60 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => void runCell(activeCellId)}
                title="Run active cell (Shift + Enter)"
              >
                <Play className="size-3.5 text-brand" aria-hidden />
                {busy ? "Running…" : "Run cell"}
                <kbd className="hidden rounded border border-line bg-sunken px-1 py-0.5 font-mono text-[0.65rem] text-muted sm:inline">
                  ⇧↵
                </kbd>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => addCellAfter(activeCellId)}
                title="Insert code cell below"
              >
                <Plus className="size-3.5" aria-hidden />
                <span>Code cell</span>
              </Button>
              <Button
                variant="quiet"
                size="sm"
                disabled={busy}
                onClick={handleReset}
                title="Restart kernel and reset to starter code"
              >
                <RefreshCw className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">Restart &amp; reset</span>
              </Button>
            </div>

            {/* Kernel status indicator */}
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-muted">
              <span
                className={cx(
                  "size-2 rounded-full",
                  busy ? "animate-pulse bg-gold-mark" : "bg-[#16a34a]",
                )}
                aria-hidden
              />
              <span>
                {busy
                  ? "Python 3 · Busy"
                  : task.track === "matplotlib"
                    ? "Python 3 · pandas · matplotlib"
                    : "Python 3 · pandas · numpy"}
              </span>
            </div>
          </div>

          {/* Notebook Scrollable Canvas */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3 sm:p-4">
            {/* Compact task reminder on mobile */}
            <div className="rounded-xl border border-brand/25 bg-brand-soft/40 p-3 text-xs leading-relaxed text-ink lg:hidden">
              <p className="font-semibold text-brand-strong">Task</p>
              <p className="mt-0.5">{task.ask}</p>
            </div>

            {/* Cell 0: Preloaded Kernel Setup Cell */}
            <div className="overflow-hidden rounded-xl border border-line/80 bg-sunken/30">
              <button
                type="button"
                onClick={() => setShowSetup((s) => !s)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs text-muted hover:bg-sunken/60"
              >
                <span className="flex items-center gap-2 font-mono">
                  <span className="text-brand-strong">In [0]:</span>
                  <span className="text-ink">Preloaded kernel setup</span>
                  <span className="hidden sm:inline text-muted">
                    (df = pd.read_csv(&quot;{dataset.filename}&quot;){task.track === "matplotlib" ? ", plt" : ""})
                  </span>
                </span>
                <span className="shrink-0 font-medium">{showSetup ? "Hide" : "Inspect"}</span>
              </button>
              {showSetup && (
                <pre className="border-t border-line/70 bg-sunken/50 px-4 py-2.5 font-mono text-xs text-muted">
{`import pandas as pd
import numpy as np${task.track === "matplotlib" ? "\nimport matplotlib.pyplot as plt" : ""}

df = pd.read_csv("${dataset.filename}")  # ${dataset.rows.length} rows × ${dataset.columns.length} columns`}
                </pre>
              )}
            </div>

            {/* Interactive Jupyter Code Cells */}
            {cells.map((cell, index) => {
              const isActive = cell.id === activeCellId;
              const isRunning = runningCellId === cell.id;
              return (
                <div
                  key={cell.id}
                  onClick={() => setActiveCellId(cell.id)}
                  className={cx(
                    "overflow-hidden rounded-xl border transition-colors",
                    isActive
                      ? "border-brand/60 border-l-4 border-l-brand shadow-xs"
                      : "border-line hover:border-line-strong/70",
                  )}
                >
                  {/* Cell Header Strip */}
                  <div className="flex items-center justify-between gap-2 border-b border-line/80 bg-surface px-3 py-1.5">
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className={cx("font-semibold", isRunning ? "text-gold" : "text-brand-strong")}>
                        {isRunning ? "In [*]:" : `In [${cell.output?.execCount ?? index + 1}]:`}
                      </span>
                      <span className="text-muted">Python</span>
                      {cell.output && (
                        <span className="hidden text-[0.7rem] text-muted sm:inline">
                          · ran in {(cell.output.ms / 1000).toFixed(1)}s
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveCellId(cell.id);
                          void runCell(cell.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand-strong hover:bg-brand-soft disabled:opacity-50"
                        title="Run cell (Shift + Enter)"
                      >
                        <Play className="size-3.5" aria-hidden />
                        Run
                      </button>
                      {cells.length > 1 && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteCell(cell.id);
                          }}
                          className="inline-flex items-center rounded-md p-1 text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                          aria-label="Delete cell"
                          title="Delete cell"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Syntax-Highlighted Python Editor */}
                  <JupyterCodeEditor
                    value={cell.code}
                    label={`Notebook cell ${index + 1}`}
                    onFocus={() => setActiveCellId(cell.id)}
                    onChange={(next) => updateCellCode(cell.id, next)}
                    onRunCell={() => void runCell(cell.id)}
                  />

                  {/* Inline Out [n]: Output Area */}
                  {cell.output && (
                    <div className="border-t border-line bg-surface px-3 py-3 sm:px-4">
                      <div className="mb-2 flex items-center justify-between gap-2 font-mono text-xs">
                        <span className={cx("font-semibold", cell.output.stderr ? "text-danger" : "text-muted")}>
                          Out [{cell.output.execCount}]:
                        </span>
                        <span className="text-[0.7rem] text-muted">
                          {cell.output.stderr ? "Error" : cell.output.chartPng ? "Figure" : cell.output.table ? "Table" : "Text"}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {cell.output.stderr && (
                          <pre className="overflow-x-auto rounded-lg border border-danger/30 bg-danger-soft/45 p-3 font-mono text-xs whitespace-pre-wrap text-danger">
                            {cell.output.stderr}
                          </pre>
                        )}
                        {cell.output.chartPng && (
                          <div className="overflow-hidden rounded-xl border border-line bg-white p-2.5 text-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={`data:image/png;base64,${cell.output.chartPng}`}
                              alt="Matplotlib chart output"
                              className="mx-auto max-h-80 w-auto rounded"
                            />
                          </div>
                        )}
                        {cell.output.table && <JupyterTable table={cell.output.table} />}
                        {cell.output.text && (
                          <pre className="overflow-x-auto rounded-lg bg-sunken/70 p-3 font-mono text-xs whitespace-pre-wrap text-ink">
                            {cell.output.text}
                          </pre>
                        )}
                        {!cell.output.stderr && !cell.output.chartPng && !cell.output.table && !cell.output.text && (
                          <p className="font-mono text-xs text-muted italic">
                            (Cell executed with no printed output — tip: put an expression on the last line or use print().)
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Add Code Cell Button */}
            <button
              type="button"
              disabled={busy}
              onClick={() => addCellAfter()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong/60 py-2 text-xs font-medium text-muted transition-colors hover:border-brand hover:bg-brand-soft/30 hover:text-brand-strong disabled:opacity-50"
            >
              <Plus className="size-3.5" aria-hidden />
              Add code cell (scratchpad)
            </button>

            {/* Verification & Score Card */}
            {checks && (
              <div ref={verdictRef} className="rounded-xl border border-line bg-sunken/35 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold tracking-wide text-muted uppercase">Verification results</p>
                  <Badge tone={passed ? "brand" : "danger"}>{passed ? "Passed" : "Needs fixes"}</Badge>
                </div>

                {passed && (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand/40 bg-brand-soft px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
                        <Sparkle className="size-4" aria-hidden />
                      </span>
                      <div className="text-sm">
                        <p className="font-semibold text-brand-strong">
                          {justAwarded > 0 ? `Awesome! You earned +${justAwarded} points` : "All checks passed!"}
                        </p>
                        {unlockedNext && (
                          <p className="text-xs text-brand-strong/90">Level {task.level + 1} is now unlocked!</p>
                        )}
                      </div>
                    </div>
                    {nextTask && (
                      <LinkButton href={`/data-lab/${task.track}/${nextTask.id}`} size="sm">
                        Next question
                        <ArrowRight className="size-4" aria-hidden />
                      </LinkButton>
                    )}
                  </div>
                )}

                <ul className="space-y-1.5">
                  {checks.map((c, i) => (
                    <li
                      key={i}
                      className={cx(
                        "flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-xs",
                        c.ok
                          ? "border-brand/30 bg-brand-soft/40 text-ink"
                          : "border-danger/30 bg-danger-soft/40 text-ink",
                      )}
                    >
                      <span className={cx("mt-0.5 font-bold", c.ok ? "text-brand-strong" : "text-danger")}>
                        {c.ok ? "✓" : "✗"}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium">{c.label}</p>
                        {!c.ok && c.note && <p className="mt-0.5 text-muted">{c.note}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
