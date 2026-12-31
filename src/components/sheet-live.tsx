"use client";
import { type KeyboardEvent, useId, useMemo, useRef, useState } from "react";
import type { LiveSheet } from "@/lib/notes-types";
import { type Book, cellAt, Err, formatText, letters, open, placeOf, type Raw, show, typed, type Val } from "@/lib/sheet";
import { Bulb, Check, RefreshCw } from "./icons";
import { Button, cx } from "./ui";

/** What an error means, said the way the notes say it. */
const WHY: Record<string, string> = { "#DIV/0!": "It divides by an empty cell or by 0.", "#VALUE!": "It tries to count with a word, or a part of the formula is missing.", "#NAME?": "It doesn’t know a word in there. Look for a spelling mistake, or for a word without quotes.", "#REF!": "It points to a place that isn’t there.", "#N/A": "It looked and didn’t find it.", "#SPILL!": "The answer has no room. Something stands in its way.", "#LOOP!": "The formula uses its own cell.", "#NUM!": "That number can’t be worked out.", "#CALC!": "No row fits." };
const LOOKS = { rupee: '"₹"#,##0.##', percent: "0.##%", date: "dd-mm-yyyy" };
function look(v: Val, kind?: "rupee" | "percent" | "date") {
  if (typeof v !== "number" || !kind) return typeof v === "number" ? show(Math.round(v * 1e6) / 1e6) : show(v); if (kind === "date") return formatText(v, LOOKS.date);
  const n = kind === "percent" ? v * 100 : v, d = Math.min(2, (String(Math.round(Math.abs(n) * 100) / 100).split(".")[1] ?? "").length), t = Math.abs(n).toFixed(d); return `${n < 0 ? "-" : ""}${kind === "rupee" ? "₹" : ""}${kind === "rupee" ? Number(t).toLocaleString("en-IN", { minimumFractionDigits: d }) : t}${kind === "percent" ? "%" : ""}`;
}
/** Two results are the same when nobody could see a difference. */
const same = (a: Val, b: Val) => (typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 0.005 : a instanceof Err && b instanceof Err ? a.code === b.code : a === b || (typeof a === "string" && typeof b === "string" && a.toLowerCase() === b.toLowerCase()));
/** Excel closes a bracket you forgot. */
const closed = (s: string) => { if (!s.startsWith("=")) return s; const t = s.replace(/"[^"]*"?/g, ""), n = (t.match(/\(/g)?.length ?? 0) - (t.match(/\)/g)?.length ?? 0); return n > 0 ? s + ")".repeat(n) : s; };

/** A small sheet that really counts, inside the page. The gold cells are the reader's, but every other cell may be changed as well, to see what follows. */
export function SheetLive({ q, sheet, caption }: { q: string; sheet: LiveSheet; caption: string }) {
  const id = useId(), { name, view, tasks, looks = {}, tables } = sheet, [cells, setCells] = useState<Record<string, Raw>>(sheet.cells), [at, setAt] = useState(tasks[0]?.at ?? "A1"), [draft, setDraft] = useState<string | null>(null), [told, setTold] = useState(false), bar = useRef<HTMLInputElement>(null), caret = useRef<[number, number] | null>(null), drag = useRef<{ from: string; a: number; rest: string } | null>(null);
  const [r1, c1, r2, c2] = useMemo(() => { const [a = "A1", b = a] = view.split(":"); return [...placeOf(a), ...placeOf(b)] as const; }, [view]);
  const x = useMemo(() => { const book: Book = { sheets: { [name]: cells }, tables }; return open(book); }, [cells, name, tables]);
  const raw = cells[at] ?? null, text = draft ?? (raw === null ? "" : typeof raw === "number" && looks[at] === "percent" ? `${Number((raw * 100).toPrecision(12))}%` : typeof raw === "number" && looks[at] === "date" ? formatText(raw, LOOKS.date) : String(raw));
  const state = tasks.map((t) => { const mine = cells[t.at] ?? null, v = x.cell(name, t.at), want = x.ask(t.f, name, t.at), first = Array.isArray(want) ? want[0]![0]! : want; return { ...t, mine, v, right: mine !== null && same(v, first) && (!t.f.startsWith("=") || (typeof mine === "string" && mine.startsWith("="))), byHand: mine !== null && same(v, first) }; }), done = state.filter((s) => s.right).length;
  const keep = (to?: string) => { if (draft !== null) { const v = typed(closed(draft)); setCells((c) => ({ ...c, [at]: v })); setDraft(null); } if (to) { setAt(to); setTold(false); } };
  const near = (k: string, dr: number, dc: number) => { const [r, c] = placeOf(k); return cellAt(Math.min(r2, Math.max(r1, r + dr)), Math.min(c2, Math.max(c1, c + dc))); };
  /** While a formula waits for an address, a click on a cell writes it, as in Excel. */
  const waits = () => { if (draft === null || !draft.startsWith("=")) return null; const i = bar.current?.selectionStart ?? draft.length; return /[=+\-*/^&<>(,:]\s*$/.test(draft.slice(0, i)) ? i : null; };
  const press = (k: string) => { const i = waits(); if (i === null || k === at) return false; const rest = draft!.slice(i), t = draft!.slice(0, i) + k; drag.current = { from: k, a: i, rest }; setDraft(t + rest); caret.current = [t.length, t.length]; requestAnimationFrame(() => { bar.current?.focus(); if (caret.current) bar.current?.setSelectionRange(...caret.current); }); return true; };
  const pull = (k: string) => { const d = drag.current; if (!d || draft === null) return; const [a, b] = placeOf(d.from), [r, c] = placeOf(k), range = k === d.from ? k : `${cellAt(Math.min(a, r), Math.min(b, c))}:${cellAt(Math.max(a, r), Math.max(b, c))}`, t = draft.slice(0, d.a) + range; setDraft(t + d.rest); caret.current = [t.length, t.length]; };
  const keys = (e: KeyboardEvent) => {
    const way: Record<string, [number, number]> = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0] }; if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "F2") { e.preventDefault(); bar.current?.focus(); } else if (way[e.key]) { e.preventDefault(); keep(near(at, ...way[e.key]!)); } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); setCells((c) => ({ ...c, [at]: null })); } else if (e.key.length === 1) { e.preventDefault(); setDraft(e.key); requestAnimationFrame(() => { bar.current?.focus(); bar.current?.setSelectionRange(1, 1); }); }
  };
  const now = state.find((s) => s.at === at), v = x.cell(name, at), changed = cells !== sheet.cells;
  const says = draft !== null ? "Press Enter when you are done." : done === tasks.length && tasks.length ? "Right! Now change one of the other numbers, and watch what follows." : now?.right ? `${at} is right. ${tasks.length - done} more to go.` : now?.byHand ? `The number in ${at} is right, but you typed it yourself. Let the cell work it out: begin with =.` : v instanceof Err ? `${at} says ${v.code}. ${WHY[v.code] ?? ""}` : now && now.mine !== null ? `${at} shows ${look(v, looks[at]) || "nothing"}. That isn’t it yet.${now.hint ? ` ${now.hint}` : ""}` : now?.hint && told ? now.hint : `Click a ${tasks.length ? "gold " : ""}cell and type. A formula begins with =.`;
  return (
    <figure className="max-w-[48rem]">
      <div className="overflow-hidden rounded-3xl border-2 border-[#217346]/35 bg-surface">
        <div className="border-b border-line px-5 pt-4 pb-4 sm:px-6"><p className="text-base font-medium text-[#217346] dark:text-[#6ee7b7]">Try it here. This sheet really counts.</p><p id={id} className="mt-1 text-lg font-semibold text-pretty">{q}</p></div>
        <form className="flex items-stretch border-b border-line bg-sunken" onSubmit={(e) => { e.preventDefault(); keep(near(at, tasks.some((t) => t.at === near(at, 1, 0)) || !now ? 1 : 0, 0)); }}>
          <span className="num grid min-w-14 place-items-center border-r border-line px-2 text-base font-medium">{at}</span><label htmlFor={`${id}bar`} className="grid place-items-center pr-1 pl-3 text-base text-muted italic">fx<span className="sr-only">, what stands in {at}</span></label>
          <input id={`${id}bar`} ref={bar} value={text} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setDraft(null); } }} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" className="min-h-12 min-w-0 flex-1 bg-transparent px-2 font-mono text-base outline-none focus:bg-surface" />
          {draft !== null && <button type="submit" aria-label="Enter" className="grid w-13 cursor-pointer place-items-center bg-brand text-on-brand"><Check filled aria-hidden className="size-5" /></button>}
        </form>
        <div tabIndex={0} role="grid" aria-describedby={id} aria-label={`Sheet ${name}. Move with the arrow keys.`} aria-activedescendant={`${id}${at}`} onKeyDown={keys} onPointerUp={() => { drag.current = null; }} className="max-h-[23rem] overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset">
          <table className="min-w-full border-separate border-spacing-0 text-base select-none">
            <thead><tr role="row"><td className="sticky top-0 left-0 z-20 w-10 border-r border-b border-line bg-sunken" />{Array.from({ length: c2 - c1 + 1 }, (_, i) => <th key={i} scope="col" className="sticky top-0 z-10 min-w-16 border-r border-b border-line bg-sunken py-0.5 text-center text-sm font-medium text-muted">{letters(c1 + i)}</th>)}</tr></thead>
            <tbody>{Array.from({ length: r2 - r1 + 1 }, (_, i) => r1 + i).map((r) => <tr key={r} role="row"><th scope="row" className="num sticky left-0 z-10 border-r border-b border-line bg-sunken px-2 text-center text-sm font-medium text-muted">{r}</th>{Array.from({ length: c2 - c1 + 1 }, (_, i) => cellAt(r, c1 + i)).map((k) => {
              const val = x.cell(name, k), s = state.find((t) => t.at === k), mine = draft !== null && k === at; return <td key={k} id={`${id}${k}`} role="gridcell" aria-selected={k === at} onPointerDown={(e) => { if (press(k)) e.preventDefault(); else keep(k); }} onPointerEnter={(e) => { if (e.buttons) pull(k); }} onDoubleClick={() => bar.current?.focus()} className={cx("h-10 cursor-cell border-r border-b border-line px-2.5 whitespace-nowrap", typeof val === "number" && !mine ? "num text-right" : "text-left", s ? s.right ? "bg-brand-soft font-semibold text-brand-strong" : "bg-gold-soft" : r === 1 && typeof val === "string" && "font-semibold", val instanceof Err && "text-danger", k === at && "outline-[2.5px] -outline-offset-2 outline-[#217346] outline-solid")}>{mine ? draft : look(val, looks[k])}</td>;
            })}</tr>)}</tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line px-5 py-4 sm:px-6"><p role="status" className={cx("min-w-0 flex-1 basis-64 text-base", done === tasks.length && tasks.length ? "font-medium text-brand-strong" : "text-muted")}>{says}</p>
          <div className="flex gap-1">{tasks.length > 0 && done < tasks.length && <Button size="sm" variant="quiet" className="min-h-11" onClick={() => { if (now?.hint && !told) { setTold(true); return; } setDraft(null); setCells((c) => ({ ...c, ...Object.fromEntries(tasks.map((t) => [t.at, t.f])) })); }}><Bulb aria-hidden />{now?.hint && !told ? "Hint" : "Show me"}</Button>}{(changed || draft !== null) && <Button size="sm" variant="quiet" className="min-h-11" onClick={() => { setCells(sheet.cells); setDraft(null); setTold(false); setAt(tasks[0]?.at ?? "A1"); }}><RefreshCw aria-hidden />Start over</Button>}</div>
        </div>
      </div>
      {caption && <figcaption className="mt-3 max-w-[62ch] text-base text-muted">{caption}</figcaption>}
    </figure>
  );
}
