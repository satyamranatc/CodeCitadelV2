"use client";
import { useEffect, useRef, useState } from "react";
import { aethriaCheerLine, praiseFirstName, praiseTimeLeft, type ActivePraiseItem } from "@/lib/praise";
import { AethriaBody, type Mood } from "./aethria-mascot";
import { ChevronLeft, ChevronRight } from "./icons";
import Link from "./link";
import { CheerPraise, LikePraise, PraiseSheet, usePraises } from "./praise-parts";
import { Avatar, cx, Panel } from "./ui";
import { Words } from "./words";

const step = "grid size-11 place-items-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-ink";

/**
 * The shoutouts of the last 24 hours on Home, one at a time. Every one takes the same room, however long the teacher's words are, so the page
 * never moves when the next one comes. They show themselves once around and then rest, and stop as soon as somebody touches the card.
 */
export function PraiseSpotlight({ items: server, me, aethria, className }: { items: ActivePraiseItem[]; me: string; /** Aethria cheers on the card. Off where she already stands beside it. */ aethria?: boolean; className?: string }) {
  const { items, like, cheer, pending } = usePraises(server), [at, setAt] = useState(0), [open, setOpen] = useState(false), [joy, setJoy] = useState<Mood | null>(null), [said, setSaid] = useState(0);
  const over = useRef(false), touched = useRef(false), turned = useRef(0), count = items.length, p = items[at % (count || 1)];
  useEffect(() => {
    if (count < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let shown = 1;
    const timer = window.setInterval(() => {
      if (touched.current || shown > count) return clearInterval(timer);
      if (document.hidden || over.current) return;
      shown++; turned.current = performance.now(); setAt((i) => (i + 1) % count);
    }, 7000);
    return () => clearInterval(timer);
  }, [count]);
  useEffect(() => { if (!joy) return; const t = setTimeout(() => setJoy(null), 2400); return () => clearTimeout(t); }, [joy]);
  if (!p) return null;
  const mine = p.studentId === me, first = praiseFirstName(p.studentName), go = (by: number) => { touched.current = true; setAt((at + by + count) % count); };
  // A tap that was meant for the one before, which left in the same moment, does nothing.
  const meant = (act: () => void) => () => { if (performance.now() - turned.current > 400) act(); };
  const glad = () => { setJoy(joy === "love" ? "star" : "love"); setSaid(said + 1); };
  return (
    <Panel aria-label="Shoutouts" onPointerEnter={() => { over.current = true; }} onPointerLeave={() => { over.current = false; }} onPointerDown={() => { touched.current = true; }} onFocusCapture={() => { touched.current = true; }} className={cx("flex flex-col p-5 pb-1.5", className)}>
      <div className="flex min-h-7 items-center justify-between gap-2"><h2 className="text-base!">Shoutouts</h2>{count > 1 && <div className="-my-2 -mr-2.5 flex items-center"><button type="button" aria-label="The one before" onClick={() => go(-1)} className={step}><ChevronLeft className="size-5" /></button><span className="num text-sm text-muted">{at % count + 1} of {count}</span><button type="button" aria-label="The next one" onClick={() => go(1)} className={step}><ChevronRight className="size-5" /></button></div>}</div>
      <div key={p.id} className="flex flex-1 animate-[fade_300ms_ease-out] flex-col justify-center py-2">
        {aethria && <div className="mb-2 flex items-center gap-2"><button type="button" aria-label="Cheer with Aethria" onClick={glad} className="size-18 shrink-0 transition-transform active:scale-95"><AethriaBody mood={joy ?? "cheer"} /></button><p className="min-w-0 rounded-2xl rounded-bl-sm bg-brand-soft px-3.5 py-2 leading-snug font-medium text-brand-strong"><span className="line-clamp-2">{aethriaCheerLine(p.studentName, mine, at + said)}</span></p></div>}
        <div className="flex items-center gap-3"><Link href={`/community/people/${p.studentId}`} tabIndex={-1} aria-hidden><Avatar name={p.studentName} photo={p.studentPhoto} className="size-11 text-base" /></Link><p className="min-w-0 flex-1 leading-snug"><Link href={`/community/people/${p.studentId}`} className="tap block truncate text-lg font-semibold hover:text-brand-strong hover:underline">{p.studentName}{mine && " (you)"}</Link><span className="block truncate text-sm text-muted">{p.batchName}</span></p></div>
        <div className="mt-2.5 min-h-18"><p className="line-clamp-2 leading-snug break-words">{p.comment ? <Words text={p.comment} /> : mine ? "Your teacher is proud of you today." : `${first} did something great in class.`}</p><p suppressHydrationWarning className="mt-1 truncate text-sm text-muted">From {p.teacherName}, {praiseTimeLeft(p.expiresAt)}</p></div>
      </div>
      <div className="-mx-5 flex items-center justify-between border-t border-line px-2.5 pt-1.5"><LikePraise key={p.id} p={p} onLike={meant(() => { if (!p.likedByMe) glad(); like(p); })} /><CheerPraise p={p} mine={mine} onOpen={meant(() => setOpen(true))} /></div>
      <PraiseSheet p={p} me={me} open={open} onOpenChange={setOpen} cheer={(who, text, done) => cheer(who, text, () => { done(); glad(); })} pending={pending} />
    </Panel>
  );
}
