"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { aboutLine, clock, KINDS, sizeLine, type AskView, type Fighter } from "@/lib/battle";
import { answerChallenge } from "@/server/actions/battle";
import { useAction } from "./client";
import { Avatar, Button, cx } from "./ui";

/** You are always this colour and the other person is always gold, from the first screen to the result. */
export const SIDE = { me: "bg-brand", rival: "bg-gold-mark" } as const;

/** Milliseconds left, counted down on this page from what the server said. Null until the page is running. */
export function useLeft(left: number, key: string) {
  const [now, setNow] = useState<{ key: string; left: number } | null>(null);
  useEffect(() => {
    const end = Date.now() + left, tick = () => setNow({ key, left: Math.max(0, end - Date.now()) }), t = setInterval(tick, 500);
    tick(); return () => clearInterval(t);
    // A new answer from the server restarts it only when it is about another challenge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return now?.key === key ? now.left : left;
}

/** A face with rings going out from it, for someone who is waiting for an answer. */
export const Calling = ({ who, className = "size-14" }: { who: Fighter; className?: string }) => (
  <span className="relative grid shrink-0 place-items-center">
    <span aria-hidden className="absolute inset-0 animate-[halo_1.8s_ease-out_infinite] rounded-full bg-brand-mid motion-reduce:animate-none" /><span aria-hidden className="absolute inset-0 animate-[halo_1.8s_ease-out_0.9s_infinite] rounded-full bg-brand-mid motion-reduce:hidden" />
    <Avatar name={who.name} photo={who.photo} className={cx("relative text-lg", className)} />
  </span>
);

/** A no to a challenge that went to everyone is this person's own, so it is remembered here and not on the server. */
const NO = "codecitadel:battle:no", nos = () => { try { return JSON.parse(sessionStorage.getItem(NO) ?? "[]") as string[]; } catch { return []; } };
export const saidNo = (id: string) => nos().includes(id);
const sayNo = (id: string) => { try { sessionStorage.setItem(NO, JSON.stringify([id, ...nos()].slice(0, 20))); } catch { /* It may ask once more. */ } };

/** Someone wants to battle: who, how long, and yes or no. */
export function AskCard({ ask, onDone, className }: { ask: AskView; onDone?: () => void; className?: string }) {
  const router = useRouter(), { pending, run } = useAction(), left = useLeft(ask.left, ask.id);
  const say = (yes: boolean) => { if (!yes) sayNo(ask.id); run(() => answerChallenge({ id: ask.id, yes }), () => { onDone?.(); if (yes) router.push(`/problems/battle/${ask.id}`); }); };
  if (!left) return null;
  return (
    <div role="group" aria-label={`${ask.who.name} wants a battle`} className={cx("rounded-2xl border border-line bg-surface p-4 text-ink", className)}>
      <div className="flex items-center gap-4"><Calling who={ask.who} /><div className="min-w-0 flex-1"><p className="leading-snug"><strong className="font-semibold">{ask.who.name}</strong> {ask.open ? "wants to battle anyone" : "wants a battle"}</p><p className="mt-0.5 text-sm text-muted"><span className="font-medium text-ink">{KINDS[ask.kind].name}</span>, {sizeLine(ask)}</p>{ask.about && <p className="mt-1 text-sm font-medium break-words text-brand-strong">{aboutLine(ask.about)}</p>}{ask.open && <p className="text-sm text-muted">The first one to accept plays.</p>}</div><span className="num shrink-0 text-sm text-muted">{clock(left)}</span></div>
      <div className="mt-4 grid grid-cols-2 gap-2"><Button variant="secondary" disabled={pending} onClick={() => say(false)}>Not now</Button><Button disabled={pending} onClick={() => say(true)}>{pending ? "Starting" : "Accept"}</Button></div>
    </div>
  );
}
