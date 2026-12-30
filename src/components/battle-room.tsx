"use client";
import { AnimatePresence, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { along, clock, KINDS, sizeLine, solvedIn, type BattleView, type Fighter, type Tally } from "@/lib/battle";
import { gradeRows, type CheckRow } from "@/lib/checks";
import { plural } from "@/lib/format";
import { langOf } from "@/lib/labs";
import { isLogicLang, LOGIC_LANGS, starter, type LogicLang } from "@/lib/logic";
import { battleSubmit, challenge, giveUp } from "@/server/actions/battle";
import type { BattleWork } from "@/server/battle";
import type { BattleQuestion } from "@/server/logic";
import { DataTurn, DesignTurn, type Turn } from "./battle-arena";
import { SIDE } from "./battle-bits";
import { runnerFailed, runTests } from "./checks";
import { ActionButton, failed, useAction } from "./client";
import { CodeEditor } from "./code-editor";
import { ArrowRight, Check, Play, Trophy } from "./icons";
import Link from "./link";
import { TestResults } from "./test-results";
import { Avatar, Button, cx, LinkButton, Panel } from "./ui";
import { useCodeLook } from "./code-look";
import { CodeLookButton } from "./code-look-button";

const SPRING = { type: "spring", stiffness: 120, damping: 18 } as const, LANG = "codecitadel:battle:lang";
/** Storage can be switched off in a browser. A battle goes on without it. */
const read = (store: "localStorage" | "sessionStorage", key: string) => { try { return window[store].getItem(key); } catch { return null; } };
const write = (store: "localStorage" | "sessionStorage", key: string, v: string) => { try { window[store].setItem(key, v); } catch { /* It only means a refresh starts from the beginning. */ } };

/** Both come in from their own side, the numbers count down, and then they step apart. */
function Versus({ me, rival, left, about }: { me: Fighter; rival: Fighter; left: number; about: string }) {
  const n = Math.ceil(left / 1000), counting = n <= 3;
  const half = (who: Fighter, mine: boolean) => (
    <m.div initial={{ x: mine ? "-100%" : "100%" }} animate={{ x: 0 }} exit={{ x: mine ? "-100%" : "100%" }} transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }} className={cx("absolute inset-x-0 flex h-1/2 items-center justify-center sm:inset-y-0 sm:h-full sm:w-1/2", mine ? "top-0 bg-[#4338ca] text-white sm:right-auto" : "bottom-0 bg-[#f59e0b] text-[#1c1300] sm:left-auto")}>
      <m.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...SPRING, delay: 0.4 }} className="flex flex-col items-center px-6 text-center"><Avatar name={who.name} photo={who.photo} className="size-24 text-3xl ring-4 ring-current/30 sm:size-36 sm:text-5xl" /><p className="mt-4 max-w-[14ch] text-2xl leading-tight font-semibold text-balance sm:text-3xl">{mine ? "You" : who.name}</p></m.div>
    </m.div>
  );
  return (
    <div role="status" aria-label={`Your battle with ${rival.name} is about to start`} className="fixed inset-0 z-50 overflow-hidden">
      {half(me, true)}{half(rival, false)}
      <m.div aria-hidden exit={{ scale: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0 grid place-items-center"><m.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.75 }} className="grid size-24 place-items-center rounded-full bg-white text-[#0f172a] shadow-[0_20px_60px_-15px_rgb(0_0_0/0.5)] sm:size-32"><m.span key={counting ? n : "vs"} initial={{ scale: 1.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.28 }} className="num text-4xl font-semibold sm:text-5xl">{counting ? Math.max(1, n) : "vs"}</m.span></m.span></m.div>
      <m.p exit={{ opacity: 0 }} className="absolute inset-x-0 bottom-5 text-center font-medium text-[#1c1300] sm:bottom-8 sm:text-white sm:mix-blend-normal"><span className="rounded-full bg-white/90 px-4 py-2 text-[#0f172a]">{about}</span></m.p>
    </div>
  );
}

/** One lane of the road. The face moves on with every test that passes. */
const Lane = ({ who, marks, mine }: { who: Fighter; marks: Tally[]; mine: boolean }) => {
  const at = along(marks);
  return (
    <div className="flex items-center gap-3" role="img" aria-label={`${mine ? "You" : who.name}: ${solvedIn(marks)} of ${marks.length} solved`}>
      <div className="relative h-9 min-w-0 flex-1"><span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-sunken" /><m.span className={cx("absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-full", mine ? SIDE.me : SIDE.rival)} initial={false} animate={{ width: `${at}%` }} transition={SPRING} />
        {marks.map((_, i) => <span key={i} aria-hidden className="absolute top-1/2 size-1.5 -translate-1/2 rounded-full bg-line-strong/60" style={{ left: `${((i + 1) / marks.length) * 100}%` }} />)}
        <span className="absolute inset-y-0 right-9 left-0"><m.span className="absolute top-0 block" initial={false} animate={{ left: `${at}%` }} transition={SPRING}><Avatar name={who.name} photo={who.photo} className={cx("size-9 text-sm ring-2 ring-surface outline-2", mine ? "outline-brand" : "outline-gold-mark")} /></m.span></span>
      </div>
      <m.span key={solvedIn(marks)} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="num w-6 text-right text-lg font-semibold">{solvedIn(marks)}</m.span>
    </div>
  );
};

/** Small citadel blocks falling once, for the one who won. */
function Blocks() {
  const still = useReducedMotion();
  if (still) return null;
  return <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">{Array.from({ length: 26 }, (_, i) => <m.span key={i} className={cx("absolute -top-6 rounded-[3px]", i % 3 ? "size-3" : "h-3 w-5", ["bg-brand", "bg-gold-mark", "bg-brand-pale"][i % 3])} style={{ left: `${(i * 37 + 7) % 100}%` }} initial={{ y: 0, rotate: 0, opacity: 1 }} animate={{ y: 520, rotate: (i % 2 ? 1 : -1) * (120 + i * 9), opacity: [1, 1, 0] }} transition={{ duration: 2.2 + (i % 5) * 0.35, delay: (i % 9) * 0.12, ease: "easeIn" }} />)}</div>;
}
const took = (t: Tally, kind: BattleView["kind"]) => (t.at !== null ? clock(t.at) : !t.tries ? "Not tried" : kind === "design" ? `${t.passed}% match` : `${t.passed} of ${t.total} ${kind === "data" ? "checks" : "tests"}`);
function Result({ b }: { b: BattleView }) {
  const router = useRouter(), { pending, run } = useAction(), size = Math.max(0, KINDS[b.kind].sizes.findIndex((s) => s.minutes === b.minutes)), won = b.result === "won", name = b.rival.name.split(" ")[0]!;
  const side = (who: Fighter, marks: Tally[], mine: boolean) => { const top = mine ? won : b.result === "lost"; return (
    <div className="flex min-w-0 flex-1 flex-col items-center"><m.span initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1, scale: top ? 1.08 : 1 }} transition={{ ...SPRING, delay: mine ? 0.1 : 0.2 }} className="relative"><Avatar name={who.name} photo={who.photo} className={cx("size-20 text-2xl outline-4 outline-offset-2 sm:size-28 sm:text-4xl", mine ? "outline-brand" : "outline-gold-mark")} />{top && <m.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 12, delay: 0.55 }} className="absolute -right-2 -bottom-1 grid size-10 place-items-center rounded-full border-4 border-surface bg-gold-mark text-white"><Trophy filled className="size-5" aria-hidden /></m.span>}</m.span><p className="mt-4 max-w-full truncate font-medium">{mine ? "You" : who.name}</p><p className="num text-3xl font-semibold">{solvedIn(marks)}</p></div>
  ); };
  const why = b.quit ? (b.quit === "me" ? "You left this one early. All of it is still in Practice." : `${name} left early, so this one is yours.`) : b.result === "draw" ? "Exactly level. Settle it with another one?" : won ? (solvedIn(b.mine) === 0 ? "You got closer before the time ran out." : b.items.length === 1 ? "You finished it first." : solvedIn(b.mine) > solvedIn(b.theirs) ? `You solved more ${KINDS[b.kind].one}s.` : "You both solved the same number. You were quicker.") : solvedIn(b.theirs) > solvedIn(b.mine) ? `${name} solved more this time. What is below is open for you to finish.` : `You both solved the same number. ${name} was a little quicker.`;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Panel className="relative overflow-hidden px-5 py-9 text-center sm:px-10 sm:py-12">{won && <Blocks />}
        <h1 className="text-3xl sm:text-4xl">{won ? "You won!" : b.result === "draw" ? "It's a draw" : "Good fight"}</h1><p className="mx-auto mt-2 max-w-[46ch] text-muted">{why}</p>
        <div className="mx-auto mt-8 flex max-w-md items-center gap-4">{side(b.me, b.mine, true)}<span className="text-lg font-semibold text-muted">vs</span>{side(b.rival, b.theirs, false)}</div>
        <div className="mt-9 flex flex-wrap justify-center gap-2"><Button disabled={pending || !b.rival.id} onClick={() => run(() => challenge({ id: b.rival.id, kind: b.kind, size }), () => router.push("/problems/battle"))}>Ask for a rematch</Button><LinkButton variant="secondary" href="/problems/battle">Back to Battle</LinkButton></div>
      </Panel>
      <Panel className="overflow-hidden"><h2 className="px-5 pt-5 pb-3 text-xl">{b.kind === "design" ? "Design by design" : "Question by question"}</h2><ul className="divide-y divide-line border-t border-line">{b.items.map((q, i) => { const mine = b.mine[i]!, theirs = b.theirs[i]!; return (
        <li key={q.id}><Link href={q.href} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-sunken">{mine.at !== null ? <Check filled className="size-7 shrink-0 text-brand" aria-label="Solved" /> : <span className="num grid size-7 shrink-0 place-items-center rounded-full border border-line-strong text-sm text-muted">{i + 1}</span>}<span className="min-w-0 flex-1"><span className="block font-medium">{q.title}</span><span className="num mt-0.5 flex flex-wrap gap-x-4 text-sm text-muted"><span className="flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-full bg-brand" />You: {took(mine, b.kind)}</span><span className="flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-full bg-gold-mark" />{name}: {took(theirs, b.kind)}</span></span></span><ArrowRight aria-hidden className="size-4 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand" /></Link></li>); })}</ul></Panel>
    </div>
  );
}

const Block = ({ label, text }: { label: string; text: string }) => <div><dt className="text-muted">{label}</dt><dd><pre className="overflow-x-auto font-mono whitespace-pre-wrap">{text || "(nothing)"}</pre></dd></div>;

/** A small program in any language, checked with the same tests as Practice. */
function LogicTurn({ q, id, at, shut, late, solved, code, type, landed, picker, lang, setLang }: Turn & { q: BattleQuestion; lang: LogicLang; setLang: (l: LogicLang) => void }) {
  const { dark } = useCodeLook(), [busy, setBusy] = useState<"" | "run" | "submit">(""), [shown, setShown] = useState<{ rows: CheckRow[]; sent: boolean } | null>(null), value = code ?? starter(lang, q.inputs), key = `${at}:${lang}`, has = Boolean(q.inputs[0]);
  // The compiler opens while the countdown runs, so the first run is quick.
  useEffect(() => { void import("@/lib/runner").then((r) => r.warm(lang)); }, [lang]);
  const files = () => [{ name: langOf(lang)!.files[0]!.name, content: value }];
  const go = async (sent: boolean) => {
    if (busy || shut) return;
    setBusy(sent ? "submit" : "run");
    const open = q.tests.filter((t) => !t.hidden), results = await runTests(lang, files(), sent ? q.inputs : open.map((t) => t.input)).catch(() => null);
    if (!results) { setBusy(""); return runnerFailed(); }
    if (!sent) { setBusy(""); return setShown({ rows: gradeRows(open, results), sent }); }
    const r = await battleSubmit({ id, at, lang, code: value, key: q.key, results }).catch(failed);
    setBusy("");
    if (!r.ok) return void toast.error(r.message);
    const { rows, passed, total, battle } = r.data!;
    setShown({ rows, sent }); landed(battle, passed === total);
  };
  return (
    <div inert={shut && !late} className="grid grid-cols-1 min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
      <Panel aria-label="Question" className="overflow-y-auto p-5">
        <div className="mb-5">{picker}</div>
        <div aria-live="polite">{late ? <p className="mb-5 rounded-xl bg-gold-soft p-4 font-medium text-gold">Time is up. Counting the answers.</p> : busy ? <p className="mb-5 rounded-xl bg-sunken p-4">Running your program</p> : shown && <div className="mb-6"><p className="mb-3 font-medium">{shown.rows.every((r) => r.pass) ? (shown.sent ? "Every test passed" : "The examples work. Submit it to count.") : `${shown.rows.filter((r) => r.pass).length} of ${plural(shown.rows.length, "test")} passed`}</p><TestResults fresh rows={shown.rows} /></div>}</div>
        <h2 className="text-xl">{q.title}</h2>{solved && <p className="mt-1 text-sm font-medium text-brand-strong">Solved</p>}<p className="prose-text mt-2">{q.ask}</p>
        <div className="mt-5 space-y-3">{q.tests.filter((t) => !t.hidden).map((t, i) => <div key={i} className="rounded-xl bg-sunken p-3"><h3 className="text-base">{has ? `Example ${i + 1}` : "Your program should print"}</h3><dl className="mt-1.5 space-y-2 text-sm">{t.input && <Block label="Input" text={t.input} />}<Block label={has ? "Output" : ""} text={t.output} /></dl></div>)}</div>
      </Panel>
      <section aria-label="Your code" className={cx("flex min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-line bg-surface text-ink [--code-size:1rem]", dark && "dark")}>
        <div className="flex items-center gap-2 border-b border-line p-2 pl-3"><label className="min-w-0 flex-1"><span className="sr-only">Language</span><select className="min-h-10 rounded-lg bg-transparent pr-2 font-medium hover:bg-sunken" value={lang} disabled={busy !== ""} onChange={(e) => { const l = e.target.value as LogicLang; setLang(l); setShown(null); }}>{LOGIC_LANGS.map((l) => <option key={l} value={l}>{langOf(l)!.name}</option>)}</select></label><CodeLookButton />
          <Button size="sm" variant="secondary" disabled={busy !== "" || shut} onClick={() => void go(false)}><Play filled aria-hidden className="size-4" />{busy === "run" ? "Running" : "Run"}</Button><Button size="sm" disabled={busy !== "" || shut || solved} onClick={() => void go(true)}>{busy === "submit" ? "Checking" : solved ? "Solved" : "Submit"}</Button></div>
        <div className="min-h-0 flex-1"><CodeEditor key={key} lang={lang} file={langOf(lang)!.files[0]!.name} label={`Your ${langOf(lang)!.name} code`} value={value} maxLength={50_000} dark={dark} onRun={() => void go(false)} onChange={type} /></div>
      </section>
    </div>
  );
}

export function BattleRoom({ first, work }: { first: BattleView; work: BattleWork }) {
  const [b, setB] = useState(first), [ends, setEnds] = useState<{ start: number; end: number } | null>(null), [now, setNow] = useState(0);
  const [at, setAt] = useState(() => Math.max(0, first.mine.findIndex((x) => x.at === null))), [lang, setLang] = useState<LogicLang>(() => { const l = typeof window === "undefined" ? null : read("localStorage", LANG); return isLogicLang(l) ? l : "python"; });
  // What was typed, by question and language. It stays in this tab, so a refresh in the middle loses nothing.
  const [code, setCode] = useState<Record<string, string>>(() => { try { return JSON.parse((typeof window !== "undefined" && read("sessionStorage", `battle:${first.id}`)) || "{}") as Record<string, string>; } catch { return {}; } });
  const held = useRef(first.v), told = useRef(solvedIn(first.theirs));
  const { id, state } = b, over = state === "over", key = work.kind === "logic" ? `${at}:${lang}` : String(at), rival = b.rival.name.split(" ")[0]!;

  const take = useCallback((v: BattleView) => {
    if (v.v < held.current) return;
    held.current = v.v; setB(v); setEnds({ start: Date.now() + v.startsIn, end: Date.now() + v.endsIn });
    const n = solvedIn(v.theirs); if (n > told.current && v.state === "on") toast(`${v.rival.name.split(" ")[0]} solved ${KINDS[v.kind].one} ${v.theirs.findLastIndex((x) => x.at !== null) + 1}`, { id: "rival" }); told.current = n;
  }, []);
  useEffect(() => {
    if (state === "over") return;
    let gone = false, timer: ReturnType<typeof setTimeout>, known = false;
    const look = async () => {
      clearTimeout(timer);
      if (!document.hidden) {
        const r = await fetch(`/api/battles/${id}${known ? `?v=${held.current}` : ""}`).catch(() => null);
        if (gone) return;
        if (r?.ok) { known = true; const { battle } = (await r.json()) as { battle: BattleView | null }; if (gone) return; if (battle) take(battle); }
      }
      timer = setTimeout(look, 2000);
    };
    const back = () => { if (!document.hidden) void look(); };
    void look(); document.addEventListener("visibilitychange", back);
    return () => { gone = true; clearTimeout(timer); document.removeEventListener("visibilitychange", back); };
  }, [id, state, take]);
  useEffect(() => { if (over) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, [over]);
  const toStart = ends && now ? ends.start - now : first.startsIn, toEnd = ends && now ? ends.end - now : first.endsIn, early = !over && toStart > 0, late = !over && toEnd <= 0;
  const type = (v: string) => setCode((c) => { const next = { ...c, [key]: v }; write("sessionStorage", `battle:${id}`, JSON.stringify(next)); return next; });
  const landed = (battle: BattleView, solved: boolean) => {
    take(battle);
    if (!solved || battle.state === "over") return;
    toast.success(`${work.kind === "design" ? "Design" : "Question"} ${at + 1} solved`);
    const next = battle.mine.findIndex((x) => x.at === null); if (next >= 0) setAt(next);
  };
  if (over) return <Result b={b} />;
  const picker = (
    <div role="group" aria-label="Questions" className="flex gap-2">{b.items.map((x, i) => { const done = b.mine[i]!.at !== null, his = b.theirs[i]!.at !== null; return <button key={x.id} type="button" aria-pressed={i === at} aria-label={`${KINDS[b.kind].one === "design" ? "Design" : "Question"} ${i + 1}${done ? ", solved" : ""}${his ? `, ${rival} solved it` : ""}`} onClick={() => setAt(i)} className={cx("num relative grid size-11 place-items-center rounded-xl border font-semibold transition-colors", done ? "border-transparent bg-brand text-on-brand" : i === at ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-muted hover:border-line-strong", i === at && "ring-2 ring-brand/30")}>{done ? <Check className="size-5" aria-hidden /> : i + 1}{his && <m.span aria-hidden initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-1.5 -right-1.5 size-4 rounded-full border-2 border-surface bg-gold-mark" />}</button>; })}</div>
  );
  const turn: Turn = { id, at, shut: early || late, late, solved: b.mine[at]!.at !== null, code: code[key], type, landed, picker };
  return (
    <div data-workspace="battle" className="flex flex-col gap-3 lg:h-[calc(100dvh-2rem)] lg:min-h-[36rem]">
      <AnimatePresence>{early && <Versus me={b.me} rival={b.rival} left={toStart} about={sizeLine({ ...b, count: b.items.length })} />}</AnimatePresence>
      <h1 className="sr-only">Your battle with {b.rival.name}</h1>
      <Panel className="flex items-center gap-4 px-4 py-3 sm:gap-7 sm:px-6"><div className="min-w-0 flex-1 space-y-1.5"><Lane who={b.me} marks={b.mine} mine /><Lane who={b.rival} marks={b.theirs} mine={false} /></div>
        <div className="shrink-0 text-center"><p role="timer" className={cx("num text-2xl font-semibold sm:text-3xl", toEnd < 60_000 && "text-danger")}>{clock(Math.min(toEnd, b.minutes * 60_000))}</p><ActionButton size="sm" variant="quiet" action={() => giveUp({ id })} confirm={{ title: "Give up this battle?", body: `${b.rival.name} wins it. What you solved stays solved.`, cta: "Give up" }}>Give up</ActionButton></div></Panel>
      {work.kind === "design" ? <DesignTurn key={at} task={work.list[at]!} {...turn} /> : work.kind === "data" ? <DataTurn key={at} q={work.list[at]!} {...turn} /> : <LogicTurn key={at} q={work.list[at]!} {...turn} lang={lang} setLang={(l) => { setLang(l); write("localStorage", LANG, l); }} />}
    </div>
  );
}
