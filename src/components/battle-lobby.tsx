"use client";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { aboutLine, clock, KIND_IDS, KINDS, sizeLine, type AskView, type BattleKind, type BattleMenu, type Lobby } from "@/lib/battle";
import { challenge, challengeAll, showInBattles, takeBack } from "@/server/actions/battle";
import { AskCard, Calling, saidNo, useLeft } from "./battle-bits";
import { useAction } from "./client";
import { Brush, Database, Code2, UsersRound } from "./icons";
import { Avatar, Button, Check, cx, Field, Panel } from "./ui";

const ICON = { logic: Code2, design: Brush, data: Database } as const, KEPT = "codecitadel:battle:kind";

const fetcher = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as Lobby; };
function Waiting({ sent, stop, pending }: { sent: AskView; stop: () => void; pending: boolean }) {
  const left = useLeft(sent.left, sent.id);
  return <div className="flex flex-wrap items-center gap-x-6 gap-y-4">{sent.open ? <span className="grid size-16 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"><UsersRound aria-hidden className="size-7" /></span> : <Calling who={sent.who} className="size-16" />}<div className="min-w-0 flex-1 basis-48" role="status"><h2 className="text-xl">{sent.open ? "Waiting for the first yes" : `Waiting for ${sent.who.name}`}</h2><p className="text-muted">{KINDS[sent.kind].name}, {sizeLine(sent)}. {sent.about && <span className="font-medium text-ink">{aboutLine(sent.about)}. </span>}{sent.open ? "Everyone who is online sees it. The battle opens by itself." : "The battle opens by itself when they say yes."} <span className="num" aria-hidden>{clock(left)}</span></p></div><Button variant="secondary" disabled={pending} onClick={stop}>Take it back</Button></div>;
}

/** Who is here, who is asking, and one press to challenge. */
export function BattleLobby({ first, menu }: { first: Lobby; menu: BattleMenu }) {
  const router = useRouter(), { data = first, mutate } = useSWR<Lobby>("/api/battles", fetcher, { fallbackData: first, refreshInterval: 4000, revalidateOnMount: false }), { pending, run } = useAction();
  const [gone, setGone] = useState<string[]>([]);
  const [size, setSize] = useState(0), [kind, setKind] = useState<BattleKind>("logic"), { live, sent, online, visible } = data, asked = data.asked.filter((a) => !gone.includes(a.id)), waited = useRef<AskView | null>(sent);
  // "" is a surprise. A topic alone gives questions from it, and a question makes the battle about that one.
  const [topic, setTopic] = useState(""), [item, setItem] = useState(""), from = menu[kind].find((t) => t.id === topic), ask = { kind, size, topic, item };
  const count = (n: number) => (item ? 1 : from ? Math.min(n, from.items.length) : n);
  const choose = (k: BattleKind) => { setKind(k); setTopic(""); setItem(""); try { localStorage.setItem(KEPT, k); } catch { /* It only means choosing again. */ } };
  // What this person chose last time, and the open challenges they have already said no to.
  useEffect(() => { const t = setTimeout(() => { try { const k = localStorage.getItem(KEPT); if (k && k in KINDS) setKind(k as BattleKind); } catch { /* Questions, then. */ } setGone(first.asked.filter((a) => saidNo(a.id)).map((a) => a.id)); }); return () => clearTimeout(t); }, [first]);
  useEffect(() => { if (live) router.push(`/problems/battle/${live}`); }, [live, router]);
  // A challenge that was there and is gone, with no battle, was turned down or ran out.
  useEffect(() => { const was = waited.current; waited.current = sent; if (was && !sent && !live) toast(was.open ? "Nobody took it this time. Try once more in a while." : `${was.who.name} can't play right now. Try someone else.`); }, [sent, live]);
  const stop = () => { waited.current = null; run(() => takeBack({ id: sent!.id }), () => void mutate()); };
  return (
    <div className="space-y-6">
      <AnimatePresence initial={false}>{asked.map((a) => <m.div key={a.id} initial={{ opacity: 0, y: -12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ type: "spring", stiffness: 320, damping: 26 }}><AskCard ask={a} onDone={() => { setGone((l) => [...l, a.id]); void mutate(); }} className="border-brand/50 sm:p-5" /></m.div>)}</AnimatePresence>
      <Panel className="p-5 sm:p-7">
        {sent ? <Waiting sent={sent} stop={stop} pending={pending} /> : <>
          <h2 className="text-xl">Choose your battle</h2>
          <div role="radiogroup" aria-label="Kind of battle" className="mt-3 mb-7 grid grid-cols-1 gap-2 sm:grid-cols-3">{KIND_IDS.map((k) => { const Icon = ICON[k], on = kind === k; return <button key={k} type="button" role="radio" aria-checked={on} onClick={() => choose(k)} className={cx("flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors sm:flex-col sm:items-start", on ? "border-brand bg-brand-soft" : "border-line hover:border-line-strong")}><span className={cx("grid size-10 shrink-0 place-items-center rounded-xl transition-colors", on ? "bg-brand text-on-brand" : "bg-sunken text-muted")}><Icon aria-hidden className="size-5" /></span><span className="min-w-0"><span className={cx("block font-semibold", on && "text-brand-strong")}>{KINDS[k].name}</span><span className="block text-sm text-muted">{KINDS[k].about}</span></span></button>; })}</div>
          <h2 className="text-xl">Choose what to solve</h2>
          <div className="mt-3 mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Topic"><select className="field" value={topic} onChange={(e) => { setTopic(e.target.value); setItem(""); }}><option value="">Surprise us both</option>{menu[kind].map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
            {from && <Field label={kind === "design" ? "Design" : "Question"}><select className="field" value={item} onChange={(e) => setItem(e.target.value)}><option value="">Any from this topic</option>{from.items.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>}
            <p className="text-sm text-muted sm:col-span-2">{from ? "The other person sees this name before they accept." : "Pick a topic, or even one exact question. The other person sees it before they accept."}</p>
          </div>
          <h2 className="text-xl">Choose a length</h2>
          <div role="radiogroup" aria-label="Length" className="mt-3 grid max-w-md grid-cols-2 gap-2">{KINDS[kind].sizes.map((s, i) => <button key={s.name} type="button" role="radio" aria-checked={size === i} onClick={() => setSize(i)} className={cx("rounded-2xl border px-4 py-3 text-left transition-colors", size === i ? "border-brand bg-brand-soft" : "border-line hover:border-line-strong")}><span className={cx("block font-semibold", size === i && "text-brand-strong")}>{s.name}</span><span className="num block text-sm text-muted">{sizeLine({ kind, count: count(s.count), minutes: s.minutes })}</span></button>)}</div>
          <Button className="mt-5 max-sm:w-full" disabled={pending} onClick={() => run(() => challengeAll(ask), () => void mutate())}><UsersRound aria-hidden />Challenge everyone</Button><p className="mt-2 text-sm text-muted">It pops up for everyone who is online, on any page. The first one to accept plays you.</p>
        </>}
        <h2 className="mt-7 mb-1 flex items-baseline gap-2 text-xl">Here now<span className="num text-base font-normal text-muted">{online.length || ""}</span></h2>
        {online.length ? <ul className="divide-y divide-line">{online.map((p) => (
          <li key={p.id} className="flex items-center gap-3.5 py-3">
            <span className="relative shrink-0"><Avatar name={p.name} photo={p.photo} className="size-11 text-base" /><span aria-hidden className={cx("absolute right-0 bottom-0 size-3 rounded-full border-2 border-surface", p.busy ? "bg-gold-mark" : "bg-[#10b981]")} /></span>
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.name}</span><span className="block text-sm text-muted">{p.busy ? "In a battle" : "Ready"}</span></span>
            <Button size="sm" variant="secondary" disabled={p.busy || pending || Boolean(sent)} onClick={() => run(() => challenge({ id: p.id, ...ask }), () => void mutate())}>Challenge<span className="sr-only"> {p.name}</span></Button>
          </li>))}</ul> : <p className="py-3 text-muted">Nobody else is here right now. Ask a classmate to open the app, and they show up within a minute.</p>}
      </Panel>
      <Check label="Let others see me here and challenge me" checked={visible} disabled={pending} onChange={(e) => { const on = e.target.checked; run(() => showInBattles({ on }), () => void mutate()); }} />
    </div>
  );
}
