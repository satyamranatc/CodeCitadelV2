"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { Difficulty, InterviewQuestion } from "@/lib/interview-bank";
import { Bulb, Check, ChevronRight } from "./icons";
import { Badge, cx, Meter, Panel } from "./ui";

const DIFF_TONE: Record<Difficulty, "brand" | "gold" | "danger"> = {
  easy: "brand",
  medium: "gold",
  hard: "danger",
};

/** Text whose `code` reads as code. */
const Words = ({ text }: { text: string }) => text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i} className="rounded-md bg-sunken px-1.5 py-0.5 text-[0.9em] text-ink">{part}</code> : part));

const STORAGE_PREFIX = "cc-interview-revised:";
const EMPTY = "[]";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
};

export function InterviewList({ slug, questions, revise }: { /** Staff only read the questions, so nothing is ticked off for them. */ revise: boolean; slug: string; questions: InterviewQuestion[] }) {
  const [query, setQuery] = useState("");
  const [diff, setDiff] = useState<"all" | Difficulty>("all");
  const [onlyLeft, setOnlyLeft] = useState(false);
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set([questions[0]?.id ?? ""]));
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(STORAGE_PREFIX + slug) ?? EMPTY;
      } catch {
        return EMPTY;
      }
    },
    () => EMPTY,
  );
  const revised = useMemo(() => {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return new Set(revise && Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : []);
    } catch {
      return new Set<string>();
    }
  }, [raw, revise]);

  function toggleRevised(id: string) {
    const next = new Set(revised);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    try {
      localStorage.setItem(STORAGE_PREFIX + slug, JSON.stringify([...next]));
    } catch {
      // Ignore storage errors in private windows.
    }
    listeners.forEach((fn) => fn());
  }

  function toggleOpen(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return questions.filter((item) => {
      if (diff !== "all" && item.difficulty !== diff) return false;
      if (onlyLeft && revised.has(item.id)) return false;
      if (!q) return true;
      return (
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
      );
    });
  }, [questions, query, diff, onlyLeft, revised]);

  const doneCount = questions.filter((q) => revised.has(q.id)).length;
  const pct = questions.length ? Math.round((doneCount / questions.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <Panel className="p-4 sm:p-5">
        {revise && <><p className="mb-2 flex justify-between gap-3"><span className="font-medium">Revised</span><span className="num text-muted">{doneCount} of {questions.length}</span></p>
        <Meter value={pct} label={`${pct}% revised`} /></>}
        <div className={cx(revise && "mt-5", "flex flex-wrap items-center gap-2.5")}>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a question or topic" aria-label="Search interview questions" className="field flex-1 basis-60" />
          <select aria-label="Difficulty" className="field w-auto!" value={diff} onChange={(e) => setDiff(e.target.value as typeof diff)}><option value="all">Any difficulty</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
          {revise && <label className="flex min-h-11 items-center gap-2.5 px-1"><input type="checkbox" className="size-4.5 accent-brand" checked={onlyLeft} onChange={() => setOnlyLeft(!onlyLeft)} />Only what&rsquo;s left</label>}
        </div>
      </Panel>

      {/* Questions List */}
      {!shown.length ? (
        <Panel className="p-8 text-center text-muted">Nothing here. Try another word or difficulty.</Panel>
      ) : (
        <ol className="space-y-3">
          {shown.map((item) => {
            const index = questions.findIndex((x) => x.id === item.id) + 1;
            const isOpen = openIds.has(item.id);
            const isDone = revised.has(item.id);
            return (
              <li key={item.id}>
                <Panel className={cx("overflow-hidden transition-colors", isDone && "border-brand/40")}>
                  <div className="flex items-start gap-3 p-4 sm:p-5">
                    <button
                      type="button"
                      onClick={() => toggleOpen(item.id)}
                      aria-expanded={isOpen}
                      className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                    >
                      <span
                        className={cx(
                          "num mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl text-sm font-semibold",
                          isDone ? "bg-brand text-on-brand" : "bg-brand-soft text-brand-strong",
                        )}
                      >
                        {isDone ? <Check className="size-4" aria-hidden /> : String(index).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <Badge tone={DIFF_TONE[item.difficulty]}>{item.difficulty[0]!.toUpperCase() + item.difficulty.slice(1)}</Badge>
                          <span className="text-sm text-muted">{item.topic}</span>
                        </span>
                        <span className="mt-2 block text-base leading-snug font-semibold sm:text-lg">
                          <Words text={item.q} />
                        </span>
                      </span>
                      <ChevronRight
                        aria-hidden
                        className={cx(
                          "mt-1 size-5 shrink-0 text-muted transition-transform duration-150",
                          isOpen && "rotate-90 text-brand",
                        )}
                      />
                    </button>
                  </div>

                  {isOpen && (
                    <div className="border-t border-line bg-sunken/35 px-4 py-4 sm:px-5 sm:py-5">
                      <p className="prose-text leading-relaxed"><Words text={item.a} /></p>
                      {item.code && (
                        <pre className="code-block mt-3 overflow-x-auto text-sm">
                          <code>{item.code}</code>
                        </pre>
                      )}
                      {item.tip && (
                        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm text-brand-strong">
                          <Bulb filled className="mt-0.5 size-4 shrink-0" aria-hidden />
                          <p>
                            <strong className="font-semibold">Tip:</strong> <Words text={item.tip} />
                          </p>
                        </div>
                      )}
                      {revise && <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleRevised(item.id)}
                          className={cx(
                            "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors",
                            isDone
                              ? "bg-brand text-on-brand"
                              : "border border-line-strong bg-surface text-ink hover:border-brand hover:bg-brand-soft hover:text-brand-strong",
                          )}
                        >
                          <Check className="size-4" aria-hidden />
                          {isDone ? "Revised" : "Mark as revised"}
                        </button>
                      </div>}
                    </div>
                  )}
                </Panel>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
