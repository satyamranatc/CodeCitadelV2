"use client";
import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import type { News, NewsItem } from "@/server/community";
import { AskCard, saidNo } from "./battle-bits";
import { Heart, MessageCircle, Repeat, UsersRound, X } from "./icons";
import Link from "./link";
import { ping } from "./ping";
import { Avatar, cx } from "./ui";

const DID = { like: "liked your post", reply: "replied to your post", follow: "follows you now", repost: "reposted your post" }, ICON = { like: Heart, reply: MessageCircle, follow: UsersRound, repost: Repeat };
/** Where nothing may slide in: an exam or a battle needs quiet, and Activity already shows it. */
const QUIET = /^\/(attempts\/|community\/activity|problems\/battle)/;
/** Quick enough that a battle invitation still has a minute left when it arrives. */
const EVERY = 30_000;
/** A page left open on a desk asks less often, until somebody touches it again. */
const IDLE_MS = 3 * 60_000, IDLE_EVERY = 3 * 60_000, TOUCHES = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;

/** Someone did something with what you shared: their face, their words, and one tap to answer. */
export function NewsCard({ n, close }: { n: NewsItem; close: () => void }) {
  const Icon = ICON[n.kind], href = n.kind === "follow" ? `/community/people/${n.from.id}` : `/community/${n.post}`;
  return (
    <div className="relative w-full rounded-2xl border border-line bg-surface text-ink shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)] sm:w-92">
      <Link href={href} onClick={close} className="group flex gap-3.5 rounded-2xl p-4 pr-12">
        <span className="relative shrink-0 self-start"><Avatar name={n.from.name} photo={n.from.photo} className="size-12 text-base" /><span className={cx("absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border-2 border-surface text-white", n.kind === "like" ? "bg-danger" : "bg-[#4f46e5]")}><Icon filled className="size-3" aria-hidden /></span></span>
        <span className="min-w-0 flex-1">
          <span className="block leading-snug"><strong className="font-semibold">{n.from.name}</strong> {n.kind === "reply" && !n.mine ? "answered you" : DID[n.kind]}</span>
          {n.text && <span className={cx("mt-1.5 block text-[0.9375rem] leading-snug", n.kind === "reply" ? "w-fit rounded-2xl rounded-tl-sm bg-brand-soft px-3 py-2" : "text-muted")}><span className="line-clamp-2 [overflow-wrap:anywhere]">{n.text}</span></span>}
          {n.kind !== "like" && n.kind !== "repost" && <span className="mt-2 block font-medium text-brand-strong group-hover:underline">{n.kind === "reply" ? "Reply" : "See profile"}</span>}
        </span>
      </Link>
      <button aria-label="Close" onClick={close} className="absolute top-1.5 right-1.5 grid size-10 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-4.5" aria-hidden /></button>
    </div>
  );
}

/** Asks now and then, only while someone is looking at the page, and slides in what is new. */
export function NewsCards({ onNews }: { onNews: (now: { unread?: number; mail?: number }) => void }) {
  const quiet = QUIET.test(usePathname()), open = useRef<string[]>([]);
  const show = useEffectEvent(async (r: News) => {
    onNews({ ...(r.unread !== null && { unread: r.unread }), ...(r.mail !== undefined && { mail: r.mail }) });
    const asks = (r.battles ?? []).filter((b) => !saidNo(b.id)), old = open.current.filter((id) => !asks.some((b) => b.id === id));
    if (!r.news.length && !asks.length && !old.length) return;
    const { toast } = await import("sonner");
    // Taken by somebody else, or taken back: the card goes too.
    for (const id of old) toast.dismiss(`battle:${id}`);
    if (asks.some((b) => !open.current.includes(b.id))) ping();
    open.current = asks.map((b) => b.id);
    for (const b of asks) toast.custom((id) => <AskCard ask={b} onDone={() => toast.dismiss(id)} className="w-full shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)] sm:w-92" />, { id: `battle:${b.id}`, duration: b.left, position: "top-right", unstyled: true, className: "news-card", style: { background: "none", border: 0 } });
    for (const n of r.news) toast.custom((id) => <NewsCard n={n} close={() => toast.dismiss(id)} />, { id: n.id, duration: 9000, position: "top-right", unstyled: true, className: "news-card", style: { background: "none", border: 0 } });
  });
  useEffect(() => {
    if (quiet) return;
    let since = "", timer: ReturnType<typeof setTimeout>, over = false, last = 0, touched = Date.now();
    const seen = new Set<string>();
    const look = async () => {
      clearTimeout(timer);
      if (!document.hidden) {
        last = Date.now();
        const r = await fetch(`/api/community/news${since ? `?since=${since}` : ""}`).catch(() => null);
        if (over) return;
        // Signed out: there is nobody to ask for any more.
        if (r?.status === 401 || r?.status === 403) return;
        if (r?.ok) { const d = (await r.json()) as News; if (over) return; since = d.at; const news = d.news.filter((n) => !seen.has(n.id)); news.forEach((n) => seen.add(n.id)); void show({ ...d, news }); }
      }
      timer = setTimeout(look, Date.now() - touched > IDLE_MS ? IDLE_EVERY : EVERY);
    };
    const back = () => { if (!document.hidden && Date.now() - last > EVERY / 2) void look(); };
    const touch = () => { const slept = Date.now() - touched > IDLE_MS; touched = Date.now(); if (slept) back(); };
    timer = setTimeout(look, 4000); document.addEventListener("visibilitychange", back);
    for (const t of TOUCHES) window.addEventListener(t, touch, { passive: true });
    return () => { over = true; clearTimeout(timer); document.removeEventListener("visibilitychange", back); for (const t of TOUCHES) window.removeEventListener(t, touch); };
  }, [quiet]);
  return null;
}
