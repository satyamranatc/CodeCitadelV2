"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { NEWS_KINDS, NEWS_TONE } from "@/lib/announcement";
import { newsLine, upTo10, type Bunch } from "@/lib/news-queue";
import type { ClassNewsItem } from "@/server/class-news";
import type { News } from "@/server/community";
import type { RollAsk } from "@/server/roll";
import { AskCard, saidNo } from "./battle-bits";
import { At, Heart, MessageCircle, Repeat, Smile, Sparkle, UsersRound, X } from "./icons";
import Link from "./link";
import { ping } from "./ping";
import { homeHas, RollCall } from "./roll-call";
import { Avatar, Badge, cx } from "./ui";
import { Words } from "./words";

const DID = {
  like: "liked your post",
  reply: "replied to your post",
  follow: "follows you now",
  repost: "reposted your post",
  react: "reacted to your comment",
  mention: "mentioned you",
  praise: "gave you a class shoutout",
  praise_like: "liked your class shoutout",
  praise_cheer: "praised your class shoutout",
};
const ICON = { react: Smile, mention: At, like: Heart, reply: MessageCircle, follow: UsersRound, repost: Repeat, praise: Sparkle, praise_like: Heart, praise_cheer: Sparkle };
/** An exam or a battle needs quiet, so nothing at all comes up there. */
const STILL = /^\/(attempts\/|problems\/battle)/;
/** Activity already shows what would slide in. Only a teacher taking attendance still comes up there. */
const READING = "/community/activity";
/** Quick enough that a battle invitation still has a minute left when it arrives. */
const EVERY = 30_000;
/** While a class of theirs is live. A teacher who asks who is here waits for the answer, and someone listening in the room may not have touched the page for long. */
const LIVE_EVERY = 15_000;
/** Otherwise a page left open on a desk asks less often, until somebody touches it again. */
const IDLE_MS = 3 * 60_000, IDLE_EVERY = 3 * 60_000, TOUCHES = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;

/** Under a card while others wait behind it: how many, and one tap to read all of them in one place. */
function Waiting({ close }: { close: () => void }) {
  const left = useSyncExternalStore(line.watch, line.left, () => 0);
  if (!left) return null;
  return <p className="flex items-center justify-between border-t border-line/70 pr-2 pl-4 text-sm text-muted"><span><span className="num">{upTo10(left)}</span> more</span><Link href="/community/activity" onClick={() => { line.clear(); close(); }} className="inline-flex min-h-11 items-center px-2 font-medium text-brand-strong hover:underline">See all</Link></p>;
}

/** Someone did something with what you shared: their face, their words, and one tap to answer. Several people who did the same share a card. */
export function NewsCard({ b: { n, people }, close }: { b: Bunch; close: () => void }) {
  const Icon = ICON[n.kind], others = people.length - 1, profileHref = `/community/people/${n.from.id}`, isPraise = n.kind === "praise" || n.kind === "praise_like" || n.kind === "praise_cheer", href = isPraise ? (n.post ? `/classes/${n.post}` : "/dashboard") : n.kind !== "follow" ? `/community/${n.post}` : others ? "/community/activity" : profileHref;
  const action = n.kind === "reply" && !n.mine ? "answered you" : n.kind === "follow" && others ? "follow you now" : DID[n.kind];
  return (
    <div className="relative w-full rounded-2xl border border-line bg-surface text-ink shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)] sm:w-92">
      <div className="group relative flex gap-3.5 rounded-2xl p-4 pr-12">
        <Link href={href} onClick={close} aria-label={`${n.from.name} ${action}`} className="absolute inset-0 z-0 rounded-2xl" />
        <Link href={profileHref} onClick={close} aria-label={`${n.from.name}'s profile`} className="relative z-10 shrink-0 self-start rounded-full transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><Avatar name={n.from.name} photo={n.from.photo} className="size-12 text-base" /><span className={cx("absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border-2 border-surface text-white", n.kind === "like" || n.kind === "praise_like" ? "bg-danger" : n.kind === "praise" || n.kind === "praise_cheer" ? "bg-amber-500" : "bg-[#4f46e5]")}><Icon filled className="size-3" aria-hidden /></span></Link>
        <span className="pointer-events-none relative min-w-0 flex-1">
          <span className="block leading-snug"><Link href={profileHref} onClick={close} className="pointer-events-auto relative z-10 font-semibold hover:text-brand-strong hover:underline">{n.from.name}</Link>{others > 0 && ` and ${upTo10(others)} ${others === 1 ? "other" : "others"}`} {action}</span>
          {n.text && <span className={cx("mt-1.5 block text-[0.9375rem] leading-snug", n.kind === "reply" || n.kind === "mention" || n.kind === "praise_cheer" ? "w-fit rounded-2xl rounded-tl-sm bg-brand-soft px-3 py-2" : "text-muted")}><span className="line-clamp-2 [overflow-wrap:anywhere]"><Words text={n.text} /></span></span>}
          {n.kind !== "like" && n.kind !== "repost" && n.kind !== "react" && n.kind !== "praise_like" && <span className="mt-2 block font-medium text-brand-strong group-hover:underline">{isPraise ? "Open shoutout" : n.kind === "mention" ? "Read it" : n.kind === "reply" ? (others ? "Read them" : "Reply") : others ? "See who" : "See profile"}</span>}
        </span>
      </div>
      <button aria-label="Close" onClick={close} className="absolute top-1.5 right-1.5 z-20 grid size-10 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-4.5" aria-hidden /></button>
      <Waiting close={close} />
    </div>
  );
}

/** A teacher wrote to the class: who, which class, and what kind it is. */
export function ClassCard({ n, close }: { n: ClassNewsItem; close: () => void }) {
  const router = useRouter(), href = `/classes/${n.classId}`;
  return (
    <div className="relative w-full rounded-2xl border border-line bg-surface text-ink shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)] sm:w-92">
      <Link href={href} onClick={() => { close(); if (location.pathname === href) router.refresh(); }} className="group flex gap-3.5 rounded-2xl p-4 pr-12">
        <Avatar name={n.from.name} photo={n.from.photo} className="size-12 shrink-0 text-base" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{n.className}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">{n.from.name}{n.kind && <Badge tone={NEWS_TONE[n.kind]}>{NEWS_KINDS[n.kind]}</Badge>}</span>
          <span className="mt-1.5 line-clamp-3 text-[0.9375rem] leading-snug [overflow-wrap:anywhere]"><Words text={n.text} /></span>
          <span className="mt-2 block font-medium text-brand-strong group-hover:underline">Open class</span>
        </span>
      </Link>
      <button aria-label="Close" onClick={close} className="absolute top-1.5 right-1.5 grid size-10 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-4.5" aria-hidden /></button>
      <Waiting close={close} />
    </div>
  );
}
/** Class news this browser has slid in already, so a reload doesn't show it again. It stays beside Classes until they open the class. */
const TOLD = "cc-class-told";
function untold(me: string, news: ClassNewsItem[]) {
  try {
    const saved = JSON.parse(localStorage.getItem(TOLD) ?? "null") as { me: string; ids: string[] } | null, ids = saved?.me === me ? saved.ids : [], fresh = news.filter((n) => !ids.includes(n.id));
    if (fresh.length) localStorage.setItem(TOLD, JSON.stringify({ me, ids: [...ids, ...fresh.map((n) => n.id)].slice(-60) }));
    return fresh;
  } catch { return []; }
}
const LOOKS = { position: "top-right", unstyled: true, className: "news-card", style: { background: "none", border: 0 } } as const;
/** The card that is up now. Shorter when others wait, and a moment between two, so one is gone before the next comes. */
let upNow: string | number = "", count = 0;
const line = newsLine((card, gone) => {
  import("sonner").then(({ toast }) => {
    const id = `news:${++count}`, close = () => toast.dismiss(id), after = () => { upNow = ""; setTimeout(gone, 350); }; upNow = id;
    toast.custom(() => ("lesson" in card ? <ClassCard n={card.lesson} close={close} /> : <NewsCard b={card} close={close} />), { ...LOOKS, id, duration: "lesson" in card ? 12_000 : line.left() ? 6000 : 9000, onAutoClose: after, onDismiss: after });
  }, gone);
});

/** What can't wait and is up now: a battle, or attendance. The rest of the line stands still until all of it has gone. */
const first = new Set<string>(), wait = (what: string, on: boolean) => { if (on) first.add(what); else first.delete(what); line.hold(first.size > 0); };

/** Said by a page that has just changed what is unread, so the menu is right at once. */
export const LOOK = "cc-look";

/** Asks now and then, only while someone is looking at the page, and slides in what is new. */
export function NewsCards({ me, onNews }: { me: string; onNews: (now: { unread?: number; mail?: number; classes?: number }) => void }) {
  const path = usePathname(), still = STILL.test(path), quiet = still || path.startsWith(READING), open = useRef<string[]>([]), [asks, setAsks] = useState<RollAsk[]>([]);
  const show = useEffectEvent(async (r: News) => {
    setAsks((old) => (old.length || r.roll?.asks.length ? r.roll?.asks ?? [] : old));
    onNews({ ...(r.unread !== null && { unread: r.unread }), ...(r.mail !== undefined && { mail: r.mail }), ...(r.classes && { classes: r.classes.unread }) });
    if (quiet) return;
    // One card for the classes, however many wait. The number beside Classes says the rest.
    const [lesson] = untold(me, r.classes?.news ?? []);
    const battles = (r.battles ?? []).filter((b) => !saidNo(b.id)), old = open.current.filter((id) => !battles.some((b) => b.id === id));
    // A battle can't wait. Everything else lets it go first.
    for (const b of battles) wait(b.id, true);
    // Attendance that came in the same answer goes first. Its card needs a moment to come up, and then it holds the line itself.
    if (r.news.length || lesson) setTimeout(() => line.add(r.news, lesson), r.roll?.asks.length ? 500 : 0);
    if (!battles.length && !old.length) return;
    const { toast } = await import("sonner");
    // Taken by somebody else, or taken back: the card goes too.
    for (const id of old) toast.dismiss(`battle:${id}`);
    if (battles.some((b) => !open.current.includes(b.id))) ping();
    open.current = battles.map((b) => b.id);
    const done = (id: string) => wait(id, false);
    for (const b of battles) toast.custom((id) => <AskCard ask={b} onDone={() => toast.dismiss(id)} className="w-full shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)] sm:w-92" />, { ...LOOKS, id: `battle:${b.id}`, duration: b.left, onAutoClose: () => done(b.id), onDismiss: () => done(b.id) });
  });
  useEffect(() => {
    // An exam or a battle has begun, or they opened Activity. What still waits is there.
    if (quiet) { line.clear(); if (upNow) void import("sonner").then(({ toast }) => toast.dismiss(upNow)); }
  }, [quiet]);
  useEffect(() => {
    if (still) return;
    let since = "", timer: ReturnType<typeof setTimeout>, over = false, last = 0, touched = Date.now(), live = false;
    const seen = new Set<string>();
    const look = async () => {
      clearTimeout(timer);
      if (!document.hidden) {
        last = Date.now();
        const r = await fetch(`/api/community/news${since ? `?since=${since}` : ""}`).catch(() => null);
        if (over) return;
        // Signed out: there is nobody to ask for any more.
        if (r?.status === 401 || r?.status === 403) return;
        if (r?.ok) { const d = (await r.json()) as News; if (over) return; since = d.at; live = d.roll?.live ?? false; const news = d.news.filter((n) => !seen.has(n.id)); news.forEach((n) => seen.add(n.id)); void show({ ...d, news }); }
      }
      timer = setTimeout(look, live ? LIVE_EVERY : Date.now() - touched > IDLE_MS ? IDLE_EVERY : EVERY);
    };
    const back = () => { if (!document.hidden && Date.now() - last > EVERY / 2) void look(); };
    const touch = () => { const slept = Date.now() - touched > IDLE_MS; touched = Date.now(); if (slept) back(); };
    // The site's worker has just had word of it, and says so.
    const heard = (e: MessageEvent) => { if (e.data === "look") void look(); }, worker = navigator.serviceWorker as ServiceWorkerContainer | undefined;
    // Someone who came by the notification about attendance shouldn't look for the card.
    timer = setTimeout(look, new URLSearchParams(location.search).has("attendance") ? 0 : homeHas() ? 1500 : 4000); document.addEventListener("visibilitychange", back); window.addEventListener(LOOK, look); worker?.addEventListener("message", heard);
    for (const t of TOUCHES) window.addEventListener(t, touch, { passive: true });
    return () => { over = true; clearTimeout(timer); document.removeEventListener("visibilitychange", back); window.removeEventListener(LOOK, look); worker?.removeEventListener("message", heard); for (const t of TOUCHES) window.removeEventListener(t, touch); };
  }, [still]);
  return still ? null : <RollCall asks={asks} refresh={() => window.dispatchEvent(new Event(LOOK))} onUp={(on) => wait("roll", on)} />;
}
