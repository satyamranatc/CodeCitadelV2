"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { Difficulty, InterviewQuestion } from "@/lib/interview-bank";
import { Bulb, Check, ChevronRight } from "./icons";
import { Badge, Button, cx, Meter, Panel } from "./ui";

const DIFF_TONE: Record<Difficulty, "brand" | "gold" | "danger"> = {
  easy: "brand",
  medium: "gold",
  hard: "danger",
};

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

export function InterviewList({ slug, questions }: { slug: string; questions: InterviewQuestion[] }) {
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
      return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : []);
    } catch {
      return new Set<string>();
    }
  }, [raw]);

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
        item.topic.toLowerCase().includes(q) ||
        item.askedAt.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [questions, query, diff, onlyLeft, revised]);

  const doneCount = questions.filter((q) => revised.has(q.id)).length;
  const pct = questions.length ? Math.round((doneCount / questions.length) * 100) : 0;
  const allOpen = shown.length > 0 && shown.every((q) => openIds.has(q.id));

  return (
    <div className="space-y-6">
      {/* Progress & Filter Bar */}
      <Panel className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="font-medium">Revision progress</span>
              <span className="num text-sm text-muted">
                {doneCount} of {questions.length} revised ({pct}%)
              </span>
            </div>
            <Meter value={pct} label={`${pct}% revised`} />
          </div>
          <Button
            size="sm"
            variant="quiet"
            onClick={() => setOpenIds(allOpen ? new Set() : new Set(shown.map((q) => q.id)))}
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search question, topic, or Indore company…"
            aria-label="Search interview questions"
            className="field min-h-10! flex-1 sm:max-w-sm"
          />
          <div role="group" aria-label="Difficulty" className="inline-flex gap-1 rounded-xl bg-sunken p-1">
            {(["all", "easy", "medium", "hard"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={diff === d}
                onClick={() => setDiff(d)}
                className={cx(
                  "min-h-8 cursor-pointer rounded-lg px-3 text-sm font-medium capitalize transition-colors",
                  diff === d ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
                )}
              >
                {d}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-pressed={onlyLeft}
            onClick={() => setOnlyLeft((v) => !v)}
            className={cx(
              "min-h-10 cursor-pointer rounded-xl border px-3 text-sm font-medium transition-colors",
              onlyLeft
                ? "border-brand bg-brand-soft text-brand-strong"
                : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            Only unrevised
          </button>
        </div>
      </Panel>

      {/* Questions List */}
      {!shown.length ? (
        <Panel className="p-8 text-center text-muted">
          No questions match your current filter. Try clearing the search or switching difficulty.
        </Panel>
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
                          <Badge tone={DIFF_TONE[item.difficulty]}>{item.difficulty}</Badge>
                          <span className="text-xs font-medium text-muted">{item.topic}</span>
                          {item.askedAt.map((c) => (
                            <span key={c} className="rounded-full bg-sunken px-2 py-0.5 text-xs text-muted">
                              {c}
                            </span>
                          ))}
                        </span>
                        <span className="mt-2 block text-base leading-snug font-semibold sm:text-lg">
                          {item.q}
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
                      <p className="prose-text leading-relaxed">{item.a}</p>
                      {item.code && (
                        <pre className="code-block mt-3 overflow-x-auto text-sm">
                          <code>{item.code}</code>
                        </pre>
                      )}
                      {item.tip && (
                        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm text-brand-strong">
                          <Bulb filled className="mt-0.5 size-4 shrink-0" aria-hidden />
                          <p>
                            <strong className="font-semibold">Indore interview tip:</strong> {item.tip}
                          </p>
                        </div>
                      )}
                      <div className="mt-4 flex justify-end">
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
                      </div>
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
