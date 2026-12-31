"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { joinComments, REACTION_KEYS, REACTIONS, reactWith, summary, threads, type Reacted, type Reaction } from "@/lib/comments";
import { fmtAgo, fmtDateTime, plural } from "@/lib/format";
import { addName, callsAethria, namedIn, type Mention } from "@/lib/mentions";
import { deleteReply, reactTo, replyTo, report } from "@/server/actions/community";
import type { CommentPage, ReplyView } from "@/server/community";
import { asked } from "./aethria-call";
import { Modal, useAction, useInstant } from "./client";
import { profileOf, RichText, RoleMark } from "./community";
import { CommunityEmojiPicker, ReactionMark } from "./community-emoji";
import { Flag, MoreHorizontal, Send, Smile, Trash2, X } from "./icons";
import Link from "./link";
import { MentionBox } from "./mention-box";
import { Sparks } from "./sparks";
import { Avatar, Button, cx, Panel } from "./ui";

const MOST = 600, /** Answers shown before the rest wait behind a button. */ FEW = 2;
const small = "tap inline-flex min-h-8 items-center gap-1.5 rounded-full px-2 text-sm font-semibold transition-colors";

/** The box for writing a comment, or an answer to one. */
export function Write({ label, placeholder, sending, answer, onSend, onCancel }: { label: string; placeholder: string; sending: boolean; /** Opened to answer someone, so it is ready to type in. */ answer?: boolean; onSend: (text: string, names: Mention[], sent: () => void) => void; onCancel?: () => void }) {
  const [text, setText] = useState(""), box = useRef<HTMLTextAreaElement>(null), names = useRef<Mention[]>([]), left = MOST - text.length;
  useEffect(() => { if (answer) box.current?.focus(); }, [answer]);
  function insertEmoji(val: string) {
    const el = box.current;
    const s = el?.selectionStart ?? text.length, e = el?.selectionEnd ?? text.length;
    const isCode = val.startsWith(":") && val.endsWith(":");
    const pre = isCode && s > 0 && !/\s/.test(text[s - 1]!) ? " " : "";
    const post = isCode && e < text.length && !/\s/.test(text[e]!) ? " " : "";
    const next = text.slice(0, s) + pre + val + post + text.slice(e);
    if (next.length > MOST) return;
    setText(next);
    const caret = s + pre.length + val.length + post.length;
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(caret, caret); });
  }
  return (
    <form className="flex min-w-0 flex-1 items-end gap-1 rounded-2xl border border-line-strong/60 bg-surface py-1 pr-1 pl-3.5 transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15"
      onSubmit={(e) => { e.preventDefault(); if (text.trim()) onSend(text, namedIn(text, names.current), () => setText("")); }} onKeyDown={(e) => { if (e.key === "Escape" && !text.trim()) onCancel?.(); }}>
      <MentionBox ref={box} onName={(m) => { names.current = addName(names.current, m); }} rows={1} aria-label={label} placeholder={placeholder} maxLength={MOST} value={text} readOnly={sending} onText={setText} className="max-h-48 min-h-9 resize-none bg-transparent py-1.5 leading-normal outline-none [field-sizing:content]" />
      {left <= 100 && <span className="num self-center px-1 text-xs text-muted" aria-label={`${left} letters left`}>{left}</span>}
      <CommunityEmojiPicker compact align="right" direction="up" onPick={insertEmoji} />
      {onCancel && <button type="button" aria-label="Don't answer" onClick={onCancel} className="tap grid size-9 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-sunken hover:text-ink"><X className="size-4.5" aria-hidden /></button>}
      <Button type="submit" aria-label={sending ? "Sending" : "Send"} title="Send" disabled={sending || !text.trim()} className="tap size-9! min-h-9! shrink-0 rounded-xl! px-0! disabled:bg-sunken! disabled:text-muted! disabled:opacity-100!"><Send className={cx("size-4.5!", sending && "animate-pulse")} aria-hidden /></Button>
    </form>
  );
}

/** One tap likes it. The face beside it opens the other ways to answer without words. */
function React({ now, change }: { now: Reacted; change: (next: Reacted) => void }) {
  const [open, setOpen] = useState(false), [hit, setHit] = useState(0);
  const all = useRef<HTMLDivElement>(null), face = useRef<HTMLButtonElement>(null);
  const pick = (kind: Reaction | null) => { setOpen(false); setHit(hit + 1); change(reactWith(now, kind)); };
  useEffect(() => {
    if (!open) return;
    all.current?.querySelector<HTMLElement>("[data-reaction]")?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => { if (!all.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); face.current?.focus(); } };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const mine = now.mine && REACTIONS[now.mine];
  return (
    <div ref={all} className="relative flex items-center">
      <button type="button" aria-pressed={Boolean(mine)} aria-label={mine ? `Take back your reaction: ${mine[1]}` : "Like"} onClick={() => pick(mine ? null : "like")} className={cx(small, mine ? "text-brand-strong" : "text-muted hover:text-ink")}>
        {now.mine && <span key={hit} aria-hidden className={cx("relative inline-flex items-center leading-none", hit > 0 && "animate-[burst_320ms_ease-out]")}><ReactionMark kind={now.mine} size="sm" />{hit > 0 && <Sparks />}</span>}{mine ? mine[1] : "Like"}
      </button>
      <button ref={face} type="button" aria-label="React with an emoji" title="React" aria-expanded={open} onClick={() => setOpen(!open)} className={cx("tap grid size-8 place-items-center rounded-full transition-colors", open ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken hover:text-ink")}><Smile className="size-4.5" aria-hidden /></button>
      {open && (
        <div role="group" aria-label="Reactions" className="absolute bottom-full left-0 z-20 mb-1.5 flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-0.5 animate-[pop_160ms_ease-out] rounded-2xl border border-line bg-surface p-1.5 shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)] sm:flex-nowrap sm:rounded-full sm:p-1">
          {REACTION_KEYS.map((k, idx) => (
            <span key={k} className="inline-flex items-center">
              {idx === 6 && <span aria-hidden className="mx-0.5 hidden h-5 w-px bg-line sm:inline-block" />}
              <button type="button" data-reaction aria-label={REACTIONS[k][1]} title={REACTIONS[k][1]} aria-pressed={now.mine === k} onClick={() => pick(now.mine === k ? null : k)} className={cx("grid size-9 place-items-center rounded-full transition-[background-color,scale] hover:scale-115 hover:bg-sunken active:scale-95 sm:size-10", now.mine === k && "bg-brand-soft")}>
                <ReactionMark kind={k} size="lg" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Comment({ c, answers = 0, inner, onAnswer, onGone, onReported }: { c: ReplyView; /** How many go with it when it is deleted. */ answers?: number; /** An answer to a comment, drawn a little smaller. */ inner?: boolean; /** Without it, they can only read. */ onAnswer?: () => void; onGone: () => void; onReported: () => void }) {
  const { pending, run } = useAction(), [menu, setMenu] = useState(false);
  const [now, change] = useInstant(c.reacted, (next) => reactTo({ id: c.id, kind: next.mine })), { list, total } = summary(now.counts);
  const item = "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left font-medium hover:bg-sunken disabled:opacity-55 [&_svg]:size-5";
  return (
    <div id={`c-${c.id}`} className="flex animate-[pop_260ms_ease-out] gap-2.5">
      <Link href={profileOf(c.author)} tabIndex={-1} aria-hidden className="shrink-0 self-start"><Avatar name={c.author.name} photo={c.author.photo} className={inner ? "size-7 text-xs" : "size-9 text-sm"} /></Link>
      <div className="min-w-0 flex-1">
        <div className={cx("relative w-fit max-w-full min-w-48 rounded-2xl rounded-tl-md py-2.5 pr-11 pl-3.5", c.author.ai ? "bg-brand-soft/70" : "bg-sunken")}>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm"><Link href={profileOf(c.author)} className="font-semibold hover:underline">{c.author.name}</Link><RoleMark p={c.author} /><time dateTime={c.at} title={fmtDateTime(c.at)} className="text-muted">{fmtAgo(c.at)}</time></p>
          <RichText text={c.text} mentions={c.mentions} className="mt-0.5 space-y-2! leading-normal!" lead={c.to && <><Link href={`/community/people/${c.to.id}`} className="font-medium text-brand-strong hover:underline">@{c.to.name}</Link>{" "}</>} />
          <Modal title="Comment" open={menu} onOpenChange={setMenu} trigger={<button aria-label={`More about the comment by ${c.author.name}`} className="tap absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"><MoreHorizontal className="size-4.5" aria-hidden /></button>}>
            {c.canDelete && <button className={cx(item, "text-danger")} disabled={pending} onClick={() => run(() => deleteReply({ id: c.id }), () => { setMenu(false); onGone(); })}><Trash2 aria-hidden />{answers ? `Delete it and its ${plural(answers, "reply", "replies")}` : "Delete it"}</button>}
            <button className={item} disabled={pending || c.reported} onClick={() => run(() => report({ id: c.id, what: "reply" }), () => { setMenu(false); onReported(); })}><Flag aria-hidden />{c.reported ? "You've reported this" : "Report to a teacher"}</button>
          </Modal>
        </div>
        <div className="mt-0.5 flex items-center gap-0.5 pl-1.5"><React now={now} change={change} />{onAnswer && <button type="button" onClick={onAnswer} aria-label={`Reply to ${c.author.name}`} className={cx(small, "text-muted hover:text-ink")}>Reply</button>}
          {total > (now.mine ? 1 : 0) && <span role="img" aria-label={list.map((k) => `${now.counts[k]} ${REACTIONS[k][1]}`).join(", ")} title={list.map((k) => `${REACTIONS[k][1]} ${now.counts[k]}`).join(", ")} className="ml-1 inline-flex items-center gap-1 rounded-full border border-line bg-surface py-0.5 pr-2 pl-1.5 text-sm text-muted"><span aria-hidden className="inline-flex items-center gap-0.5 leading-none">{list.slice(0, 3).map((k) => <ReactionMark key={k} kind={k} size="sm" />)}</span><span className="num font-medium">{total}</span></span>}
        </div>
      </div>
    </div>
  );
}

/** Everything under one post: the box to write in, the comments, and the answers under each of them. */
export function Comments({ postId, name, photo, first, canWrite }: { postId: string; name: string; photo?: string; first: CommentPage; canWrite: boolean }) {
  const { pending, run } = useAction(), [list, setList] = useState(first.list), [early, setEarly] = useState({ more: first.more, count: first.total - first.list.length, busy: false }), [to, setTo] = useState<{ top: string; c: ReplyView } | null>(null), [whole, setWhole] = useState<string[]>([]);
  /** The comments before the first one on the screen. */
  async function earlier() {
    setEarly((e) => ({ ...e, busy: true }));
    try {
      const r = await fetch(`/api/community/comments?${new URLSearchParams({ post: postId, ...(list[0] && { before: list[0].id }) })}`, { cache: "no-store" }); if (!r.ok) throw new Error();
      const got = (await r.json()) as CommentPage, all = joinComments(got.list, list);
      setList(all); setEarly({ more: got.more, count: got.more ? Math.max(0, got.total - all.length) : 0, busy: false });
    } catch { setEarly((e) => ({ ...e, busy: false })); toast.error("The earlier comments didn't load. Try again."); }
  }
  const send = (text: string, mentions: Mention[], sent: () => void, answers?: ReplyView) => run(() => replyTo({ id: postId, text, mentions, from: list[0]?.id, ...(answers && { to: answers.id }) }), (all) => {
    if (all) setList((l) => joinComments(l, all));
    sent();
    // The newest stands last, which can be far below the box it was written in.
    const mine = all?.at(-1); if (mine) requestAnimationFrame(() => document.getElementById(`c-${mine.id}`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
    // Her answer appears by itself, right where she was called.
    if (all && callsAethria(text)) { if (answers) setWhole((w) => [...new Set([...w, answers.under ?? answers.id])]); void asked({ where: "post", id: postId, from: all[0]?.id, then: ({ replies }) => replies && setList((l) => joinComments(l, replies)) }); }
  });
  const of = (c: ReplyView, top: string) => ({
    c, onAnswer: canWrite ? () => { setWhole((w) => [...new Set([...w, top])]); setTo({ top, c }); } : undefined,
    onGone: () => { setList((l) => l.filter((r) => r.id !== c.id && r.under !== c.id)); setTo((t) => (t?.c.id === c.id || t?.top === c.id ? null : t)); },
    onReported: () => setList((l) => l.map((r) => (r.id === c.id ? { ...r, reported: true } : r))),
  });
  return (
    <Panel className="p-4 max-sm:-mx-4 max-sm:rounded-none max-sm:border-x-0 sm:p-5">
      <h2 id="comments" className="mb-3.5 scroll-mt-24 text-base!">Comments{list.length + early.count > 0 && <span className="num ml-2 font-normal text-muted">{list.length + early.count}</span>}</h2>
      {canWrite && <div className="flex items-start gap-2.5"><Avatar name={name} photo={photo} className="mt-1 size-9 text-sm" /><Write label="Write a comment" placeholder="Write a comment, @ to name someone" sending={pending && !to} onSend={send} /></div>}
      {!list.length && !early.more && <p className="pt-5 pb-1 text-center text-muted">No comments yet.{canWrite && " Yours can be the first."}</p>}
      {early.more && <button type="button" disabled={early.busy} onClick={() => void earlier()} className={cx(small, "mt-4 -ml-2 text-brand-strong hover:underline disabled:opacity-55")}>{early.busy ? "Loading" : "Show earlier comments"}</button>}
      <ul className="mt-5 space-y-4 empty:hidden">{threads(list).map(({ top, answers }) => {
        const wait = whole.includes(top.id) || answers.length <= FEW + 1 ? 0 : answers.length - FEW, here = to?.top === top.id ? to.c : null;
        return (
          <li key={top.id}>
            <Comment {...of(top, top.id)} answers={answers.length} />
            {(answers.length > 0 || here) && <ul className="mt-2.5 ml-4.5 space-y-3 border-l-2 border-line pl-4 sm:pl-5">
              {(wait ? answers.slice(0, FEW) : answers).map((a) => <li key={a.id}><Comment {...of(a, top.id)} inner /></li>)}
              {wait > 0 && <li><button type="button" onClick={() => setWhole((w) => [...w, top.id])} className={cx(small, "-ml-2 text-brand-strong hover:underline")}>{`Show ${plural(wait, "more reply", "more replies")}`}</button></li>}
              {here && <li className="flex animate-[pop_200ms_ease-out]"><Write key={here.id} answer label={`Reply to ${here.author.name}`} placeholder={`Reply to ${here.author.name}`} sending={pending} onSend={(text, names, sent) => send(text, names, () => { sent(); setTo(null); }, here)} onCancel={() => setTo(null)} /></li>}
            </ul>}
          </li>
        );
      })}</ul>
    </Panel>
  );
}
