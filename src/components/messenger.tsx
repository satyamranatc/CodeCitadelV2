"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { fmtAgo, fmtDay, fmtTimeShort } from "@/lib/format";
import type { Person } from "@/server/community";
import type { ChatRow, ChatView, MessageView } from "@/server/messages";
import { follow } from "@/server/actions/community";
import { clearChat, readChat, reportMessage, searchPeople, sendMessage, setBlock, takeBack } from "@/server/actions/messages";
import { ActionButton, failed, isOldPage, Modal, useAction } from "./client";
import { RichInline } from "./community";
import { Flag, MoreHorizontal, Plus, Send, ShieldCheck, Trash2 } from "./icons";
import Link from "./link";
import { AvatarZoom } from "./avatar-zoom";
import { Avatar, Badge, Button, cx, Field } from "./ui";

/** Messages are fetched, not pushed, so an open chat asks often while people are talking and rarely once they stop. */
const pace = (quiet: number) => (quiet < 60_000 ? 4_000 : quiet < 300_000 ? 10_000 : 30_000);
const first = (name: string) => name.split(" ")[0]!;
import { roleLabel } from "@/lib/rbac";
const roleOf = (p: Person) => (p.role === "student" ? null : <Badge tone="brand">{roleLabel(p.role)}</Badge>);
const round = "grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-sunken hover:text-ink";
const item = "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left font-medium hover:bg-sunken disabled:opacity-55 [&_svg]:size-5";

export function BlockButton({ id, name, on }: { id: string; name: string; on: boolean }) {
  return on ? <ActionButton variant="secondary" action={setBlock.bind(null, { id, on: false })}>Unblock</ActionButton>
    : <ActionButton variant="quiet" confirm={{ title: `Block ${first(name)}?`, body: "You won’t get messages from each other, and you won’t see each other’s posts and replies. They aren’t told. You can undo this whenever you like.", cta: "Block" }} action={setBlock.bind(null, { id, on: true })}>Block</ActionButton>;
}

export function Messenger({ rows: given, chat, blocked, helper }: { /** The AI friend, while there is no chat with it yet. */ helper: Person | null; rows: ChatRow[]; chat: ChatView | null; blocked: Person[] }) {
  const [rows, setRows] = useState(given), [from, setFrom] = useState(given), open = chat?.person.id;
  // Blocking someone or deleting a chat draws the page again, and its list is then the newest one.
  if (from !== given) { setFrom(given); setRows(given); }
  // The list is asked for on its own while no chat is open. With one open, the chat brings it along.
  useEffect(() => {
    if (open) return;
    const t = setInterval(async () => { if (document.hidden) return; const r = await fetch("/api/messages?list=1").catch(() => null); if (r?.ok) setRows(((await r.json()) as { rows: ChatRow[] }).rows); }, 15_000);
    return () => clearInterval(t);
  }, [open]);
  return (
    <div className="flex h-[calc(100dvh-8.1rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-hidden bg-surface max-lg:-mx-4 max-lg:-my-6 sm:max-lg:-mx-8 sm:max-lg:-my-9 lg:h-[calc(100dvh-4.5rem)] lg:rounded-2xl lg:border lg:border-line">
      <section aria-label="Your chats" className={cx("flex w-full flex-col lg:w-80 lg:shrink-0 lg:border-r lg:border-line", open && "max-lg:hidden")}>
        <header className="flex items-center justify-between gap-2 border-b border-line py-3 pr-3 pl-5"><h1 className="text-xl">Messages</h1><div className="flex">{blocked.length > 0 && <Blocked people={blocked} />}<NewChat /></div></header>
        {helper && helper.id !== open && !rows.some((r) => r.person.id === helper.id) && <div className="p-2 pb-0"><Link href={`/messages/${helper.id}`} className="flex items-center gap-3 rounded-xl bg-brand-soft px-3 py-3 transition-colors hover:bg-brand-pale"><Avatar name={helper.name} photo={helper.photo} className="size-11 text-sm" /><span className="min-w-0 flex-1 leading-snug"><span className="block font-medium">Talk to Aethria</span><span className="block text-sm text-muted">An AI friend for a doubt, a plan or a bad day</span></span></Link></div>}
        {rows.length ? <ul className="min-h-0 flex-1 overflow-y-auto p-2">{rows.map((r) => { const on = r.person.id === open, fresh = r.unread > 0 && !on; return (
          <li key={r.person.id}><Link href={`/messages/${r.person.id}`} aria-current={on ? "page" : undefined} className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors", on ? "bg-brand-soft" : "hover:bg-sunken")}><Avatar name={r.person.name} photo={r.person.photo} className="size-11 text-sm" />
            <span className="min-w-0 flex-1 leading-snug"><span className="flex items-baseline justify-between gap-2"><span className={cx("truncate", fresh ? "font-semibold" : "font-medium")}>{r.person.name}</span><span suppressHydrationWarning className="shrink-0 text-sm text-muted">{fmtAgo(r.at)}</span></span>
              <span className="flex items-center justify-between gap-2"><span className={cx("truncate text-sm", fresh ? "font-medium" : "text-muted")}>{r.isNew ? "Wants to talk: " : r.mine ? "You: " : ""}{r.last}</span>{fresh && <span aria-label={`${r.unread} unread`} className="num grid min-w-5.5 shrink-0 place-items-center rounded-full bg-brand px-1.5 py-0.5 text-xs leading-none font-semibold text-on-brand">{r.unread > 99 ? "99+" : r.unread}</span>}</span></span></Link></li>); })}</ul>
          : <div className="grid flex-1 place-items-center p-6 text-center"><div><p className="font-semibold">No chats yet</p><p className="mx-auto mt-1 mb-5 max-w-64 text-muted">Write to a classmate or a teacher. Only the two of you can read it.</p><NewChat big /></div></div>}
      </section>
      {chat ? <Thread key={`${chat.person.id}${chat.blocked}`} chat={chat} onRows={setRows} /> : <div className="hidden flex-1 place-items-center p-8 text-center text-muted lg:grid">{rows.length > 0 && <p>Choose a chat to read it.</p>}</div>}
    </div>
  );
}

function Thread({ chat, onRows }: { chat: ChatView; onRows: (r: ChatRow[]) => void }) {
  const { person } = chat, name = first(person.name), router = useRouter(), following = useAction();
  const [messages, setMessages] = useState(chat.messages), [more, setMore] = useState(chat.more), [info, setInfo] = useState(chat), [draft, setDraft] = useState(""), [sending, setSending] = useState<{ key: number; text: string }[]>([]), [loading, setLoading] = useState(false), [lost, setLost] = useState(false);
  const box = useRef<HTMLDivElement>(null), latest = useRef(messages.at(-1)?.id), active = useRef(0), key = useRef(0);

  const take = useCallback((v: ChatView) => {
    if (v.messages.length) { active.current = Date.now(); latest.current = v.messages.at(-1)!.id; }
    setInfo(v);
    setMessages((now) => [...new Map([...now, ...v.messages].map((m) => [m.id, m])).values()].filter((m) => !v.gone.includes(m.id)).sort((a, b) => (a.id < b.id ? -1 : 1)));
    if (v.messages.some((m) => !m.mine)) void readChat({ id: v.person.id });
  }, []);
  useEffect(() => {
    active.current = Date.now(); void readChat({ id: person.id });
    let n = 0, timer: ReturnType<typeof setTimeout>, stopped = false;
    const look = async () => {
      clearTimeout(timer);
      if (document.hidden) return;
      try {
        const r = await fetch(`/api/messages?${new URLSearchParams({ with: person.id, ...(latest.current && { after: latest.current }), ...(n++ % 3 === 0 && { list: "1" }) })}`);
        if (r.status === 401) return router.refresh();
        if (!r.ok) throw new Error();
        const got = (await r.json()) as { chat: ChatView | null; rows: ChatRow[] | null };
        if (stopped) return;
        setLost(false); if (got.chat) take(got.chat); if (got.rows) onRows(got.rows);
      } catch { if (!stopped) setLost(true); }
      if (!stopped) timer = setTimeout(look, pace(Date.now() - active.current));
    };
    const back = () => { if (!document.hidden) { active.current = Date.now(); void look(); } };
    timer = setTimeout(look, 4_000); document.addEventListener("visibilitychange", back);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener("visibilitychange", back); };
  }, [person.id, onRows, router, take]);
  // New messages keep the end in view, unless the reader has gone up to read something older.
  const last = messages.at(-1)?.id, away = useRef(false);
  useEffect(() => { const b = box.current; if (b && !away.current) b.scrollTop = b.scrollHeight; }, [last, sending.length]);

  // Aethria needs a few seconds to think. If nothing comes, the dots stop instead of promising for ever.
  const waiting = chat.ai && !info.shut && !sending.length && messages.at(-1)?.mine ? messages.at(-1)!.id : "", [tired, setTired] = useState("");
  useEffect(() => { if (!waiting) return; const t = setTimeout(() => setTired(waiting), 45_000); return () => clearTimeout(t); }, [waiting]);

  async function older() {
    const b = box.current!, from = b.scrollHeight - b.scrollTop; setLoading(true);
    try {
      const r = await fetch(`/api/messages?${new URLSearchParams({ with: person.id, before: messages[0]!.id })}`);
      if (!r.ok) throw new Error();
      const { chat: v } = (await r.json()) as { chat: ChatView };
      setMessages((now) => [...v.messages, ...now]); setMore(v.more);
      requestAnimationFrame(() => { b.scrollTop = b.scrollHeight - from; });
    } catch { toast.error("Couldn’t load older messages. Try again."); }
    setLoading(false);
  }
  async function send() {
    const text = draft.trim(); if (!text) return;
    const mine = { key: ++key.current, text }; away.current = false; active.current = Date.now(); setDraft(""); setSending((s) => [...s, mine]);
    const r = await sendMessage({ id: person.id, text, after: latest.current }).catch((e: unknown) => (isOldPage(e) ? failed(e) : { ok: false as const, message: "Couldn’t send that. Check your connection and try again." }));
    setSending((s) => s.filter((x) => x.key !== mine.key));
    if (r.ok) { if (r.data) take(r.data); } else { toast.error(r.message); setDraft((d) => d || text); }
  }
  return (
    <section aria-label={`Chat with ${person.name}`} className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line py-2.5 pr-2 pl-4 lg:pl-5"><AvatarZoom name={person.name} photo={person.photo} className="size-10 text-sm" /><Link href={`/community/people/${person.id}`} className="flex min-w-0 flex-1 items-center gap-2"><span className="truncate font-semibold hover:underline">{person.name}</span>{roleOf(person)}</Link>
        <Modal title={person.name} trigger={<button aria-label="Chat options" className={round}><MoreHorizontal className="size-5" /></button>}>{(close) => <div className="space-y-5"><p className="text-muted">{chat.ai ? "Aethria is an AI, not a person, and it can be wrong. What you write here is sent to an AI service so that it can answer. Staff see a message only if you report it. Messages are kept for a year." : <>Only you and {name} can read this chat. Staff see a message only if one of you reports it. Messages are kept for a year.</>}</p>
          <div className="flex flex-wrap gap-2"><BlockButton id={person.id} name={person.name} on={info.blocked} /><ActionButton variant="danger" goTo="/messages" confirm={{ title: "Delete this chat?", body: `It’s emptied for you. ${name} still has their copy.`, cta: "Delete for me" }} action={clearChat.bind(null, { id: person.id })}>Delete chat</ActionButton><Button variant="secondary" onClick={close}>Close</Button></div></div>}</Modal></header>

      <div ref={box} onScroll={(e) => { const b = e.currentTarget; away.current = b.scrollHeight - b.scrollTop - b.clientHeight > 120; }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 lg:px-5">
        {more && <div className="mb-4 text-center"><Button variant="secondary" size="sm" disabled={loading} onClick={() => void older()}>Older messages</Button></div>}
        {!messages.length && !sending.length && <div className="grid h-full place-items-center text-center"><div className="max-w-sm"><div className="flex justify-center"><AvatarZoom name={person.name} photo={person.photo} className="size-16 text-xl" /></div><p className="mt-4 font-semibold">{info.follow ? `Follow each other to chat` : `Say hello to ${name}`}</p><p className="mt-1 text-muted">{info.follow ? "Students can write to each other when both follow. That way nobody gets messages from people they don’t know." : chat.ai ? "An AI you can talk to about studies, work or anything on your mind. It can be wrong, and what you write is sent to an AI service, so leave out passwords, numbers and other people’s secrets." : "Ask a doubt or plan something together. Never send passwords, codes or bank details to anyone."}</p></div></div>}
        <ol aria-live="polite" className="space-y-1.5">{messages.map((m, i) => { const day = fmtDay(m.at); return <li key={m.id}>{(i === 0 || fmtDay(messages[i - 1]!.at) !== day) && <p className="py-3 text-center text-sm text-muted">{day}</p>}<Bubble m={m} name={name} onGone={() => setMessages((x) => x.filter((y) => y.id !== m.id))} /></li>; })}
          {sending.map((s) => <li key={s.key} className="flex justify-end pr-11"><p className="max-w-[80%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2 break-words whitespace-pre-line text-on-brand opacity-60">{s.text}</p></li>)}
          {waiting && waiting !== tired && <li className="flex"><span className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-sunken px-4 py-3.5"><span className="sr-only">Aethria is writing</span>{[0, 1, 2].map((i) => <span key={i} aria-hidden className="size-2 animate-[pulse-dot_1.2s_infinite] rounded-full bg-muted" style={{ animationDelay: `${i * 180}ms` }} />)}</span></li>}</ol>
      </div>

      {info.asking && !info.shut && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-sunken px-4 py-3 lg:px-5"><p className="min-w-0 flex-1">{name} wants to talk to you. Answer if you’d like to.</p><BlockButton id={person.id} name={person.name} on={false} /></div>}
      {info.shut ? <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line px-4 py-4 text-muted"><p>{info.shut}</p>{info.blocked && <BlockButton id={person.id} name={person.name} on />}{info.follow && !info.follow.mine && <Button size="sm" disabled={following.pending} onClick={() => following.run(() => follow({ id: person.id, on: true }), () => { active.current = Date.now(); setInfo((i) => ({ ...i, follow: i.follow?.theirs ? null : { mine: true, theirs: false }, shut: i.follow?.theirs ? "" : `You can chat as soon as ${name} follows you back.` })); })}>{info.follow.theirs ? "Follow back" : `Follow ${name}`}</Button>}</div>
        : <form className="border-t border-line p-3 lg:px-4" onSubmit={(e) => { e.preventDefault(); void send(); }}>{lost && <p role="status" className="mb-2 px-1 text-sm text-warn">No connection. Trying again.</p>}<div className="flex items-end gap-2"><textarea aria-label={`Message to ${name}`} rows={1} value={draft} maxLength={1000} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); void send(); } }} placeholder={`Write to ${name}`} className="field max-h-40 min-h-12 flex-1 resize-none [field-sizing:content]" /><Button type="submit" aria-label="Send" disabled={!draft.trim()} className="size-12 shrink-0 rounded-full! px-0!"><Send className="size-5!" aria-hidden /></Button></div></form>}
    </section>
  );
}

function Bubble({ m, name, onGone }: { m: MessageView; name: string; onGone: () => void }) {
  const { pending, run } = useAction(), [open, setOpen] = useState(false);
  return (
    <div className={cx("group flex items-center gap-1", m.mine && "flex-row-reverse")}>
      <p className={cx("max-w-[80%] rounded-2xl px-3.5 py-2 break-words whitespace-pre-line", m.mine ? "rounded-br-md bg-brand text-on-brand [&_a]:text-on-brand" : "rounded-bl-md bg-sunken")}><RichInline text={m.text} /><span className={cx("num float-right mt-2 ml-3 text-xs leading-none whitespace-nowrap", m.mine ? "text-on-brand/80" : "text-muted")}>{fmtTimeShort(m.at)}</span></p>
      <Modal title={m.mine ? "Your message" : `Message from ${name}`} open={open} onOpenChange={setOpen} trigger={<button aria-label="Message options" className={cx(round, "size-10! transition-opacity focus-visible:opacity-100 group-hover:opacity-100 pointer-fine:opacity-0 aria-expanded:opacity-100")}><MoreHorizontal className="size-4.5" /></button>}>
        {m.mine ? <button className={cx(item, "text-danger")} disabled={pending} onClick={() => run(() => takeBack({ id: m.id }), () => { setOpen(false); onGone(); })}><Trash2 aria-hidden />Delete for both of you</button>
          : <><button className={item} disabled={pending} onClick={() => run(() => reportMessage({ id: m.id }), () => setOpen(false))}><Flag aria-hidden />Report to a teacher</button><p className="mt-2 px-3 text-sm text-muted">Staff get a copy of this message and the five before it. {name} isn’t told.</p></>}
      </Modal>
    </div>
  );
}

function NewChat({ big }: { big?: boolean }) {
  const [words, setWords] = useState(""), [found, setFound] = useState<{ words: string; people: Person[] } | null>(null), q = words.trim();
  useEffect(() => {
    if (q.length < 2) return;
    let old = false;
    const t = setTimeout(async () => { const r = await searchPeople({ words: q }).catch(() => null); if (old) return; if (r?.ok) setFound({ words: q, people: r.data ?? [] }); else toast.error(r?.message ?? "Couldn’t search just now. Try again."); }, 300);
    return () => { old = true; clearTimeout(t); };
  }, [q]);
  const shown = q.length >= 2 && found ? found.people : [];
  return (
    <Modal title="New message" trigger={big ? <Button><Plus aria-hidden />New message</Button> : <button aria-label="New message" title="New message" className={round}><Plus className="size-5.5" /></button>}>{(close) => <>
      <Field label="Who do you want to write to?"><input className="field" autoFocus autoComplete="off" value={words} maxLength={60} onChange={(e) => setWords(e.target.value)} placeholder="Type a name" /></Field>
      <ul aria-live="polite" className="mt-4 min-h-40 space-y-0.5">{shown.map((p) => <li key={p.id}><Link href={`/messages/${p.id}`} onClick={close} className="flex min-h-14 items-center gap-3 rounded-xl px-2 hover:bg-sunken"><Avatar name={p.name} photo={p.photo} className="size-10 text-sm" /><span className="truncate font-medium">{p.name}</span>{roleOf(p)}</Link></li>)}
        {q.length >= 2 && found?.words === q && !shown.length && <li className="px-2 text-muted">Nobody by that name. Check the spelling.</li>}</ul></>}</Modal>
  );
}
const Blocked = ({ people }: { people: Person[] }) => (
  <Modal title="People you blocked" trigger={<button aria-label="People you blocked" title="People you blocked" className={round}><ShieldCheck className="size-5" /></button>}><ul className="space-y-3">{people.map((p) => <li key={p.id} className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} className="size-10 text-sm" /><span className="min-w-0 flex-1 truncate font-medium">{p.name}</span><BlockButton id={p.id} name={p.name} on /></li>)}</ul></Modal>
);
