"use client";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { dayKey } from "@/lib/format";
import { callsAethria } from "@/lib/mentions";
import { firstName, withJi } from "@/lib/names";
import { nudgeWords, sentOff, thanksFor, wrote, type Liked } from "@/lib/nudge";
import { isStaffRole } from "@/lib/rbac";
import { replyTo } from "@/server/actions/community";
import type { PostView } from "@/server/community";
import { asked, useCall } from "./aethria-call";
import { AethriaMascot } from "./aethria-mascot";
import { useAction } from "./client";
import { Write } from "./comments";
import { X } from "./icons";
import Link from "./link";
import { Button, cx } from "./ui";
import { recallNudge, rememberNudge } from "./use-like-nudge";

/** How long she waits for an answer, and how long her thanks stay. */
const STAYS_MS = 12_000, THANKS_MS = 4500, LEAVES_MS = 200;

/** Aethria hops out beside the heart somebody has just given and asks for a word as well. She stands on the row of buttons, over the post, so nothing on the page moves. */
export default function LikeNudge({ post, whole, ji, n, onWritten, onGone }: { post: PostView; /** On the post's own page the comment box is right below, so she only points to it. */ whole: boolean; ji: string; n: number; onWritten: () => void; onGone: () => void }) {
  const { pending, run } = useAction(), [sent, setSent] = useState(false), [leaving, setLeaving] = useState(false), box = useRef<HTMLDivElement>(null), call = useCall();
  const { mood, words } = useMemo(() => {
    const teacher = isStaffRole(post.author.role), about: Liked = { kind: post.kind, name: teacher ? withJi(post.author.name) : firstName(post.author.name), by: post.author.ai ? "aethria" : teacher ? "teacher" : "learner", comments: post.replies };
    const [m, w] = (sent ? thanksFor : nudgeWords)(about, ji, n); return { mood: m, words: w };
  }, [post, ji, n, sent]), cue = useMemo(() => ({ n: Number(sent), mood, ms: 2400, line: "" }), [mood, sent]);
  const leave = () => { setLeaving(true); setTimeout(onGone, LEAVES_MS); }, goes = useEffectEvent(leave);
  const away = () => { rememberNudge(sentOff(recallNudge(), dayKey(new Date()))); leave(); };
  // She never goes while somebody points at her, writes, or has written something. Her thanks only wait for a hand on the link.
  useEffect(() => {
    let left = sent ? THANKS_MS : STAYS_MS;
    const t = setInterval(() => { const b = box.current; if (!b || document.hidden || (sent ? b.querySelector("a:hover, a:focus-visible") : b.matches(":hover") || b.contains(document.activeElement) || b.querySelector("textarea")?.value)) return; left -= 500; if (left <= 0) { clearInterval(t); goes(); } }, 500);
    return () => clearInterval(t);
  }, [sent]);
  const write = () => { rememberNudge(wrote(recallNudge())); const to = document.querySelector<HTMLElement>("#comments ~ div textarea"); to?.focus({ preventScroll: true }); to?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); leave(); };
  return (
    <div ref={box} data-resident role="group" aria-label="Aethria" onKeyDown={(e) => { if (e.key === "Escape" && !e.defaultPrevented) away(); }} className={cx("absolute inset-x-0 z-20 flex items-end gap-1 transition-[opacity,translate] duration-200 sm:left-1 sm:max-w-md print:hidden", whole ? "bottom-13" : "bottom-23", leaving && "pointer-events-none translate-y-2 opacity-0")}>
      {/* Called by name while they write here, she goes to her corner. There is only one of her. */}
      <div aria-hidden inert className={cx("shrink-0 animate-[hop-in_520ms_ease-out_backwards] transition-opacity", call && "opacity-0")}><AethriaMascot quiet gentle cue={cue} className="size-16" /></div>
      <div className="mb-6 min-w-0 flex-1 animate-[pop_240ms_ease-out_260ms_backwards] rounded-2xl rounded-bl-sm border border-line bg-surface p-3 pl-3.5 text-ink shadow-[0_16px_40px_-14px_rgb(15_23_42/0.45)]">
        <div className="flex items-start gap-2">
          <p role="status" className="min-w-0 flex-1 leading-snug font-medium text-pretty">{words}</p>
          {!sent && <button type="button" aria-label="Not today" title="Not today" onClick={away} className="tap -mt-1 -mr-1 grid size-7 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-sunken hover:text-ink"><X className="size-4" aria-hidden /></button>}
        </div>
        {sent ? <Link href={`/community/${post.id}#comments`} className="tap mt-1 inline-block text-sm font-semibold text-brand-strong hover:underline">See it</Link>
          : whole ? <Button size="sm" className="mt-2.5" onClick={write}>Write a comment</Button>
          : <div className="mt-2.5 flex"><Write label="Write a comment" placeholder="Write a comment" sending={pending} onSend={(text, mentions, clear) => run(() => replyTo({ id: post.id, text, mentions }), () => {
              clear(); setSent(true); onWritten(); rememberNudge(wrote(recallNudge()));
              if (callsAethria(text)) void asked({ where: "post", id: post.id, href: `/community/${post.id}#comments` });
            })} /></div>}
      </div>
    </div>
  );
}
