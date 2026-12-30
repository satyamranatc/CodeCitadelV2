"use client";
/* eslint-disable @next/next/no-img-element -- photos in a chat are private, so the public optimiser can't be used */
import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { CHAT_TTL_HOURS } from "@/lib/chat-retention";
import { fmtAgo, fmtDay, fmtTimeShort } from "@/lib/format";
import { addName, callsAethria, namedIn, type Mention } from "@/lib/mentions";
import { isStaffRole } from "@/lib/rbac";
import { shrink, type Photo } from "@/lib/shrink";
import type { Person } from "@/server/community";
import type { ChatRow, ChatView, FollowingContact, MessageView, PhotoView } from "@/server/messages";
import { follow } from "@/server/actions/community";
import { clearChat, readChat, reportMessage, searchPeople, sendMessage, setBlock, takeBack, tidy } from "@/server/actions/messages";
import { asked } from "./aethria-call";
import { ActionButton, failed, isOldPage, Modal, useAction } from "./client";
import { RichInline } from "./community";
import { ArrowDown, Check, Clock, Flag, ImagePlus, Lock, MessageCircle, MoreHorizontal, Plus, Send, ShieldCheck, Smile, Sparkle, Trash2, X } from "./icons";
import Link from "./link";
import { MentionBox } from "./mention-box";
import { AvatarZoom } from "./avatar-zoom";
import { AethriaMascot, AethriaMini } from "./aethria-mascot";
import { AETHRIA_RING, AethriaBadge, RoleBadge, roleRing } from "./role-badge";
import { RoadArt } from "./roadmap-art";
import { Avatar, Button, cx, Field } from "./ui";

/** Messages are fetched, not pushed, so an open chat asks often while people are talking and rarely once they stop. Asking costs one small read. */
const pace = (quiet: number) => (quiet < 60_000 ? 2_000 : quiet < 300_000 ? 6_000 : 20_000);
/** Every so often it asks for everything, which also brings the list, a new follow or a block. */
const FULL_EVERY = 8;
/** Whom they follow, who is online and who is blocked change slowly, and asking for them costs the most. */
const PEOPLE_MS = 120_000;
const first = (name: string) => name.split(" ")[0]!;
const roleOf = (p: Person) => (p.ai ? <AethriaBadge size="sm" /> : p.role === "student" ? null : <RoleBadge role={p.role} size="sm" full={false} />);

function PresenceDot({ online, className = "size-3" }: { online: boolean; className?: string }) {
  return (
    <span
      role="img"
      aria-label={online ? "Online" : "Offline"}
      title={online ? "Online" : "Offline"}
      className={cx(
        "block rounded-full border-2 border-surface",
        online ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600",
        className,
      )}
    />
  );
}
const round = "grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition-all duration-150 hover:bg-sunken hover:text-ink active:scale-90";
const item = "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left font-medium hover:bg-sunken disabled:opacity-55 [&_svg]:size-5";

type InboxFilter = "all" | "unread" | "following" | "staff" | "peers";

const EMOJI_GROUPS: { label: string; items: string[] }[] = [
  { label: "Popular", items: ["😊", "😂", "❤️", "👍", "🔥", "🎉", "🙏", "🙌", "✨", "😎", "🤔", "😅", "👋", "💯"] },
  { label: "Study & Dev", items: ["💻", "🚀", "💡", "🧠", "📚", "📝", "⚡", "🎯", "🏆", "✅", "📌", "🤝", "📈", "🛠️"] },
  { label: "Moods", items: ["😄", "🥳", "🤩", "😌", "🤯", "😢", "😤", "💪", "👏", "🫶", "⭐", "🌟"] },
];

/** What a first message often says. Students ask, staff look after them. */
const HELLOS = { student: ["Hey!", "I have a quick doubt", "Thanks a lot!"], staff: ["Hello!", "How are your classes going?", "Do you need any help?"], staffToAi: ["Hello!", "Help me write a message", "Give me an idea"] };

export function BlockButton({ id, name, on }: { id: string; name: string; on: boolean }) {
  return on ? <ActionButton variant="secondary" action={setBlock.bind(null, { id, on: false })}>Unblock</ActionButton>
    : <ActionButton variant="quiet" confirm={{ title: `Block ${first(name)}?`, body: "You won’t get messages from each other, and you won’t see each other’s posts and replies. They aren’t told. You can undo this whenever you like.", cta: "Block" }} action={setBlock.bind(null, { id, on: true })}>Block</ActionButton>;
}

export function Messenger({ rows: given, following: givenFollowing = [], chat, blocked, helper, say = "", staff }: { /** Teachers and management: the words are not about their own studies. */ staff: boolean; /** Words already written in the box, not sent. */ say?: string; /** The AI friend, while there is no chat with it yet. */ helper: Person | null; rows: ChatRow[]; /** People this user follows in Community, shown automatically so they can start a private chat in one tap. */ following?: FollowingContact[]; chat: ChatView | null; blocked: Person[] }) {
  const [rows, setRows] = useState(given), [from, setFrom] = useState(given), open = chat?.person.id;
  const [following, setFollowing] = useState(givenFollowing), [fromFollowing, setFromFollowing] = useState(givenFollowing);
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [search, setSearch] = useState("");
  // Blocking someone or deleting a chat draws the page again, and its list is then the newest one.
  if (from !== given) { setFrom(given); setRows(given); }
  if (fromFollowing !== givenFollowing) { setFromFollowing(givenFollowing); setFollowing(givenFollowing); }
  // The list is asked for on its own while no chat is open. With one open, the chat brings it along.
  useEffect(() => {
    if (open) return;
    let seen = "", asked = Date.now();
    const t = setInterval(async () => {
      if (document.hidden) return;
      const all = Date.now() - asked >= PEOPLE_MS, r = await fetch(`/api/messages?${new URLSearchParams({ list: "1", ...(all ? { people: "1" } : seen && { lv: seen }) })}`).catch(() => null);
      if (!r?.ok) return;
      const got = (await r.json()) as { rows: ChatRow[] | null; following?: FollowingContact[] | null; lv?: string };
      seen = got.lv ?? ""; if (all) asked = Date.now();
      if (got.rows) setRows(got.rows);
      if (got.following) setFollowing(got.following);
    }, 15_000);
    return () => clearInterval(t);
  }, [open]);

  const unreadTotal = useMemo(() => rows.filter((r) => r.unread > 0 && r.person.id !== open).length, [rows, open]);
  const followingIds = useMemo(() => new Set(following.map((f) => f.person.id)), [following]);
  const chatIds = useMemo(() => new Set(rows.map((r) => r.person.id)), [rows]);

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "unread" && !(r.unread > 0 && r.person.id !== open)) return false;
      if (filter === "following" && !followingIds.has(r.person.id)) return false;
      if (filter === "staff" && !isStaffRole(r.person.role)) return false;
      if (filter === "peers" && isStaffRole(r.person.role)) return false;
      if (!q) return true;
      return r.person.name.toLowerCase().includes(q) || r.last.toLowerCase().includes(q);
    });
  }, [rows, filter, search, open, followingIds]);

  /** Followed people who don't have an active chat thread yet — automatically listed below active chats. */
  const visibleFollowing = useMemo(() => {
    if (filter === "unread") return [];
    const q = search.trim().toLowerCase();
    return following.filter((f) => {
      if (chatIds.has(f.person.id)) return false;
      if (filter === "staff" && !isStaffRole(f.person.role)) return false;
      if (filter === "peers" && isStaffRole(f.person.role)) return false;
      if (!q) return true;
      return f.person.name.toLowerCase().includes(q);
    });
  }, [following, chatIds, filter, search]);

  const hasAnyList = rows.length > 0 || following.length > 0;
  const hasVisibleAny = visibleRows.length > 0 || visibleFollowing.length > 0;

  const filters: { id: InboxFilter; label: string; count?: number }[] = [
    { id: "all", label: "All" },
    { id: "unread", label: "Unread", count: unreadTotal },
    ...(following.length > 0 ? [{ id: "following" as const, label: "Following", count: following.length }] : []),
    { id: "staff", label: "Staff" },
    { id: "peers", label: "Peers" },
  ];

  return (
    <div className="flex h-[calc(100dvh-8.1rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-hidden bg-surface shadow-sm max-lg:-mx-4 max-lg:-my-6 sm:max-lg:-mx-8 sm:max-lg:-my-9 lg:h-[calc(100dvh-4.5rem)] lg:rounded-3xl lg:border lg:border-line">
      <section aria-label="Your chats" className={cx("flex w-full flex-col bg-surface lg:w-[21rem] lg:shrink-0 lg:border-r lg:border-line", open && "max-lg:hidden")}>
        <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl tracking-tight">Messages</h1>
              {unreadTotal > 0 && (
                <span className="num rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-on-brand">
                  {unreadTotal}
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <Lock className="size-3 shrink-0 text-brand-strong" aria-hidden />
              <span>Private · Auto-deletes after {CHAT_TTL_HOURS} hrs</span>
            </p>
          </div>
          <div className="flex items-center gap-0.5">{blocked.length > 0 && <Blocked people={blocked} />}<NewChat following={following} /></div>
        </header>

        {/* Search & Filter Bar */}
        {hasAnyList && (
          <div className="space-y-2.5 border-b border-line/80 px-3 py-2.5">
            <div className="relative">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search people or messages…"
                aria-label="Search chats"
                className="w-full rounded-xl border border-line bg-sunken/50 py-2 pr-8 pl-9 text-sm transition-all outline-none placeholder:text-muted focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="tap absolute top-1/2 right-2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              )}
            </div>
            <div role="tablist" aria-label="Filter conversations" className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
              {filters.map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(f.id)}
                    className={cx(
                      "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold pointer-coarse:min-h-11 pointer-coarse:px-4 transition-all duration-150 active:scale-95",
                      active ? "bg-brand-soft text-brand-strong" : "bg-sunken/70 text-muted hover:bg-sunken hover:text-ink",
                    )}
                  >
                    <span>{f.label}</span>
                    {f.count ? (
                      <span className={cx("num rounded-full px-1.5 text-[0.68rem]", f.id === "unread" ? "bg-brand text-on-brand" : active ? "bg-brand/15 text-brand-strong" : "bg-surface text-muted")}>
                        {f.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {helper && helper.id !== open && !rows.some((r) => r.person.id === helper.id) && filter === "all" && !search && (
          <div className="p-2.5 pb-0">
            <Link href={`/messages/${helper.id}`} className="group flex items-center gap-3 rounded-2xl border border-brand/20 bg-brand-soft/80 px-3 py-2.5 transition-all duration-150 hover:-translate-y-0.5 hover:bg-brand-soft hover:shadow-xs active:scale-[0.99]">
              <span className="relative shrink-0">
                <Avatar name={helper.name} photo={helper.photo} className="size-10 text-sm" />
                <PresenceDot online className="absolute -right-0.5 -bottom-0.5 size-3" />
              </span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block text-sm font-semibold text-brand-strong">Talk to Aethria</span>
                <span className="block truncate text-xs text-muted">{staff ? "AI helper for ideas and writing" : "AI study friend for doubts or plans"}</span>
              </span>
            </Link>
          </div>
        )}

        {hasAnyList ? (
          hasVisibleAny ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {visibleRows.length > 0 && (
                <ul className="space-y-0.5">
                  {visibleRows.map((r) => {
                    const on = r.person.id === open, fresh = r.unread > 0 && !on;
                    return (
                      <li key={r.person.id}>
                        <Link
                          href={`/messages/${r.person.id}`}
                          aria-current={on ? "page" : undefined}
                          className={cx(
                            "group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-all duration-150 active:scale-[0.99]",
                            on ? "bg-brand-soft shadow-2xs ring-1 ring-brand/20" : "hover:bg-sunken/70",
                          )}
                        >
                          <span className="relative shrink-0">
                            <Avatar name={r.person.name} photo={r.person.photo} className="size-11 text-sm transition-transform duration-150 group-hover:scale-[1.03]" />
                            {fresh && <span aria-hidden className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-brand" />}
                            <PresenceDot online={r.online} className="absolute -right-0.5 -bottom-0.5 size-3.5" />
                          </span>
                          <span className="min-w-0 flex-1 leading-snug">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className={cx("truncate text-[0.9375rem]", fresh || on ? "font-semibold text-ink" : "font-medium")}>{r.person.name}</span>
                              <span suppressHydrationWarning className={cx("shrink-0 text-xs", fresh ? "font-semibold text-brand-strong" : "text-muted")}>{fmtAgo(r.at)}</span>
                            </span>
                            <span className="mt-0.5 flex items-center justify-between gap-2">
                              <span className={cx("truncate text-xs sm:text-sm", fresh ? "font-medium text-ink" : "text-muted")}>
                                {r.isNew ? "Wants to talk: " : r.mine ? "You: " : ""}{r.last}
                              </span>
                              {fresh && (
                                <span aria-label={`${r.unread} unread`} className="num grid min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 py-0.5 text-[0.7rem] leading-none font-semibold text-on-brand">
                                  {r.unread > 99 ? "99+" : r.unread}
                                </span>
                              )}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}

              {visibleFollowing.length > 0 && (
                <div className={cx(visibleRows.length > 0 && "mt-3 border-t border-line/70 pt-2.5")}>
                  <p className="mb-1 flex items-center justify-between px-3 text-xs font-semibold tracking-wide text-muted uppercase">
                    <span>People you follow</span>
                    <span className="num font-normal">{visibleFollowing.length}</span>
                  </p>
                  <ul className="space-y-0.5">
                    {visibleFollowing.map((f) => {
                      const on = f.person.id === open;
                      return (
                        <li key={f.person.id}>
                          <Link
                            href={`/messages/${f.person.id}`}
                            aria-current={on ? "page" : undefined}
                            className={cx(
                              "group flex items-center gap-3 rounded-2xl px-3 py-2 transition-all duration-150 active:scale-[0.99]",
                              on ? "bg-brand-soft shadow-2xs ring-1 ring-brand/20" : "hover:bg-sunken/70",
                            )}
                          >
                            <span className="relative shrink-0">
                              <Avatar name={f.person.name} photo={f.person.photo} className="size-10 text-sm transition-transform duration-150 group-hover:scale-[1.03]" />
                              <PresenceDot online={f.online} className="absolute -right-0.5 -bottom-0.5 size-3" />
                            </span>
                            <span className="min-w-0 flex-1 leading-snug">
                              <span className="flex items-center gap-1.5">
                                <span className={cx("truncate text-[0.9375rem]", on ? "font-semibold text-ink" : "font-medium")}>{f.person.name}</span>
                                {roleOf(f.person)}
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-muted">
                                {f.canChat ? "Start a private chat" : "Waiting for follow back"}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="grid flex-1 place-items-center p-6 text-center">
              <div>
                <p className="font-semibold">No matching chats</p>
                <p className="mt-1 text-sm text-muted">Try a different filter or clear your search.</p>
                <Button size="sm" variant="secondary" className="mt-3" onClick={() => { setFilter("all"); setSearch(""); }}>
                  Reset filters
                </Button>
              </div>
            </div>
          )
        ) : (
          <div className="grid flex-1 place-items-center p-6 text-center">
            <div>
              <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
                <MessageCircle className="size-6" aria-hidden />
              </div>
              <p className="font-semibold">No chats yet</p>
              <p className="mx-auto mt-1 mb-5 max-w-60 text-sm text-muted">{staff ? "Write to a student or a colleague." : "Write to a classmate or a teacher, or follow people in Community to see them here."} Only the two of you can read it.</p>
              <NewChat big following={following} />
            </div>
          </div>
        )}
      </section>

      {chat ? (
        <Thread key={`${chat.person.id}${chat.blocked}`} staff={staff} chat={chat} onRows={setRows} onFollowing={setFollowing} say={say} />
      ) : (
        <div className="hidden flex-1 place-items-center bg-sunken/25 p-8 text-center text-muted lg:grid">
          <div className="max-w-xs">
            <RoadArt name="bubble" className="mx-auto mb-3 size-24" />
            <p className="font-semibold text-ink">{hasAnyList ? "Select a conversation" : "Start a conversation"}</p>
            <p className="mt-1 text-sm text-muted">Pick a chat or someone you follow on the left, or press the plus to message {staff ? "a student, a colleague" : "a classmate, teacher"}, or Aethria.</p>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
              <Lock className="size-3.5 text-brand-strong" aria-hidden />
              <span>Private chats · Auto-deletes after {CHAT_TTL_HOURS} hrs</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function Thread({ chat, onRows, onFollowing, say, staff }: { staff: boolean; say: string; chat: ChatView; onRows: (r: ChatRow[]) => void; onFollowing: (f: FollowingContact[]) => void }) {
  const { person } = chat, name = first(person.name), router = useRouter(), following = useAction();
  const [messages, setMessages] = useState(chat.messages), [more, setMore] = useState(chat.more), [info, setInfo] = useState(chat), [sending, setSending] = useState<{ key: number; text: string; photo?: Photo | null }[]>([]), [loading, setLoading] = useState(false), [lost, setLost] = useState(false), [picked, setPicked] = useState<MessageView | null>(null), [looking, setLooking] = useState<PhotoView | null>(null);
  const [scrolledUp, setScrolledUp] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef(messages.at(-1)?.id), active = useRef(0), key = useRef(0), version = useRef(chat.v), known = useRef(new Set(messages.map((m) => m.id)));

  const take = useCallback((v: ChatView) => {
    // The last few come again with every answer, so only the ones this screen hasn't had count as news.
    const fresh = v.messages.filter((m) => !known.current.has(m.id));
    version.current = v.v; setInfo(v);
    if (fresh.length) { active.current = Date.now(); for (const m of fresh) known.current.add(m.id); latest.current = [latest.current ?? "", ...fresh.map((m) => m.id)].sort().at(-1); }
    if (fresh.length || v.gone.length) setMessages((now) => {
      const next = [...now, ...fresh].filter((m) => !v.gone.includes(m.id));
      return next.length === now.length && !fresh.length ? now : next.sort((a, b) => (a.at === b.at ? (a.id < b.id ? -1 : 1) : a.at < b.at ? -1 : 1));
    });
    if (fresh.some((m) => !m.mine)) void readChat({ id: v.person.id, quiet: true });
  }, []);

  useEffect(() => {
    active.current = Date.now(); void readChat({ id: person.id });
    let n = 0, asked = Date.now(), timer: ReturnType<typeof setTimeout>, stopped = false;
    const look = async () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const full = n++ % FULL_EVERY === 0, people = full && Date.now() - asked >= PEOPLE_MS; if (people) asked = Date.now();
      try {
        const r = await fetch(`/api/messages?${new URLSearchParams({ with: person.id, ...(latest.current && { after: latest.current }), ...(full ? { list: "1", ...(people && { people: "1" }) } : { v: version.current }) })}`);
        if (r.status === 401) return router.refresh();
        if (!r.ok) throw new Error();
        const got = (await r.json()) as { chat: ChatView | null; rows: ChatRow[] | null; following?: FollowingContact[] | null };
        if (stopped) return;
        setLost(false); if (got.chat) take(got.chat); if (got.rows) onRows(got.rows); if (got.following) onFollowing(got.following);
      } catch { if (!stopped) setLost(true); }
      if (!stopped) timer = setTimeout(look, pace(Date.now() - active.current));
    };
    const back = () => { if (!document.hidden) { active.current = Date.now(); void look(); } };
    timer = setTimeout(look, 2_000); document.addEventListener("visibilitychange", back);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener("visibilitychange", back); };
  }, [person.id, onRows, onFollowing, router, take]);

  // New messages keep the end in view, unless the reader has gone up to read something older.
  const last = messages.at(-1)?.id, away = useRef(false);
  useEffect(() => { const b = box.current; if (b && !away.current) b.scrollTop = b.scrollHeight; }, [last, sending.length]);

  const scrollToLatest = () => {
    const b = box.current;
    if (!b) return;
    away.current = false;
    setScrolledUp(false);
    b.scrollTo({ top: b.scrollHeight, behavior: "smooth" });
  };

  // Aethria needs a few seconds to think. If nothing comes, the dots stop instead of promising for ever.
  const waiting = chat.ai && !info.shut && !sending.length && messages.at(-1)?.mine ? messages.at(-1)!.id : "", [tired, setTired] = useState("");
  useEffect(() => { if (!waiting) return; const t = setTimeout(() => setTired(waiting), 45_000); return () => clearTimeout(t); }, [waiting]);

  async function older() {
    const b = box.current!, from = b.scrollHeight - b.scrollTop; setLoading(true);
    try {
      const r = await fetch(`/api/messages?${new URLSearchParams({ with: person.id, before: messages[0]!.id })}`);
      if (!r.ok) throw new Error();
      const { chat: v } = (await r.json()) as { chat: ChatView };
      for (const m of v.messages) known.current.add(m.id);
      setMessages((now) => [...v.messages, ...now]); setMore(v.more);
      requestAnimationFrame(() => { b.scrollTop = b.scrollHeight - from; });
    } catch { toast.error("Couldn’t load older messages. Try again."); }
    setLoading(false);
  }
  /** Answers false when it didn't go, so the words can go back in the box. */
  async function send(said: string, photo?: Photo | null, mentions: Mention[] = []): Promise<boolean> {
    const text = said.trim(); if (!text && !photo) return true;
    const mine = { key: ++key.current, text, photo }; away.current = false; setScrolledUp(false);
    setSending((s) => [...s, mine]);
    const r = await sendMessage({ id: person.id, text, mentions, ...(photo && { image: { data: photo.data, width: photo.width, height: photo.height } }), after: latest.current }).catch((e: unknown) => (isOldPage(e) ? failed(e) : { ok: false as const, message: "Couldn’t send that. Check your connection and try again." }));
    setSending((s) => s.filter((x) => x.key !== mine.key));
    if (r.ok) { if (r.data) take(r.data); if (!chat.ai && callsAethria(text)) void asked({ where: "chat", id: person.id }); } else toast.error(r.message);
    return r.ok;
  }

  return (
    <section aria-label={`Chat with ${person.name}`} className="relative flex min-w-0 flex-1 flex-col bg-sunken/20">
      <header className="z-10 flex items-center gap-3 border-b border-line bg-surface/95 py-2.5 pr-3 pl-4 backdrop-blur-sm lg:pl-5">
        <span className="relative shrink-0">
          <AvatarZoom
            name={person.name}
            photo={person.photo}
            className="size-10 text-sm"
            ringClassName={`block rounded-full ${chat.ai ? AETHRIA_RING : roleRing(person.role)} p-[2px] [&>span]:border-2 [&>span]:border-surface`}
          />
          <PresenceDot online={info.online} className="pointer-events-none absolute -right-0.5 -bottom-0.5 size-3.5" />
        </span>
        <Link href={`/community/people/${person.id}`} className="tap group flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold transition-colors group-hover:text-brand-strong">{person.name}</span>
            {roleOf(person)}
          </span>
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <span aria-hidden className={cx("size-1.5 rounded-full", info.online ? "bg-emerald-500" : "bg-slate-400/70")} />
            <span>{info.online ? "Online" : "Offline"}</span>
          </span>
        </Link>
        <span className="hidden items-center gap-1.5 rounded-full border border-line bg-sunken/70 px-2.5 py-1 text-xs font-medium text-muted sm:inline-flex" title={chat.ai ? `Private chat with Aethria — history auto-deletes after ${CHAT_TTL_HOURS} hours` : `Private chat — only you and ${name} can read this. Messages auto-delete after ${CHAT_TTL_HOURS} hours.`}>
          <Lock className="size-3 text-brand-strong" aria-hidden />
          <span>Private</span>
          <span aria-hidden className="text-line-strong">·</span>
          <Clock className="size-3 text-brand-strong" aria-hidden />
          <span>{CHAT_TTL_HOURS}h</span>
        </span>
        <Modal title={person.name} trigger={<button aria-label="Chat options" className={round}><MoreHorizontal className="size-5" /></button>}>
          {(close) => (
            <div className="space-y-5">
              <p className="text-muted">{chat.ai ? `Aethria is an AI, not a person, and it can be wrong. What you write here, and photos you send, go to an AI service so that it can answer. Staff see a message only if you report it. Chat history auto-deletes after ${CHAT_TTL_HOURS} hours.` : <>Only you and {name} can read this chat. An AI service checks photos for safety before they’re sent. Staff see a message only if one of you reports it. Chat history auto-deletes after {CHAT_TTL_HOURS} hours for both of you.{staff && " With AI message on, what you write goes to an AI service first."}</>}</p>
              <div className="flex flex-wrap gap-2">
                <BlockButton id={person.id} name={person.name} on={info.blocked} />
                <ActionButton variant="danger" goTo="/messages" confirm={{ title: "Delete this chat?", body: `It’s emptied for you. ${name} still has their copy.`, cta: "Delete for me" }} action={clearChat.bind(null, { id: person.id })}>Delete chat</ActionButton>
                <Button variant="secondary" onClick={close}>Close</Button>
              </div>
            </div>
          )}
        </Modal>
      </header>

      <div
        ref={box}
        onScroll={(e) => {
          const b = e.currentTarget;
          const up = b.scrollHeight - b.scrollTop - b.clientHeight > 140;
          away.current = up;
          setScrolledUp(up);
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 lg:px-6"
      >
        {more && <div className="mb-4 text-center"><Button variant="secondary" size="sm" disabled={loading} onClick={() => void older()}>{loading ? "Loading…" : "Load older messages"}</Button></div>}
        {!more && messages.length > 0 && (
          <div className="mb-5 flex justify-center">
            <p className="inline-flex max-w-md items-center gap-1.5 rounded-full border border-line/80 bg-surface/90 px-3.5 py-1.5 text-center text-xs text-muted shadow-2xs">
              <Clock className="size-3.5 shrink-0 text-brand-strong" aria-hidden />
              <span>{chat.ai ? `Private chat with Aethria — not public. History auto-deletes after ${CHAT_TTL_HOURS} hours.` : `Private chat — not public. Only you and ${name} can see it, and messages auto-delete after ${CHAT_TTL_HOURS} hours.`}</span>
            </p>
          </div>
        )}
        {!messages.length && !sending.length && (
          <div className="grid h-full place-items-center text-center">
            <div className="max-w-sm rounded-3xl border border-line bg-surface p-6 shadow-xs">
              <div className="flex justify-center">
                {chat.ai ? <AethriaMascot className="size-24" /> : (
                  <span className="relative inline-block">
                    <AvatarZoom
                      name={person.name}
                      photo={person.photo}
                      className="size-16 text-xl"
                      ringClassName={`block rounded-full ${roleRing(person.role)} p-[3px] [&>span]:border-3 [&>span]:border-surface`}
                    />
                    <PresenceDot online={info.online} className="pointer-events-none absolute right-0.5 bottom-0.5 size-4" />
                  </span>
                )}
              </div>
              <p className="mt-4 text-lg font-semibold">{info.follow ? "Follow each other to chat" : `Say hello to ${name}`}</p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-sunken px-3 py-1 text-xs font-medium text-muted">
                <Clock className="size-3.5 text-brand-strong" aria-hidden />
                <span>Private · Auto-deletes after {CHAT_TTL_HOURS} hrs</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                {info.follow
                  ? "Students can write to each other when both follow. That way nobody gets messages from people they don’t know."
                  : chat.ai
                    ? "An AI you can talk to about studies, work or anything on your mind. Leave out passwords and private numbers."
                    : `${staff ? "Ask how it’s going, or share something useful." : "Ask a doubt or plan something together."} Never send passwords, codes or bank details.`}
              </p>
              {!info.shut && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {HELLOS[staff ? (chat.ai ? "staffToAi" : "staff") : "student"].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void send(q)}
                      className="cursor-pointer rounded-full border border-line bg-sunken/70 px-3 py-1.5 text-xs font-medium text-ink pointer-coarse:min-h-11 pointer-coarse:px-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-brand hover:bg-brand-soft hover:text-brand-strong active:scale-95"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        <ol aria-live="polite" className="space-y-1.5">
          {messages.map((m, i) => {
            const day = fmtDay(m.at);
            const showDay = i === 0 || fmtDay(messages[i - 1]!.at) !== day;
            return (
              <li key={m.id}>
                {showDay && (
                  <div className="my-4 flex justify-center">
                    <span className="rounded-full border border-line bg-surface/90 px-3 py-1 text-xs font-medium text-muted shadow-2xs">{day}</span>
                  </div>
                )}
                <Bubble m={m} by={m.mine ? "you" : m.guest ? "Aethria" : name} onPick={setPicked} onLook={setLooking} />
              </li>
            );
          })}
          {sending.map((s) => (
            <li key={s.key} className="flex animate-[pop_180ms_ease-out] justify-end pr-11">
              <div className="max-w-[80%] overflow-hidden rounded-2xl rounded-br-md bg-brand text-on-brand opacity-75 shadow-xs">
                {s.photo && <Shot src={s.photo.url} image={s.photo} alt="The photo you are sending" />}
                <p className="flow-root px-4 py-2.5 break-words whitespace-pre-line">{s.text}<span className="float-right mt-2 ml-3 text-[0.68rem] leading-none text-on-brand/80">{s.photo ? "Checking and sending…" : "Sending…"}</span></p>
              </div>
            </li>
          ))}
          {waiting && waiting !== tired && (
            <li className="flex animate-[pop_200ms_ease-out] items-end gap-2">
              <AethriaMini className="size-9" />
              <span className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3.5 shadow-2xs">
                <span className="sr-only">Aethria is writing</span>
                {[0, 1, 2].map((i) => <span key={i} aria-hidden className="size-2 animate-[pulse-dot_1.2s_infinite] rounded-full bg-brand/70" style={{ animationDelay: `${i * 180}ms` }} />)}
              </span>
            </li>
          )}
        </ol>
      </div>

      {/* Floating Jump-to-Latest Button */}
      {scrolledUp && (
        <button
          type="button"
          onClick={scrollToLatest}
          aria-label="Jump to latest messages"
          className="absolute right-5 bottom-22 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:border-brand hover:text-brand-strong active:scale-95"
        >
          <ArrowDown className="size-3.5" aria-hidden />
          <span>Latest</span>
        </button>
      )}

      {info.asking && !info.shut && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3 lg:px-5">
          <p className="min-w-0 flex-1 text-sm">{name} wants to talk to you. Answer if you’d like to.</p>
          <BlockButton id={person.id} name={person.name} on={false} />
        </div>
      )}

      {info.shut ? (
        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line bg-surface px-4 py-4 text-sm text-muted">
          <p>{info.shut}</p>
          {info.blocked && <BlockButton id={person.id} name={person.name} on />}
          {info.follow && !info.follow.mine && (
            <Button size="sm" disabled={following.pending} onClick={() => following.run(() => follow({ id: person.id, on: true }), () => { active.current = Date.now(); setInfo((i) => ({ ...i, follow: i.follow?.theirs ? null : { mine: true, theirs: false }, shut: i.follow?.theirs ? "" : `You can chat as soon as ${name} follows you back.` })); })}>
              {info.follow.theirs ? "Follow back" : `Follow ${name}`}
            </Button>
          )}
        </div>
      ) : (
        <Composer name={name} lost={lost} send={send} say={say} canTidy={staff && !chat.ai} ai={chat.ai} />
      )}
      <Options m={picked} name={picked?.guest ? "Aethria" : name} close={() => setPicked(null)} onGone={(id) => setMessages((x) => x.filter((y) => y.id !== id))} />
      <Modal wide title="Photo" open={Boolean(looking)} onOpenChange={(on) => { if (!on) setLooking(null); }}>
        {looking && <img src={photoAt(looking)} alt="The photo, larger" width={looking.width} height={looking.height} className="mx-auto max-h-[70dvh] w-auto rounded-xl object-contain" />}
      </Modal>
    </section>
  );
}

/* Whether AI writes a staff member's messages neatly, remembered on this device. */
const TIDY = "ai-message", tidyListeners = new Set<() => void>();
const onTidy = (f: () => void) => { tidyListeners.add(f); return () => { tidyListeners.delete(f); }; };
const tidyOn = () => { try { return localStorage.getItem(TIDY) === "1"; } catch { return false; } };
const setTidy = (on: boolean) => { try { localStorage.setItem(TIDY, on ? "1" : "0"); } catch { /* A private window forgets it. */ } tidyListeners.forEach((f) => f()); };
/** "Ok sir" needs nobody to improve it. */
const worthTidying = (text: string) => text.trim().split(/\s+/).length > 2;

const photoAt = (image: PhotoView) => `/api/messages/photo/${image.id}`;
/** A photo in a bubble. It takes its full place before it has loaded, so the chat doesn't jump. */
function Shot({ src, image, alt }: { src: string; image: { width: number; height: number }; alt: string }) {
  // Tall screenshots are cut to a sensible height here. A tap shows all of it.
  return <img src={src} alt={alt} width={image.width} height={image.height} loading="lazy" decoding="async" style={{ aspectRatio: `${image.width} / ${Math.min(image.height, Math.round(image.width * 1.25))}` }} className="block h-auto w-72 max-w-full bg-sunken object-cover object-top" />;
}

/** The box you write in. It keeps its own words, so typing never draws the conversation above it again. */
function Composer({ name, lost, send, say, canTidy, ai: toAi }: { /** The one who reads it is an AI. */ ai: boolean; /** Staff may have AI write it neatly first. */ canTidy: boolean; say: string; name: string; lost: boolean; send: (text: string, photo?: Photo | null, mentions?: Mention[]) => Promise<boolean> }) {
  const [draft, setDraft] = useState(say), [emojiOpen, setEmojiOpen] = useState(false), [emojiTab, setEmojiTab] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null), names = useRef<Mention[]>([]), emojiRef = useRef<HTMLDivElement>(null);
  const wanted = useSyncExternalStore(onTidy, tidyOn, () => false), ai = canTidy && wanted;
  // `ready` is a message that has been through the AI, so the next Send really sends it. `own` is what the person typed.
  const [busy, setBusy] = useState(false), [ready, setReady] = useState(false), [own, setOwn] = useState(""), [gone, setGone] = useState(0);
  const [photo, setPhoto] = useState<Photo | null>(null), [opening, setOpening] = useState(false), picker = useRef<HTMLInputElement>(null);
  const add = async (file: File | undefined) => {
    if (!file) return;
    setOpening(true);
    try { setPhoto(await shrink(file)); inputRef.current?.focus(); } catch { toast.error("That photo couldn’t be opened. Try a JPEG or PNG."); }
    setOpening(false);
  };
  const change = (text: string) => { setDraft(text); if (!text.trim()) { setReady(false); setOwn(""); } };
  const go = async () => {
    const text = draft; if ((!text.trim() && !photo) || busy || opening) return;
    setEmojiOpen(false);
    if (ai && !ready && worthTidying(text)) {
      setBusy(true);
      const r = await tidy({ text }).catch((e: unknown) => (isOldPage(e) ? failed(e) : { ok: false as const, message: "Couldn’t reach the AI. Your own words are still here." }));
      setBusy(false); setReady(true); inputRef.current?.focus();
      if (!r.ok) toast.error(r.message); else if (r.data) { setOwn(text); setDraft(r.data); }
      return;
    }
    const was = ready; setGone((n) => n + 1); setDraft(""); setReady(false); setOwn(""); setPhoto(null);
    if (!(await send(text, photo, namedIn(text, names.current)))) { setDraft((d) => d || text); setPhoto((p) => p ?? photo); setReady(was); }
  };

  // Close emoji popover on outside click or Escape
  useEffect(() => {
    if (!emojiOpen) return;
    const onDown = (e: MouseEvent) => { if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) setEmojiOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setEmojiOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [emojiOpen]);

  const insertEmoji = (emoji: string) => {
    const el = inputRef.current;
    if (!el) { setDraft((d) => (d + emoji).slice(0, 1000)); return; }
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const next = (draft.slice(0, start) + emoji + draft.slice(end)).slice(0, 1000);
    setDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = Math.min(next.length, start + emoji.length);
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <form className="relative border-t border-line bg-surface p-3 lg:px-4" onSubmit={(e) => { e.preventDefault(); void go(); }}>
      {lost && <p role="status" className="mb-2 px-1 text-xs font-medium text-warn">Connection lost. Trying again by itself.</p>}

      {/* Floating Emoji Picker Popover */}
      {emojiOpen && (
        <div ref={emojiRef} role="dialog" aria-label="Choose an emoji" className="absolute bottom-full left-3 z-20 mb-2 w-72 animate-[pop_160ms_ease-out] rounded-2xl border border-line bg-surface p-3 shadow-xl sm:w-80">
          <div className="mb-2.5 flex items-center justify-between gap-1 border-b border-line pb-2">
            <div className="flex gap-1">
              {EMOJI_GROUPS.map((g, idx) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => setEmojiTab(idx)}
                  className={cx(
                    "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors",
                    emojiTab === idx ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken hover:text-ink",
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <button type="button" aria-label="Close emoji picker" onClick={() => setEmojiOpen(false)} className="grid size-6 cursor-pointer place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink">
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {EMOJI_GROUPS[emojiTab]!.items.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => insertEmoji(emoji)}
                className="grid size-9 cursor-pointer place-items-center rounded-xl text-xl transition-transform duration-120 hover:scale-125 hover:bg-sunken active:scale-95"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {canTidy && (
        <div className="mb-2 flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1">
          <button type="button" role="switch" aria-checked={ai} disabled={busy} onClick={() => { setTidy(!ai); setReady(false); setOwn(""); inputRef.current?.focus(); }} className={cx("inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors", ai ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-muted hover:bg-sunken hover:text-ink")}>
            <Sparkle filled={ai} className="size-4" aria-hidden />AI message
            <span aria-hidden className={cx("relative h-4.5 w-8 rounded-full transition-colors", ai ? "bg-brand" : "bg-line-strong")}><span className={cx("absolute top-0.5 left-0.5 size-3.5 rounded-full bg-white transition-transform", ai && "translate-x-3.5")} /></span>
          </button>
          {ai && <p role="status" className="min-w-0 flex-1 text-sm text-muted">{busy ? "Writing it neatly…" : own ? "Read it, then press Send." : ready ? "Press Send to send it as it is." : "Type it roughly. You see the neat version before it goes."}</p>}
          {ai && own && !busy && <button type="button" onClick={() => { setDraft(own); setOwn(""); inputRef.current?.focus(); }} className="min-h-9 cursor-pointer rounded-lg px-2 text-sm font-medium text-brand-strong hover:underline">Use my words</button>}
        </div>
      )}

      {photo && (
        <div className="mb-2 flex animate-[pop_160ms_ease-out] items-center gap-3 rounded-2xl border border-line bg-bg p-2">
          <img src={photo.url} alt="The photo you picked" className="size-16 shrink-0 rounded-xl object-cover" />
          <p className="min-w-0 flex-1 text-sm text-muted">{toAi ? "Aethria is an AI. It looks at this photo to answer you." : `Only ${name} will see it. AI checks that it’s safe before it goes.`}</p>
          <button type="button" aria-label="Remove photo" onClick={() => { setPhoto(null); inputRef.current?.focus(); }} className={cx(round, "size-11!")}><X className="size-5" aria-hidden /></button>
        </div>
      )}

      <div className="flex items-end gap-2 rounded-2xl border border-line bg-bg px-2 py-1.5 transition-all focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
        <button
          type="button"
          aria-label="Add emoji"
          aria-expanded={emojiOpen}
          onClick={() => setEmojiOpen((v) => !v)}
          className={cx(
            "grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl text-muted transition-colors hover:bg-sunken hover:text-ink active:scale-95",
            emojiOpen && "bg-brand-soft",
          )}
          title="Emoji"
        >
          <Smile className="size-5" aria-hidden />
        </button>
        <input ref={picker} type="file" accept="image/*" className="hidden" aria-label="Choose a photo" onChange={(e) => { void add(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" aria-label="Add a photo" title="Photo" disabled={opening || busy} onClick={() => picker.current?.click()} className="-ml-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl text-muted transition-colors hover:bg-sunken hover:text-ink active:scale-95 disabled:opacity-55">
          <ImagePlus className={cx("size-5", opening && "animate-pulse")} aria-hidden />
        </button>
        <MentionBox
          ref={inputRef}
          onName={(m) => { names.current = addName(names.current, m); }}
          quiet={toAi}
          aria-label={`Message to ${name}`}
          rows={1}
          value={draft}
          maxLength={1000}
          readOnly={busy}
          onText={change}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); void go(); } }}
          onPaste={(e) => { const img = [...e.clipboardData.files].find((f) => f.type.startsWith("image/")); if (img && !e.clipboardData.getData("text/plain")) { e.preventDefault(); void add(img); } }}
          placeholder={photo ? "Say something about it…" : `Message ${name}…`}
          className="max-h-36 min-h-9 resize-none bg-transparent py-1.5 text-[0.95rem] leading-snug outline-none [field-sizing:content] placeholder:text-muted"
        />
        {draft.length > 800 && <span className="num self-center text-xs text-muted">{1000 - draft.length}</span>}
        <Button
          type="submit"
          aria-label={ai && !ready && worthTidying(draft) ? "Write it neatly" : "Send"}
          disabled={(!draft.trim() && !photo) || busy || opening}
          className="size-9! shrink-0 overflow-hidden rounded-xl! px-0! transition-transform duration-150 active:scale-90 enabled:hover:scale-105"
        >
          {ai && !ready && worthTidying(draft) ? <Sparkle className={cx("size-4!", busy && "animate-pulse")} aria-hidden /> : <Send key={gone} className={cx("size-4!", gone > 0 && "plane")} aria-hidden />}
        </Button>
      </div>
    </form>
  );
}

const Bubble = memo(function Bubble({ m, by, onPick, onLook }: { m: MessageView; by: string; onPick: (m: MessageView) => void; onLook: (image: PhotoView) => void }) {
  return (
    <div className={cx("group flex animate-[pop_200ms_ease-out] items-center gap-1", m.mine && "flex-row-reverse")}>
      <div className={cx("max-w-[80%] overflow-hidden rounded-2xl text-[0.95rem] leading-relaxed", m.mine ? "rounded-br-md bg-brand text-on-brand [&_a]:text-on-brand [&_a]:[--tint:rgb(255_255_255/0.2)]" : m.guest ? "rounded-bl-md bg-brand-soft text-ink" : "rounded-bl-md border border-line/80 bg-surface text-ink")}>
        {m.image && <button type="button" aria-label={`Open the photo from ${by}`} onClick={() => onLook(m.image!)} className="block w-full cursor-zoom-in"><Shot src={photoAt(m.image)} image={m.image} alt={`Photo from ${by}`} /></button>}
        <p className="flow-root px-4 py-2.5 break-words whitespace-pre-line">
        {m.guest && <span className="mb-0.5 flex items-center gap-2 text-sm font-semibold">Aethria<AethriaBadge size="sm" /></span>}
        {m.text && <RichInline text={m.text} mentions={m.mentions} />}
        <span className={cx("num float-right ml-3 inline-flex items-center gap-0.5 text-[0.7rem] leading-none whitespace-nowrap", m.text && "mt-2", m.mine ? "text-on-brand/80" : "text-muted")}>{fmtTimeShort(m.at)}{m.mine && <Check className="size-3" aria-hidden />}</span>
        </p>
      </div>
      <button type="button" aria-label="Message options" aria-haspopup="dialog" onClick={() => onPick(m)} className={cx(round, "size-9! transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-fine:opacity-0")}><MoreHorizontal className="size-4.5" /></button>
    </div>
  );
});
/** One window for whichever message was picked, instead of one waiting behind every bubble. */
function Options({ m, name, close, onGone }: { m: MessageView | null; name: string; close: () => void; onGone: (id: string) => void }) {
  const { pending, run } = useAction();
  return (
    <Modal title={m?.mine ? "Your message" : `Message from ${name}`} open={Boolean(m)} onOpenChange={(on) => { if (!on) close(); }}>
      {m && (m.mine ? <button className={cx(item, "text-danger")} disabled={pending} onClick={() => run(() => takeBack({ id: m.id }), () => { close(); onGone(m.id); })}><Trash2 aria-hidden />Delete for both of you</button>
        : <><button className={item} disabled={pending} onClick={() => run(() => reportMessage({ id: m.id }), close)}><Flag aria-hidden />Report to a teacher</button><p className="mt-2 px-3 text-sm text-muted">Staff get a copy of this message and the five before it. {name} isn’t told.</p></>)}
    </Modal>
  );
}

function NewChat({ big, following = [] }: { big?: boolean; following?: FollowingContact[] }) {
  const [words, setWords] = useState(""), [found, setFound] = useState<{ words: string; people: Person[] } | null>(null), q = words.trim();
  useEffect(() => {
    if (q.length < 2) return;
    let old = false;
    const t = setTimeout(async () => { const r = await searchPeople({ words: q }).catch(() => null); if (old) return; if (r?.ok) setFound({ words: q, people: r.data ?? [] }); else toast.error(r?.message ?? "Couldn’t search just now. Try again."); }, 300);
    return () => { old = true; clearTimeout(t); };
  }, [q]);
  const shown = q.length >= 2 && found ? found.people : [];
  return (
    <Modal title="New private message" trigger={big ? <Button><Plus aria-hidden />New message</Button> : <button aria-label="New message" title="New message" className={round}><Plus className="size-5.5" /></button>}>{(close) => <>
      <Field label="Who do you want to write to?"><input className="field" autoFocus autoComplete="off" value={words} maxLength={60} onChange={(e) => setWords(e.target.value)} placeholder="Type a name" /></Field>
      {q.length < 2 && following.length > 0 ? (
        <div className="mt-4">
          <p className="mb-1.5 px-2 text-xs font-semibold tracking-wide text-muted uppercase">People you follow</p>
          <ul className="max-h-64 space-y-0.5 overflow-y-auto">
            {following.map((f) => (
              <li key={f.person.id}>
                <Link href={`/messages/${f.person.id}`} onClick={close} className="flex min-h-14 items-center gap-3 rounded-xl px-2 transition-colors hover:bg-sunken">
                  <span className="relative shrink-0">
                    <Avatar name={f.person.name} photo={f.person.photo} className="size-10 text-sm" />
                    <PresenceDot online={f.online} className="absolute -right-0.5 -bottom-0.5 size-3" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5"><span className="truncate font-medium">{f.person.name}</span>{roleOf(f.person)}</span>
                    <span className="block truncate text-xs text-muted">{f.canChat ? "Start a private chat" : "Waiting for follow back"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul aria-live="polite" className="mt-4 min-h-40 space-y-0.5">{shown.map((p) => <li key={p.id}><Link href={`/messages/${p.id}`} onClick={close} className="flex min-h-14 items-center gap-3 rounded-xl px-2 transition-colors hover:bg-sunken"><Avatar name={p.name} photo={p.photo} className="size-10 text-sm" /><span className="truncate font-medium">{p.name}</span>{roleOf(p)}</Link></li>)}
          {q.length >= 2 && found?.words === q && !shown.length && <li className="px-2 text-muted">Nobody by that name. Check the spelling.</li>}</ul>
      )}</>}</Modal>
  );
}
const Blocked = ({ people }: { people: Person[] }) => (
  <Modal title="People you blocked" trigger={<button aria-label="People you blocked" title="People you blocked" className={round}><ShieldCheck className="size-5" /></button>}><ul className="space-y-3">{people.map((p) => <li key={p.id} className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} className="size-10 text-sm" /><span className="min-w-0 flex-1 truncate font-medium">{p.name}</span><BlockButton id={p.id} name={p.name} on /></li>)}</ul></Modal>
);
