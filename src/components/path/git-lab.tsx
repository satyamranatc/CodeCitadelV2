"use client";
import { LayoutGroup } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState } from "react";
import { branchOf, empty, headId, layout, reached, status, type, type Repo } from "@/lib/path/git";
import type { Stage } from "@/lib/path/types";
import { Bulb, Check, RefreshCw } from "../icons";
import { cx } from "../ui";
import { Rich } from "./world";

type Props = Omit<Extract<Stage, { v: "git" }>, "v"> & { onDone?: () => void };
const begin = (start: string[]) => start.reduce<Repo>((r, l) => type(r, l).repo, empty());
const GAP = 78, ROW = 62, TOP = 46;

/** The history as a picture. New commits come in from the left, and the name tags walk to where they point. */
function Graph({ r }: { r: Repo }) {
  const { list, rows } = layout(r), box = useRef<HTMLDivElement>(null), at = new Map(list.map((c) => [c.id, c])), X = (x: number) => 46 + x * GAP, Y = (y: number) => TOP + 14 + y * ROW, w = Math.max(300, X(list.length - 1) + 60), h = Y(Math.max(0, rows - 1)) + 48, here = headId(r), on = branchOf(r);
  useEffect(() => { box.current?.scrollTo({ left: 9999, behavior: "smooth" }); }, [list.length]);
  const tags = [...Object.entries(r.branches).map(([n, id]) => ({ n, id, kind: n === on ? "here" : "branch" })), ...Object.entries(r.seen).map(([n, id]) => ({ n: `origin/${n}`, id, kind: "far" })), ...Object.entries(r.tags).map(([n, id]) => ({ n, id, kind: "tag" })), ...(!on && here ? [{ n: "HEAD", id: here, kind: "here" }] : [])], level = new Map<string, number>();
  if (!list.length) return <p className="grid min-h-28 place-items-center rounded-2xl border-2 border-dashed border-line-strong px-5 text-center text-muted">{r.ready ? "No commits yet. The first one will appear here." : "Git isn’t watching this folder yet."}</p>;
  const placed = tags.map((t) => { const l = level.get(t.id) ?? 0; level.set(t.id, l + 1); return { ...t, l }; }), up = Math.max(0, ...placed.map((t) => (at.get(t.id)?.y === 0 ? t.l : 0))) * 22;
  return <div ref={box} tabIndex={0} aria-label="Your history" className="overflow-x-auto rounded-2xl bg-sunken"><svg viewBox={`0 ${-up} ${w} ${h + up}`} style={{ width: w, height: h + up }} className="mx-auto block" role="img" aria-label={list.map((c) => `${c.id} ${c.msg}`).join(", ")}>
    {list.flatMap((c) => c.parents.filter((p) => at.has(p)).map((p) => { const a = at.get(p)!, x1 = X(a.x), y1 = Y(a.y), x2 = X(c.x), y2 = Y(c.y); return <path key={`${p}${c.id}`} d={y1 === y2 ? `M${x1} ${y1}H${x2}` : y2 > y1 ? `M${x1} ${y1}C${x1 + 30} ${y2} ${x1 + 20} ${y2} ${x2} ${y2}` : `M${x1} ${y1}C${x2 - 20} ${y1} ${x2 - 30} ${y2} ${x2} ${y2}`} fill="none" strokeWidth={3} className={cx("animate-[fade_500ms]", c.alive ? "stroke-brand-mid" : "stroke-line-strong opacity-40")} strokeDasharray={c.alive ? undefined : "4 5"} />; }))}
    {list.map((c) => <m.g key={c.id} initial={{ opacity: 0, x: X(c.x) - 26, y: Y(c.y) }} animate={{ opacity: c.alive ? 1 : 0.4, x: X(c.x), y: Y(c.y) }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>{c.id === here && <circle r={18} className="fill-brand-pale" />}<circle r={11} strokeWidth={3} className={c.id === here ? "fill-brand stroke-brand" : "fill-surface stroke-brand-mid"} /><text y={27} fontSize={10.5} textAnchor="middle" strokeWidth={4} paintOrder="stroke" className="fill-ink stroke-sunken font-mono">{c.id}</text><text y={39} fontSize={9.5} textAnchor="middle" strokeWidth={4} paintOrder="stroke" className="fill-muted stroke-sunken">{c.msg.length > 14 ? `${c.msg.slice(0, 13)}…` : c.msg}<title>{c.msg}</title></text></m.g>)}
    {placed.map((t) => { const c = at.get(t.id); if (!c) return null; const width = t.n.length * 6.6 + 16; return <m.g key={`${t.kind === "here" ? "branch" : t.kind}${t.n}`} initial={false} animate={{ x: X(c.x), y: Y(c.y) - 33 - t.l * 22 }} transition={{ type: "spring", stiffness: 220, damping: 24 }}><rect x={-width / 2} y={-9} width={width} height={18} rx={9} className={t.kind === "here" ? "fill-brand" : t.kind === "tag" ? "fill-gold-mark" : t.kind === "far" ? "fill-surface stroke-line-strong" : "fill-brand-pale"} /><text y={4} fontSize={11} fontWeight={600} textAnchor="middle" className={t.kind === "here" ? "fill-on-brand" : t.kind === "tag" ? "fill-[#2b1a00]" : t.kind === "far" ? "fill-muted" : "fill-brand-strong"}>{t.n}</text></m.g>; })}
  </svg></div>;
}
const WORD = { new: "new", changed: "changed", deleted: "deleted" };
/** The folder, the staging area and the history. A file slides from one to the next. */
function Places({ r }: { r: Repo }) {
  const s = status(r), here = headId(r), saved = here ? Object.keys(r.commits[here]!.tree).filter((f) => !s.some((x) => x.name === f && (x.staged || x.work))) : [];
  const chip = (name: string, note: string | null, tone: string, id: string) => <m.li layout layoutId={id} key={id} transition={{ type: "spring", stiffness: 300, damping: 30 }} className={cx("rounded-lg px-1 py-1.5 font-mono text-[0.6875rem] sm:px-2.5 sm:text-[0.8125rem] leading-tight font-medium break-all", tone)}>{name}{note && <span className="block font-sans text-xs font-normal opacity-80">{note}</span>}</m.li>;
  const cols = [["Your folder", s.filter((f) => f.work).map((f) => chip(f.name, f.clash ? "conflict" : WORD[f.work!], f.clash ? "bg-danger-soft text-danger" : "bg-gold-soft text-gold", `${f.name}-w`))], ["Staged", s.filter((f) => f.staged).map((f) => chip(f.name, WORD[f.staged!], "bg-[#dcf5ea] text-[#0e6b47] dark:bg-[#0a2c20] dark:text-[#6fdcae]", f.work ? `${f.name}-s` : `${f.name}-w`))], ["Saved", saved.map((f) => chip(f, null, "bg-brand-soft text-brand-strong", `${f}-w`))]] as const;
  return <LayoutGroup><div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">{cols.map(([name, items]) => <div key={name} className="min-w-0 rounded-2xl bg-sunken p-1.5 sm:p-3"><p className="mb-2 text-sm font-semibold">{name}</p><ul className="grid min-h-11 content-start gap-1.5">{items.length ? items : <li className="px-1 text-sm text-muted">nothing</li>}</ul></div>)}</div></LayoutGroup>;
}

/** A terminal with a small Git behind it, and a task to solve with it. */
export function GitLab({ start = [], task, goal, tips, onDone }: Props) {
  const [r, setR] = useState(() => begin(start)), [log, setLog] = useState<{ line: string; out: string; bad?: boolean }[]>([]), [text, setText] = useState(""), [hint, setHint] = useState(0), [won, setWon] = useState(false), [back, setBack] = useState(0), out = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  useEffect(() => { out.current?.scrollTo({ top: out.current.scrollHeight }); }, [log]);
  const enter = (line: string) => {
    setText(""); setBack(0); if (!line.trim()) return; if (line.trim() === "clear") { setLog([]); return; }
    const x = type(r, line), ok = !won && reached(x.repo, goal); setR(x.repo); setLog((l) => [...l, { line, out: x.out, bad: x.bad }].slice(-60)); if (ok) { setWon(true); onDone?.(); }
  };
  const past = (by: number) => { const n = Math.max(0, Math.min(log.length, back + by)); setBack(n); setText(n ? log[log.length - n]!.line : ""); };
  const far = r.remote ? Object.entries(r.remote) : [];
  return <div className="mx-auto grid max-w-3xl gap-3.5">
    <div className={cx("flex items-start gap-3 rounded-2xl px-4 py-3 transition-colors duration-500", won ? "bg-[#dcf5ea] dark:bg-[#0a2c20]" : "bg-brand-soft")} role="status"><Check filled={won} className={cx("mt-0.5 size-6 shrink-0", won ? "text-[#1f9d6b]" : "text-brand-mid")} /><p><strong className="font-semibold">{won ? "Done. " : "Your task. "}</strong>{won ? "Go on, or keep trying things out here." : <Rich>{task}</Rich>}</p></div>
    <Places r={r} /><Graph r={r} />
    {far.length > 0 && <p className="num text-sm text-muted">On origin: {far.map(([b, id]) => `${b} at ${id}`).join(", ")}</p>}
    <div className="overflow-hidden rounded-2xl border border-line-strong bg-surface focus-within:border-brand" onClick={() => { if (!getSelection()?.toString()) input.current?.focus(); }}>
      <div ref={out} tabIndex={0} aria-label="Output" aria-live="polite" className="max-h-56 min-h-16 overflow-y-auto px-4 pt-3 font-mono text-sm leading-relaxed">{log.length ? log.map((l, i) => <div key={i} className="mb-1.5"><p className="break-words"><span className="text-brand-strong">$ </span>{l.line}</p>{l.out && <p className={cx("break-words whitespace-pre-wrap", l.bad ? "text-danger" : "text-muted")}>{l.out}</p>}</div>) : <p className="text-muted">Type a command below and press Enter.</p>}</div>
      <form className="flex items-center gap-2 border-t border-line px-4 py-1.5" onSubmit={(e) => { e.preventDefault(); enter(text); }}><span aria-hidden className="font-mono font-semibold text-brand-strong">$</span><input ref={input} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); past(1); } else if (e.key === "ArrowDown") { e.preventDefault(); past(-1); } }} aria-label="Command" placeholder="git status" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go" className="min-h-11 w-full min-w-0 bg-transparent font-mono text-base outline-none" /><button type="submit" className="min-h-10 shrink-0 rounded-lg bg-brand px-4 font-medium text-on-brand hover:bg-brand-strong">Run</button></form></div>
    <div className="flex flex-wrap items-center gap-2">{tips.slice(0, hint).map((t, i) => <button key={i} type="button" onClick={() => { setText(t); input.current?.focus(); }} className="min-h-10 max-w-full rounded-lg bg-gold-soft px-3 py-1.5 text-left font-mono text-sm break-words hover:outline-2 hover:outline-gold-mark">{t}</button>)}{hint < tips.length && !won && <button type="button" onClick={() => setHint(hint + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-medium text-brand-strong hover:bg-brand-soft"><Bulb className="size-5" />{hint ? "Next step" : "Show me how"}</button>}{log.length > 0 && <button type="button" onClick={() => { setR(begin(start)); setLog([]); setHint(0); }} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-medium text-muted hover:bg-sunken"><RefreshCw className="size-4.5" />Start again</button>}</div></div>;
}
