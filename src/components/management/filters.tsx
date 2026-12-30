"use client";
import { useState, type ReactNode } from "react";
import { Button, cx, FIRST } from "@/components/ui";

/** What stands above every list of management: a search, a few choices, and how much is left of the list. */
export const Find = ({ value, onChange, label, hint }: { value: string; onChange: (v: string) => void; label: string; hint: string }) => <input type="search" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder={hint} className="field" />;
export const Choose = ({ label, value, onChange, options, all, className }: { label: string; value: string; onChange: (v: string) => void; options: readonly { id: string; name: string }[]; /** What nothing chosen is called. Left out, one of the options is always on. */ all?: string; className?: string }) => (
  <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cx("field", className)}>{all && <option value="">{all}</option>}{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
);

/** `Choices` for a list that is already on the page: it looks the same, but nothing has to be loaded again. */
export const Kinds = <T extends string>({ label, items, value, onChange }: { label: string; items: readonly (readonly [T, string, number?])[]; value: T; onChange: (v: T) => void }) => (
  <div role="group" aria-label={label} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-sunken p-1 [scrollbar-width:none]">{items.map(([id, name, n]) => (
    <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)} className={cx("inline-flex min-h-10 shrink-0 items-center rounded-lg px-3.5 font-medium whitespace-nowrap transition-colors", id === value ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>{name}{n !== undefined && <span className="num ml-1.5 text-sm text-muted">{n}</span>}</button>
  ))}</div>
);

/** "12 of 58 students", and the way back to all of them. */
export const Found = ({ n, of, what, clear }: { n: number; of: number; what: string; clear?: () => void }) => (
  <div className="mt-3 mb-4 flex min-h-11 items-center justify-between gap-4"><p className="num text-muted" aria-live="polite">{n === of ? `${of} ${what}` : `${n} of ${of} ${what}`}</p>{clear && <Button variant="quiet" onClick={clear}>Clear filters</Button>}</div>
);

/** Long lists begin with a few. `cut` gives the part to draw, `rest` the button for the others. */
export function useFirst(first = FIRST) {
  const [all, setAll] = useState(false);
  return { cut: <T,>(list: T[]) => (all ? list : list.slice(0, first)), rest: (n: number, what: string): ReactNode => !all && n > first && <p className="mt-4 text-center"><Button variant="secondary" onClick={() => setAll(true)}>Show all {n} {what}</Button></p> };
}
