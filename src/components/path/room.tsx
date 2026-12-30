"use client";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Scene as SceneT } from "@/lib/path/types";
import { finishTest, type TestResult } from "@/server/actions/path";
import type { PathRoomView } from "@/server/path";
import { ArrowLeft, ArrowRight, Bulb, Check, MessageCircle, X } from "../icons";
import Link from "../link";
import { RoadArt } from "../roadmap-art";
import { Button, cx, LinkButton } from "../ui";
import { Guide, useGuide } from "./guide";
import { Stage } from "./stage";
import { Rich, WORLD } from "./world";

const BIG = "text-2xl leading-tight font-semibold sm:text-4xl";
/** The heading of a screen. It takes the focus when it arrives, so a screen reader reads on from there. */
function Title({ children, className }: { children: React.ReactNode; className: string }) { const ref = useRef<HTMLHeadingElement>(null); useEffect(() => ref.current?.focus({ preventScroll: true }), []); return <h1 ref={ref} tabIndex={-1} className={cx(className, "outline-none")}>{children}</h1>; }
/** One chapter, or the test of a level. It has the whole window: one idea on each screen, then a small test. */
export function PathRoom({ v, from }: { v: PathRoomView; from: number }) {
  const router = useRouter(), { path: p, steps, test } = v, home = `/course/${p.id}`, w = WORLD[p.id], n = steps.length, last = n + test.length;
  // Every screen has a number: the scenes, then the start of the test, then its questions.
  const [at, setAt] = useState(Math.min(from, n)), [way, setWay] = useState(1), [picked, setPicked] = useState<Record<number, number>>({}), [tasks, setTasks] = useState<number[]>([]), [answers, setAnswers] = useState<number[]>([]), [result, setResult] = useState<TestResult | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), main = useRef<HTMLElement>(null), g = useGuide({ path: p.id, key: v.key });
  const step = steps[at], testing = at > n, q = at - n - 1, pick = picked[at], right = step?.kind === "check" ? (step as typeof step & { right: number }).right : -1, ready = result ? false : step ? step.kind === "scene" || pick !== undefined : testing ? (answers[q] ?? -1) >= 0 : true, skip = step?.kind === "scene" && step.stage?.v === "git" && !tasks.includes(at);
  const go = (to: number) => { if (to < 0 || to > last || busy) return; setWay(to > at ? 1 : -1); setAt(to); if (to <= n) history.replaceState(null, "", to ? `?step=${to}` : location.pathname); };
  const finish = async () => { setBusy(true); setError(""); const r = await finishTest({ path: p.id, key: v.key, round: v.round, answers: test.map((_, i) => answers[i] ?? -1) }).catch(() => ({ ok: false as const, message: "Your answers are still here. Check your connection and press the button again." })); setBusy(false); if (r.ok && r.data) { setResult(r.data); g.setOpen(false); } else if (!r.ok) setError(r.message); };
  const next = () => { if (!ready || busy) return; if (at === last) void finish(); else go(at + 1); };
  const choose = (i: number) => { if (step?.kind === "check") { if (pick === undefined && i < step.a.length) setPicked({ ...picked, [at]: i }); } else if (testing && !result && i < test[q]!.a.length) setAnswers((a) => { const b = [...a]; b[q] = i; return b; }); };
  const key = useEffectEvent((e: KeyboardEvent) => { if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest("input, textarea, select, [tabindex='0']")) return; if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft" && !result) go(at - 1); else if (/^[1-4]$/.test(e.key)) choose(Number(e.key) - 1); });
  useEffect(() => { const f = (e: KeyboardEvent) => key(e); addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  useEffect(() => { main.current?.scrollTo({ top: 0 }); }, [at, result]);

  return (
    <div className={cx("flex h-dvh flex-col overflow-hidden text-lg", w.ground)}>
      <header className="flex items-center gap-2 px-2 pt-2 sm:gap-4 sm:px-5 sm:pt-3"><Link href={home} aria-label={`Leave and go back to ${p.name}`} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-surface"><X className="size-6" /></Link>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{v.title}<span className="ml-2 font-normal text-muted max-sm:hidden">Level {v.level.n}, {v.level.name}</span></p>
          <div role="progressbar" aria-label="Your place in this chapter" aria-valuemin={0} aria-valuemax={last + 1} aria-valuenow={result ? last + 1 : at + 1} className="mt-1.5 flex gap-1">{Array.from({ length: last + 1 }, (_, i) => <span key={i} className={cx("h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10", i === n && n > 0 && "ml-1.5")}><span className={cx("block h-full origin-left rounded-full transition-transform duration-500", i > n || !n ? "bg-gold-mark" : "bg-brand", i <= at || result ? "scale-x-100" : "scale-x-0")} /></span>)}</div></div>
        {n > 0 && !testing && <Button variant="secondary" className="shrink-0 max-sm:px-3!" aria-expanded={g.open} onClick={() => g.setOpen(!g.open)}><MessageCircle aria-hidden className="size-5" />Ask Aethria</Button>}</header>
      <main ref={main} className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-5 sm:px-8 sm:py-8">
        <AnimatePresence mode="wait" initial={false} custom={way}><m.div key={result ? "end" : at} initial={{ opacity: 0, x: way * 60, scale: 0.985 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: way * -40 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }} className="grid min-h-full">
          {result ? <End r={result} v={v} home={home} again={() => { setResult(null); setAnswers([]); setAt(n); history.replaceState(null, "", `?step=${n}`); router.refresh(); }} /> : step?.kind === "scene" ? <Scene s={step} art={p.art} hook={at === 0 ? v.hook : undefined} onDone={() => setTasks((t) => [...t, at])} /> : step ? (
            <Ask q={step.q} a={step.a} pick={pick} right={pick === undefined ? undefined : right} onPick={choose} label="Quick check">{pick !== undefined && <div role="status" className={cx("mt-5 animate-[pop_300ms_ease-out] rounded-2xl p-5", pick === right ? "bg-[#dcf5ea] dark:bg-[#0a2c20]" : "bg-gold-soft")}><p className="font-semibold">{pick === right ? "Right." : "Not quite."}</p><p className="mt-1">{step.why}</p>{pick !== right && <button type="button" onClick={() => void g.ask(at, "ask", `I chose “${step.a[pick]}”. Why is that wrong?`)} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-surface px-4 text-base font-medium hover:bg-brand-soft"><Bulb className="size-5" />Explain my mistake</button>}</div>}</Ask>
          ) : testing ? <Ask q={test[q]!.q} a={test[q]!.a} pick={answers[q]} onPick={choose} label={`Question ${q + 1} of ${test.length}`} /> : (
            <div className="m-auto max-w-2xl py-6 text-center"><RoadArt name="target" className="mx-auto size-40 sm:size-52" /><Title className={cx(BIG, "mt-4")}>{n ? "A small test" : v.title}</Title><p className="mt-3 text-muted">{n ? `${test.length} questions about what you’ve just done. ` : `${v.hook} `}{Math.ceil(test.length * (n ? 0.6 : 0.66))} of {test.length} are enough to pass. {v.aDay ? `You have ${v.aDay} tries a day.` : "You can take it as often as you like."}</p>{v.best !== null && <p className="num mt-3 font-medium">Your best so far: {Math.round(v.best * test.length)} of {test.length}</p>}</div>)}
        </m.div></AnimatePresence>
      </main>
      {!result && <footer className="flex items-center gap-3 border-t border-ink/5 bg-surface/70 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8">
        <Button variant="secondary" disabled={at === 0 || busy} onClick={() => go(at - 1)} aria-label="Back"><ArrowLeft aria-hidden className="size-5" /><span className="max-sm:hidden">Back</span></Button>
        <p role="alert" className="min-w-0 flex-1 text-center text-sm">{error ? <span className="text-danger">{error}</span> : <span className="text-muted max-md:hidden">{step?.kind === "check" || testing ? "Keys 1 to 4 choose an answer" : "The arrow keys work too"}</span>}</p>
        <Button disabled={!ready || busy} onClick={next} className="min-w-36">{busy ? "Checking…" : at === last ? "Finish" : at === n ? "Start the test" : at === n - 1 ? "To the test" : skip ? "Skip for now" : "Continue"}<ArrowRight aria-hidden className="size-5" /></Button></footer>}
      {n > 0 && step && <Guide g={g} step={at} scene={step.kind === "scene" ? step.title : "Quick check"} />}
    </div>
  );
}

function Scene({ s, art, hook, onDone }: { s: SceneT; art: PathRoomView["path"]["art"]; hook?: string; onDone: () => void }) {
  const words = <div className={cx("min-w-0", !s.stage && "max-w-3xl")}>{hook && <p className="mb-3 text-muted">{hook}</p>}<Title className={BIG}>{s.title}</Title><div className="mt-4 space-y-4 sm:mt-5">{s.say.map((t) => <p key={t} className="max-w-[54ch] leading-relaxed sm:text-xl sm:leading-relaxed"><Rich className="bg-surface!">{t}</Rich></p>)}</div>{s.keep && <p className="mt-6 max-w-[54ch] rounded-2xl bg-surface p-4 font-medium sm:p-5"><span className="block text-sm font-normal text-muted">Remember</span>{s.keep}</p>}</div>;
  if (!s.stage) return <div className="m-auto grid grid-cols-1 w-full max-w-5xl items-center gap-8 sm:grid-cols-[1fr_auto]">{words}<RoadArt name={art} className="mx-auto size-40 sm:size-64 max-sm:order-first" /></div>;
  return <div className="m-auto grid grid-cols-1 w-full max-w-[84rem] items-center gap-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">{words}<section aria-label="Try it" className="min-w-0 rounded-3xl bg-surface p-4 text-base shadow-[0_24px_60px_-32px_rgb(15_23_42/0.35)] sm:p-7"><Stage stage={s.stage} onDone={onDone} /></section></div>;
}
function Ask({ q, a, pick, right, onPick, label, children }: { q: string; a: string[]; pick?: number; right?: number; onPick: (i: number) => void; label: string; children?: React.ReactNode }) {
  return <div className="m-auto w-full max-w-3xl py-2"><p className="font-medium text-muted">{label}</p><Title className="mt-2 text-2xl leading-snug sm:text-3xl">{q}</Title>
    <ul className="mt-6 grid gap-3 sm:mt-8">{a.map((t, i) => { const ok = right === i, bad = right !== undefined && pick === i && !ok; return <li key={t}><button type="button" aria-pressed={pick === i} disabled={right !== undefined} onClick={() => onPick(i)} className={cx("flex min-h-16 w-full items-center gap-4 rounded-2xl border-2 bg-surface px-4 py-3.5 text-left transition-[border-color,background-color,transform] duration-200 sm:px-5", right === undefined && "active:scale-[0.99]", ok ? "border-[#1f9d6b] bg-[#f0fbf6]! dark:bg-[#0a2c20]!" : bad ? "border-danger" : pick === i ? "border-brand bg-brand-soft!" : "border-transparent hover:border-brand-mid", right !== undefined && !ok && !bad && "opacity-60")}><span aria-hidden className={cx("num grid size-9 shrink-0 place-items-center rounded-full text-base font-semibold", ok ? "bg-[#1f9d6b] text-white" : bad ? "bg-danger text-white" : pick === i ? "bg-brand text-on-brand" : "bg-sunken text-muted")}>{ok ? <Check className="size-5" /> : bad ? <X className="size-5" /> : i + 1}</span><span className="min-w-0 break-words">{t}{ok && <span className="sr-only"> (right)</span>}</span></button></li>; })}</ul>{children}</div>;
}
function End({ r, v, home, again }: { r: TestResult; v: PathRoomView; home: string; again: () => void }) {
  const ok = r.right / r.rows.length >= (v.steps.length ? 0.6 : 0.66), n = r.next, all = !n && ok;
  return <div className="m-auto w-full max-w-3xl py-4"><div className="text-center"><m.div initial={{ scale: 0.6, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }}><RoadArt name={all ? "cup" : ok ? "trophy" : "plant"} className="mx-auto size-40 sm:size-52" /></m.div>
    <Title className={cx(BIG, "mt-3")}>{all ? `You finished ${v.path.name}` : ok ? (v.steps.length ? "Chapter done" : `Level ${v.level.n} is yours`) : "Almost there"}</Title><p className="num mt-2 text-muted">{r.right} of {r.rows.length} right{ok ? "." : v.steps.length ? ". Read the reasons below, then try again. Nobody counts your tries." : ". Go through the chapters below again, then come back. The answers show once you pass."}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">{ok ? (n ? <LinkButton href={`${home}/${n.key}`}>{n.test ? "Take the level test" : `Next: ${n.title}`}<ArrowRight aria-hidden className="size-5" /></LinkButton> : <LinkButton href="/learn">Choose another course</LinkButton>) : <Button onClick={again}>Try again</Button>}<LinkButton variant="secondary" href={home}>See the map</LinkButton></div></div>
    <ol className="mt-9 space-y-3 text-base">{r.rows.map((x, i) => <li key={i} className="flex gap-4 rounded-2xl bg-surface p-4 sm:p-5"><span className={cx("grid size-8 shrink-0 place-items-center rounded-full text-white", x.ok ? "bg-[#1f9d6b]" : "bg-danger")}>{x.ok ? <Check aria-label="Right" className="size-5" /> : <X aria-label="Wrong" className="size-5" />}</span><div className="min-w-0"><p className="font-semibold">{x.q}</p>{!x.ok && x.yours && <p className="mt-1 text-muted">You chose: {x.yours}</p>}{x.read ? <p className="mt-1">Read again: <Link href={`${home}/${x.read.key}`} className="font-medium text-brand-strong underline">{x.read.title}</Link></p> : <><p className="mt-1"><span className="font-medium">{x.right}</span></p><p className="mt-1 text-muted">{x.why}</p></>}</div></li>)}</ol></div>;
}
