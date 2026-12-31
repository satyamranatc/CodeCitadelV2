"use client";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { PEER_CHEER_NOTES, PRAISE_CHEER_MAX, PRAISE_COMMENT_MAX, PRAISE_QUICK_NOTES, praiseFirstName, type ActivePraiseItem } from "@/lib/praise";
import { cheerPraise, likePraise, praiseStudent, removePraise } from "@/server/actions/praise";
import { AethriaBody, type Mood } from "./aethria-mascot";
import { failed, Modal, useAction } from "./client";
import { Heart, Sparkle } from "./icons";
import Link from "./link";
import { Sparks } from "./sparks";
import { Avatar, Button, cx, Field } from "./ui";
import { Words } from "./words";

/** The shoutouts on a page, with what this person just did to them. A like shows at once and goes back if it wasn't saved. */
export function usePraises(server: ActivePraiseItem[]) {
  const [was, setWas] = useState(server), [own, setOwn] = useState<Record<string, Partial<ActivePraiseItem>>>({}), { pending, run } = useAction();
  if (was !== server) { setWas(server); setOwn({}); }
  const put = (id: string, change: Partial<ActivePraiseItem>) => setOwn((o) => ({ ...o, [id]: { ...o[id], ...change } }));
  const like = async (p: ActivePraiseItem) => {
    const on = !p.likedByMe;
    put(p.id, { likedByMe: on, likeCount: Math.max(0, p.likeCount + (on ? 1 : -1)) });
    const r = await likePraise({ praiseId: p.id, on }).catch(failed);
    if (!r.ok) { put(p.id, { likedByMe: p.likedByMe, likeCount: p.likeCount }); toast.error(r.message); }
  };
  const cheer = (p: ActivePraiseItem, text: string, done: () => void) => run(() => cheerPraise({ praiseId: p.id, text }), (c) => { if (c) put(p.id, { cheers: [c, ...p.cheers], cheerCount: p.cheerCount + 1 }); done(); });
  return { items: server.map((p) => ({ ...p, ...own[p.id] })), like: (p: ActivePraiseItem) => void like(p), cheer, pending };
}

const mark = "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 font-medium transition-colors hover:bg-sunken active:scale-[0.97]";
export function LikePraise({ p, onLike }: { p: ActivePraiseItem; onLike: () => void }) {
  const [hit, setHit] = useState(0);
  return (
    <button type="button" aria-pressed={p.likedByMe} aria-label={`${p.likedByMe ? "Take back your like for" : "Like"} ${p.studentName}'s shoutout, ${p.likeCount} so far`} onClick={() => { if (!p.likedByMe) setHit((n) => n + 1); onLike(); }} className={cx(mark, p.likedByMe ? "text-danger" : "text-muted hover:text-ink")}>
      <span className="relative"><Heart key={hit} filled={p.likedByMe} className={cx("size-5", hit > 0 && p.likedByMe && "animate-[burst_320ms_ease-out]")} />{hit > 0 && p.likedByMe && <Sparks key={`s${hit}`} />}</span><span className="num">{p.likeCount || "Like"}</span>
    </button>
  );
}
export const CheerPraise = ({ p, mine, onOpen }: { p: ActivePraiseItem; mine: boolean; onOpen: () => void }) => (
  <button type="button" aria-haspopup="dialog" onClick={onOpen} className={cx(mark, "text-brand-strong hover:bg-brand-soft")}><Sparkle className="size-5" /><span className="num">{p.cheerCount ? `${p.cheerCount} ${p.cheerCount === 1 ? "cheer" : "cheers"}` : mine ? "Open" : "Cheer"}</span></button>
);

/** Ready-made words to press. */
const Notes = ({ list, on, disabled, pick }: { list: readonly string[]; on?: string; disabled?: boolean; pick: (note: string) => void }) => (
  <div className="flex flex-wrap gap-2">{list.map((n) => <button key={n} type="button" disabled={disabled} aria-pressed={on === undefined ? undefined : on === n} onClick={() => pick(n)} className={cx("min-h-11 rounded-full border px-4 font-medium transition-colors active:scale-[0.97] disabled:opacity-55 sm:min-h-10", on === n ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface hover:border-line-strong hover:bg-sunken")}><Words text={n} /></button>)}</div>
);
/** Aethria beside a few words, the same at the top of each of these windows. */
const Beside = ({ mood, children }: { mood: Mood; children: ReactNode }) => <div className="flex items-center gap-4 rounded-2xl bg-brand-soft p-4"><span className="size-16 shrink-0"><AethriaBody mood={mood} /></span><div className="min-w-0 flex-1 leading-snug">{children}</div></div>;

/** One shoutout in full: all of the teacher's words, a place to add your own, and what the others wrote. */
export function PraiseSheet({ p, me, open, onOpenChange, cheer, pending }: { p: ActivePraiseItem; me: string; open: boolean; onOpenChange: (on: boolean) => void; cheer: (p: ActivePraiseItem, text: string, done: () => void) => void; pending: boolean }) {
  const [draft, setDraft] = useState(""), mine = p.studentId === me, first = praiseFirstName(p.studentName), send = (text: string) => { if (text.trim()) cheer(p, text.trim(), () => { setDraft(""); onOpenChange(false); }); };
  return (
    <Modal title={mine ? "Your shoutout" : `${first}'s shoutout`} open={open} onOpenChange={onOpenChange}>
      <div className="space-y-5">
        <Beside mood="cheer"><p className="text-lg font-medium break-words">{p.comment ? <Words text={p.comment} /> : `Well done, ${first}!`}</p><p className="mt-1 text-sm text-muted">From {p.teacherName}, {p.batchName}</p></Beside>
        {!mine && <div><h3 className="mb-2.5 text-base!">Say something kind</h3><Notes list={PEER_CHEER_NOTES} disabled={pending} pick={send} />
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(draft); }}><input className="field" aria-label={`Your own words for ${first}`} placeholder="Or your own words" maxLength={PRAISE_CHEER_MAX} value={draft} onChange={(e) => setDraft(e.target.value)} /><Button type="submit" disabled={pending || !draft.trim()}>Send</Button></form></div>}
        {p.cheers.length > 0 ? <div><h3 className="mb-1 text-base!">{p.cheerCount === 1 ? "1 cheer" : `${p.cheerCount} cheers`}</h3><ul>{p.cheers.map((c, i) => <li key={`${c.fromId}${c.at}${i}`} className="flex gap-3 border-t border-line py-3 first:border-0"><Avatar name={c.fromName} photo={c.fromPhoto} className="size-9 text-sm" /><p className="min-w-0 flex-1 leading-snug"><Link href={`/community/people/${c.fromId}`} className="tap font-medium hover:text-brand-strong hover:underline">{c.fromName}</Link><span className="block break-words"><Words text={c.text} /></span></p></li>)}</ul>{p.cheerCount > p.cheers.length && <p className="text-sm text-muted">These are the newest ones.</p>}</div>
          : mine && <p className="text-muted">Cheers from your class show up here.</p>}
      </div>
    </Modal>
  );
}

/** What a teacher fills in to give a shoutout, or to change one that still runs. */
export function PraiseForm({ classId, students, now, close }: { classId: string; students: { id: string; name: string }[]; now?: ActivePraiseItem | null; close: () => void }) {
  const { pending, run } = useAction(), [who, setWho] = useState(students[0]?.id ?? ""), [words, setWords] = useState(now?.comment ?? ""), one = students.length === 1 ? students[0]! : null;
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => praiseStudent({ classId, studentId: who, comment: words.trim() }), close); }}>
      <Beside mood="cheer"><p className="font-medium">{one ? `${praiseFirstName(one.name)} will be so happy!` : "Who did something great?"}</p><p className="mt-0.5 text-muted">The whole class sees it on Home for 24 hours, and they can cheer too.</p></Beside>
      {!one && <Field label="Student"><select className="field" required value={who} onChange={(e) => setWho(e.target.value)}>{students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
      <div><p className="mb-2 font-medium">What was it for?</p><Notes list={PRAISE_QUICK_NOTES} on={words} pick={(n) => setWords(words === n ? "" : n)} /></div>
      <Field label="Your own words (optional)" hint={words.length > PRAISE_COMMENT_MAX - 60 ? `${PRAISE_COMMENT_MAX - words.length} letters left` : undefined}><textarea className="field" rows={3} maxLength={PRAISE_COMMENT_MAX} placeholder="You explained loops so well today!" value={words} onChange={(e) => setWords(e.target.value)} /></Field>
      <div className="flex flex-wrap items-center gap-2"><Button type="submit" disabled={pending || !who}>{now ? "Save and start 24 hours again" : "Give the shoutout"}</Button>{now && <Button variant="quiet" disabled={pending} onClick={() => run(() => removePraise({ classId, praiseId: now.id }), close)}>Take it down</Button>}</div>
    </form>
  );
}
