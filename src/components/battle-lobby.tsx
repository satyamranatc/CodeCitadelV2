"use client";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { clock, SIZES, type AskView, type Lobby } from "@/lib/battle";
import { challenge, showInBattles, takeBack } from "@/server/actions/battle";
import { AskCard, Calling, useLeft } from "./battle-bits";
import { useAction } from "./client";
import { Avatar, Button, Check, cx, Panel } from "./ui";

const fetcher = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as Lobby; };
function Waiting({ sent, stop, pending }: { sent: AskView; stop: () => void; pending: boolean }) {
  const left = useLeft(sent.left, sent.id);
  return <div className="flex flex-wrap items-center gap-x-6 gap-y-4"><Calling who={sent.who} className="size-16" /><div className="min-w-0 flex-1 basis-48" role="status"><h2 className="text-xl">Waiting for {sent.who.name}</h2><p className="text-muted">The battle opens by itself when they say yes. <span className="num" aria-hidden>{clock(left)}</span></p></div><Button variant="secondary" disabled={pending} onClick={stop}>Take it back</Button></div>;
}

/** Who is here, who is asking, and one press to challenge. */
export function BattleLobby({ first }: { first: Lobby }) {
  const router = useRouter(), { data = first, mutate } = useSWR<Lobby>("/api/battles", fetcher, { fallbackData: first, refreshInterval: 4000, revalidateOnMount: false }), { pending, run } = useAction();
  const [size, setSize] = useState(0), { live, sent, asked, online, visible } = data, waited = useRef<AskView | null>(sent);
  useEffect(() => { if (live) router.push(`/problems/battle/${live}`); }, [live, router]);
  // A challenge that was there and is gone, with no battle, was turned down or ran out.
  useEffect(() => { const was = waited.current; waited.current = sent; if (was && !sent && !live) toast(`${was.who.name} can't play right now. Try someone else.`); }, [sent, live]);
  const stop = () => { waited.current = null; run(() => takeBack({ id: sent!.id }), () => void mutate()); };
  return (
    <div className="space-y-6">
      <AnimatePresence initial={false}>{asked.map((a) => <m.div key={a.id} initial={{ opacity: 0, y: -12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ type: "spring", stiffness: 320, damping: 26 }}><AskCard ask={a} onDone={() => void mutate()} className="border-brand/50 sm:p-5" /></m.div>)}</AnimatePresence>
      <Panel className="p-5 sm:p-7">
        {sent ? <Waiting sent={sent} stop={stop} pending={pending} /> : <>
          <h2 className="text-xl">Choose a length</h2>
          <div role="radiogroup" aria-label="Length" className="mt-3 grid max-w-md grid-cols-2 gap-2">{SIZES.map((s, i) => <button key={s.name} type="button" role="radio" aria-checked={size === i} onClick={() => setSize(i)} className={cx("rounded-2xl border px-4 py-3 text-left transition-colors", size === i ? "border-brand bg-brand-soft" : "border-line hover:border-line-strong")}><span className={cx("block font-semibold", size === i && "text-brand-strong")}>{s.name}</span><span className="num block text-sm text-muted">{s.count} questions, {s.minutes} min</span></button>)}</div>
        </>}
        <h2 className="mt-7 mb-1 flex items-baseline gap-2 text-xl">Here now<span className="num text-base font-normal text-muted">{online.length || ""}</span></h2>
        {online.length ? <ul className="divide-y divide-line">{online.map((p) => (
          <li key={p.id} className="flex items-center gap-3.5 py-3">
            <span className="relative shrink-0"><Avatar name={p.name} photo={p.photo} className="size-11 text-base" /><span aria-hidden className={cx("absolute right-0 bottom-0 size-3 rounded-full border-2 border-surface", p.busy ? "bg-gold-mark" : "bg-[#10b981]")} /></span>
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.name}</span><span className="block text-sm text-muted">{p.busy ? "In a battle" : "Ready"}</span></span>
            <Button size="sm" variant="secondary" disabled={p.busy || pending || Boolean(sent)} onClick={() => run(() => challenge({ id: p.id, size }), () => void mutate())}>Challenge<span className="sr-only"> {p.name}</span></Button>
          </li>))}</ul> : <p className="py-3 text-muted">Nobody else is here right now. Ask a classmate to open the app, and they show up within a minute.</p>}
      </Panel>
      <Check label="Let others see me here and challenge me" checked={visible} disabled={pending} onChange={(e) => { const on = e.target.checked; run(() => showInBattles({ on }), () => void mutate()); }} />
    </div>
  );
}
