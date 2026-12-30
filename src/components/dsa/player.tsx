"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { readGiven, RUNS, shuffled, written, type Toy } from "@/lib/dsa/play";
import { PLACES } from "@/lib/dsa/steps";
import type { Ask } from "@/lib/dsa/types";
import { CodeView } from "../code-view";
import { ChevronLeft, ChevronRight, Play, RefreshCw } from "../icons";
import { Button, cx, Panel } from "../ui";
import { Picture, roomFor } from "./picture";

interface Code { lines: string[]; marks: Record<string, number> }
const SPEEDS = [["Slow", 2600], ["Normal", 1500], ["Fast", 750]] as const, LANGS = [["python", "Python"], ["java", "Java"]] as const;
const input = "num h-11 w-full min-w-0 rounded-xl border border-line-strong/60 bg-surface px-3 text-base outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30";

/** Plays an algorithm on the student's own numbers: the picture, the sentence and the line of code always belong together. */
export function DsaPlayer({ toy, python, java }: { toy: Toy; python: Code; java: Code }) {
  const [typed, setTyped] = useState(() => written(toy)), [given, setGiven] = useState(toy.start), [problem, setProblem] = useState("");
  const [at, setAt] = useState(0), [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(1), [lang, setLang] = useState<"python" | "java">("python");
  const steps = RUNS[toy.slug]!(given), room = roomFor(steps), step = steps[at]!, last = steps.length - 1, id = useId();
  const code = lang === "java" ? java : python, text = code.lines.join("\n"), line = code.marks[step.line] ?? 0, codeBox = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!playing) return; const t = setTimeout(() => { if (at >= last - 1) setPlaying(false); setAt(Math.min(last, at + 1)); }, SPEEDS[speed]![1]); return () => clearTimeout(t); }, [playing, at, last, speed]);
  // Only the code box scrolls to the running line, never the page.
  useEffect(() => { const box = codeBox.current?.querySelector("pre"), row = box?.children[line] as HTMLElement | undefined; if (box && row && (row.offsetTop < box.scrollTop || row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight)) box.scrollTo({ top: row.offsetTop - box.clientHeight / 3 }); }, [line, lang]);
  const go = (n: number) => { setPlaying(false); setAt(Math.min(last, Math.max(0, n))); };
  const play = (next: Partial<Record<Ask, string>>) => { const r = readGiven(toy, next); if ("problem" in r) { setProblem(r.problem); return; } setProblem(""); setPlaying(false); setAt(0); setGiven(r.given); };
  const submit = (e: FormEvent) => { e.preventDefault(); play(typed); };
  return (
    <Panel className="overflow-hidden">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3 border-b border-line p-4 sm:px-5" noValidate>
        {toy.asks.map((a) => a.what === "place"
          ? <label key={a.what} className="w-32"><span className="mb-1 block text-sm font-medium">{a.label}</span><select className={input} value={typed.place} onChange={(e) => { const next = { ...typed, place: e.target.value }; setTyped(next); play(next); }}>{Object.keys(PLACES).map((p) => <option key={p}>{p}</option>)}</select></label>
          : <label key={a.what} className={a.what === "target" ? "w-40 max-sm:w-28 max-sm:only-of-type:w-full" : "min-w-0 flex-1 sm:basis-60"}><span className="mb-1 block text-sm font-medium">{a.label}</span><input className={input} value={typed[a.what] ?? ""} onChange={(e) => setTyped({ ...typed, [a.what]: e.target.value })} inputMode={a.what === "target" ? "numeric" : "text"} maxLength={60} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={Boolean(problem)} aria-describedby={problem ? `${id}p` : a.hint ? `${id}h` : undefined} /></label>)}
        <div className="flex gap-2 max-sm:w-full">{!toy.asks.every((a) => a.what === "place") && <Button type="submit" className="max-sm:flex-1">Use these</Button>}{!(toy.asks.length === 1 && toy.asks[0]!.what === "place") && toy.slug !== "tries" && <Button variant="secondary" className="max-sm:flex-1" onClick={() => { const next = shuffled(toy); setTyped(next); play(next); }}><RefreshCw aria-hidden className="size-4" />New ones</Button>}</div>
        {problem ? <p id={`${id}p`} role="alert" className="w-full text-sm font-medium text-danger">{problem}</p> : toy.asks.some((a) => a.hint) && <p id={`${id}h`} className="w-full text-sm text-muted">{toy.asks.find((a) => a.hint)!.hint}</p>}
      </form>
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex flex-col">
          <div className="grid flex-1 content-center px-3 py-6 sm:px-6 lg:min-h-72"><Picture step={step} room={room} /></div>
          <div className="border-t border-line px-4 py-4 sm:px-5">
            <p aria-live={playing ? "off" : "polite"} className="min-h-[4.2em] text-lg leading-snug sm:min-h-[3.6em]">{step.say}</p>
            <dl className="mt-2 flex min-h-8 flex-wrap gap-2 text-sm">{(step.vars ?? []).map(([k, v]) => <div key={k} className="flex items-center gap-1.5 rounded-lg bg-sunken px-2.5 py-1"><dt className="text-muted">{k}</dt><dd className="num font-semibold">{v}</dd></div>)}{step.answer !== undefined && <div className="flex items-center gap-1.5 rounded-lg bg-brand-soft px-2.5 py-1 text-brand-strong"><dt>Answer</dt><dd className="num font-semibold">{step.answer}</dd></div>}</dl>
          </div>
          <div className="border-t border-line px-4 py-3 sm:px-5">
            <input type="range" min={0} max={last} value={at} onChange={(e) => go(Number(e.target.value))} aria-label="Step" aria-valuetext={`Step ${at + 1} of ${steps.length}`} className="block h-6 w-full accent-brand" />
            <div className="mt-2 flex items-center gap-2 max-[22.5rem]:gap-1">
              <Button variant="secondary" aria-label="Step back" className="size-11 shrink-0 px-0" disabled={at === 0} onClick={() => go(at - 1)}><ChevronLeft aria-hidden /></Button>
              <Button className="min-w-24 max-[22.5rem]:min-w-0" onClick={() => { if (playing) { setPlaying(false); return; } if (at === last) setAt(0); setPlaying(true); }}>{playing ? <svg viewBox="0 0 24 24" className="size-4.5" fill="currentColor" aria-hidden><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg> : at === last ? <RefreshCw aria-hidden className="size-4.5" /> : <Play aria-hidden className="size-4.5" />}{playing ? "Pause" : at === last ? "Again" : "Play"}</Button>
              <Button variant="secondary" aria-label="Next step" className="size-11 shrink-0 px-0" disabled={at === last} onClick={() => go(at + 1)}><ChevronRight aria-hidden /></Button>
              <span className="num ml-auto text-sm whitespace-nowrap text-muted">{at + 1} of {steps.length}</span>
              <button type="button" onClick={() => setSpeed((speed + 1) % SPEEDS.length)} aria-label={`Speed: ${SPEEDS[speed]![0]}. Press to change.`} className="min-h-11 rounded-xl px-2.5 max-[22.5rem]:px-1.5 text-sm font-medium text-brand-strong hover:bg-sunken">{SPEEDS[speed]![0]}</button>
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col border-t border-line lg:border-t-0 lg:border-l">
          <div role="group" aria-label="Language" className="flex gap-1 border-b border-line p-2">{LANGS.map(([k, name]) => <button key={k} type="button" aria-pressed={lang === k} onClick={() => setLang(k)} className={cx("min-h-11 rounded-xl px-4 text-sm font-medium transition-colors lg:min-h-9", lang === k ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken")}>{name}</button>)}</div>
          <div ref={codeBox} className="min-h-0 flex-1 lg:relative"><CodeView code={text} lang={lang} on={line} className="relative max-h-80 overflow-y-auto rounded-none! border-0! text-sm! lg:absolute lg:inset-0 lg:max-h-none" /></div>
        </div>
      </div>
    </Panel>
  );
}
