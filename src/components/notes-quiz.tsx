"use client";
import { useId, useRef, useState } from "react";
import type { Question } from "@/lib/notes-types";
import { Buddy } from "./buddy";
import { HAND } from "./hand";
import { Check, X } from "./icons";
import { Button, cx } from "./ui";

const plain = (s: string) => s.toLowerCase().replace(/[\s₹,]/g, "").replace(/[.]$/, "");
/** Is it what we wanted? 480, "480.0" and "₹480" are the same answer. */
export const isRight = (q: Question, answer: string) => (q.type ?? []).some((t) => { const a = plain(answer), b = plain(t); return a === b || (a !== "" && !Number.isNaN(Number(a)) && Math.abs(Number(a) - Number(b)) < 0.005); });
const Words = ({ children }: { children: string }) => <>{children.split(/(`[^`]+`|\*\*.+?\*\*)/g).map((p, i) => (p.startsWith("`") ? <code key={i} className="rounded-md bg-sunken px-1.5 py-0.5 font-mono text-[0.88em] [overflow-wrap:anywhere] [box-decoration-break:clone]">{p.slice(1, -1)}</code> : p.startsWith("**") ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong> : p))}</>;

/** Questions about the chapter, one at a time. A wrong answer may be tried again, and only the first try counts for the score. Nothing is sent anywhere. */
export function NotesQuiz({ items }: { items: Question[] }) {
  const id = useId(), [at, setAt] = useState(0), [tried, setTried] = useState<string[]>([]), [text, setText] = useState(""), [first, setFirst] = useState<boolean[]>([]), box = useRef<HTMLDivElement>(null), q = items[at];
  const ok = (a: string) => (q?.options ? q.options.indexOf(a) === q.right : q ? isRight(q, a) : false), solved = tried.some(ok), last = tried.at(-1);
  const answer = (a: string) => { if (!a.trim() || solved || !q) return; if (!tried.length) setFirst((f) => [...f, ok(a)]); setTried((t) => [...t, a]); };
  const next = () => { setAt(at + 1); setTried([]); setText(""); requestAnimationFrame(() => box.current?.focus({ preventScroll: true })); };
  const good = first.filter(Boolean).length;
  return (
    <section aria-label="Quick questions" className="max-w-[48rem] rounded-3xl border-2 border-line bg-surface p-5 sm:p-7">
      <div className="flex items-center justify-between gap-4"><p className={cx(HAND, "text-xl font-bold text-brand-strong sm:text-2xl")}>Quick questions</p><p className="num text-base text-muted">{q ? `${at + 1} of ${items.length}` : "Done"}</p></div>
      <div aria-hidden className="mt-3 flex gap-1.5">{items.map((_, i) => <span key={i} className={cx("h-1.5 flex-1 rounded-full transition-colors", first[i] === true ? "bg-brand" : first[i] === false ? "bg-gold-mark" : "bg-line")} />)}</div>
      <div ref={box} tabIndex={-1} className="outline-none">
        {q ? <>
          <p id={id} className="mt-5 text-lg font-semibold text-pretty sm:text-xl"><Words>{q.q}</Words></p>
          {q.options ? <div role="group" aria-labelledby={id} className="mt-4 grid grid-cols-1 gap-2">{q.options.map((o, i) => { const picked = tried.includes(o), right = picked && i === q.right; return <button key={o} type="button" disabled={solved || picked} aria-pressed={picked} onClick={() => answer(o)} className={cx("flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-base transition-colors", !picked ? "cursor-pointer border-line enabled:hover:border-brand enabled:hover:bg-brand-soft/50 disabled:cursor-default disabled:opacity-60" : right ? "border-brand bg-brand-soft font-medium text-brand-strong" : "border-danger/50 bg-danger-soft text-danger")}><span><Words>{o}</Words></span>{picked && (right ? <Check filled aria-hidden className="size-5 shrink-0" /> : <X aria-hidden className="size-5 shrink-0" />)}</button>; })}</div>
            : <form className="mt-4 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); answer(text); }}><input aria-labelledby={id} value={text} onChange={(e) => setText(e.target.value)} disabled={solved} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Type your answer" className="field min-w-0 flex-1" /><Button type="submit" variant="secondary" disabled={solved || !text.trim()}>Check</Button></form>}
          <div aria-live="polite" className="mt-4 min-h-14 text-base">{solved ? <p><strong className="font-semibold text-brand-strong">Right. </strong><Words>{q.why}</Words></p> : last !== undefined ? <p className="text-muted">Not that one. Have another look, and try again.{!q.options && tried.length > 1 && <> <button type="button" onClick={() => setTried((t) => [...t, q.type![0]!])} className="cursor-pointer font-medium text-brand-strong underline underline-offset-4">Show me the answer</button></>}</p> : null}</div>
          {solved && <Button onClick={next}>{at + 1 < items.length ? "Next question" : "See how it went"}</Button>}
        </> : <div className="mt-5 flex items-center gap-5"><Buddy mood={good === items.length ? "great" : "kind"} className="size-20 shrink-0" /><div><p className="text-xl font-semibold">{good} of {items.length} right at the first try</p><p className="mt-1 text-base text-muted">{good === items.length ? "All of them. You can go on with an easy mind." : good * 2 >= items.length ? "Good. Look once more at the yellow ones, then go on." : "That’s what questions are for. Read the chapter once more, slowly, and come back."}</p><Button variant="secondary" size="sm" className="mt-3" onClick={() => { setAt(0); setFirst([]); setTried([]); setText(""); }}>Once more</Button></div></div>}
      </div>
    </section>
  );
}
