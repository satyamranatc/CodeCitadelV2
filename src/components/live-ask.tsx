"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { answerLive } from "@/server/actions/live";
import type { LiveRoom } from "@/server/live";
import { failed, useAction } from "./client";
import { X } from "./icons";
import { ping } from "./ping";
import { Badge, Button, cx } from "./ui";

/** In full screen the browser shows nothing outside the box that fills it. */
const onFull = (tell: () => void) => { document.addEventListener("fullscreenchange", tell); return () => document.removeEventListener("fullscreenchange", tell); };
/** What a card over everything belongs in: the page, or the box that fills the screen. */
export const useOver = () => useSyncExternalStore<Element | null>(onFull, () => document.fullscreenElement ?? document.body, () => null);
const DONE_MS = 9000;
/**
 * The teacher's question, over whatever a student is looking at: answered with one tap, then the result when it closes. Only a question
 * that opens while they are here comes up, and once put away it stays away. All of them are under Questions.
 */
export function AskPop({ classId, a, away, refresh, open }: { classId: string; /** The newest question of the class. */ a: LiveRoom["activities"][number] | undefined; /** Over another page of the site. */ away?: boolean; refresh: () => unknown; open: () => void }) {
  const over = useOver();
  const [here, setHere] = useState(""), [gone, setGone] = useState(""), [again, setAgain] = useState(""), [picked, setPicked] = useState(""), { pending, run } = useAction();
  if (a?.open && !a.mine && here !== a.id) { setHere(a.id); setPicked(""); }
  const id = a && here === a.id ? a.id : "", closed = Boolean(id && !a!.open);
  useEffect(() => { if (id && !closed) ping(); }, [id, closed]);
  useEffect(() => { if (!closed) return; const t = setTimeout(() => setGone(id), DONE_MS); return () => clearTimeout(t); }, [closed, id]);
  if (!over || !a || !id || gone === id) return null;
  const mine = a.mine, sent = Boolean(mine) && a.open && again !== id, right = closed && mine?.isCorrect, text = (key?: string | null) => a.options.find((o) => o.id === key)?.text ?? "";
  const answer = (option: string) => { setPicked(option); run(async () => { const r = await answerLive({ id: classId, activityId: a.id, option }).catch(failed); if (r.ok) { setAgain(""); await Promise.resolve(refresh()).catch(() => {}); } setPicked(""); return r; }); };
  return createPortal(
    <section aria-label="Question from your teacher" className={cx("fixed z-50 w-96 max-w-[calc(100vw-1.5rem)] animate-[pop_260ms_cubic-bezier(0.2,0.8,0.2,1)] rounded-3xl border border-line bg-surface p-5 text-ink shadow-2xl max-sm:inset-x-3 max-sm:mx-auto sm:right-5", away ? "top-20" : "bottom-28")}>
      <div className="flex items-center gap-2"><span aria-hidden className="text-2xl">{closed ? (right ? "🎉" : mine ? "🌱" : "⏰") : sent ? "✅" : "🙋"}</span>
        <h2 role="status" className="flex-1 text-base!">{closed ? (right ? "You got it!" : mine ? (a.type === "mcq" ? "Not this time" : "The question is closed") : "Time’s up") : sent ? "Answer sent" : "Quick question"}</h2>
        {!closed && !sent && <Badge tone="brand"><span className="num">{a.marks} {a.marks === 1 ? "mark" : "marks"}</span></Badge>}
        <button type="button" title="Put it away" onClick={() => setGone(id)} className="-mr-2 grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-4.5" aria-hidden /><span className="sr-only">Put it away</span></button></div>
      {closed ? <>{a.type === "mcq" && a.correctAnswer && <p className="mt-2">The answer is <strong className="font-semibold">{a.correctAnswer}, {text(a.correctAnswer)}</strong></p>}{a.explanation && <p className="mt-1 line-clamp-4 text-muted">{a.explanation}</p>}</>
        : sent ? <p className="mt-2 text-muted">{a.type === "mcq" ? <>You chose <strong className="font-medium text-ink">{mine!.option}, {text(mine!.option)}</strong>. The result comes when your teacher closes it.{mine!.changesLeft > 0 && <> <button type="button" onClick={() => setAgain(id)} className="cursor-pointer font-medium text-brand hover:underline">Change it</button></>}</> : "Your teacher has your code."}</p>
          : <><p className="mt-2 line-clamp-6 text-lg font-medium break-words whitespace-pre-wrap">{a.question}</p>
            {a.type === "mcq" ? <div role="group" aria-label="Options" className="mt-4 max-h-[45dvh] space-y-2 overflow-y-auto">{a.options.map((o) => { const on = (picked || mine?.option) === o.id; return <button key={o.id} type="button" aria-pressed={on} disabled={pending} onClick={() => (mine?.option === o.id ? setAgain("") : answer(o.id))} className={cx("flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2 text-left transition-[background-color,border-color,scale] active:scale-98 disabled:cursor-default", on ? "border-brand bg-brand-soft" : "border-line enabled:hover:border-brand enabled:hover:bg-brand-soft")}><span className={cx("grid size-8 shrink-0 place-items-center rounded-full font-semibold", on ? "bg-brand text-on-brand" : "bg-sunken text-muted")}>{o.id}</span><span className="min-w-0 break-words">{o.text}</span></button>; })}</div>
              : <Button className="mt-4 w-full" onClick={() => { setGone(id); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); open(); }}>Write the code</Button>}</>}
    </section>, over);
}
