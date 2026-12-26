"use client";
import dynamic from "next/dynamic";
import { useRef, useState, type RefObject } from "react";
import { dayKey } from "@/lib/format";
import { mayNudge, NOT_YET, nudged, type Nudged } from "@/lib/nudge";
import { likePost } from "@/server/actions/community";
import type { PostView } from "@/server/community";
import { isBusy } from "./aethria-home";

/** Fetched only when she is really about to come. */
const LikeNudge = dynamic(() => import("./like-nudge"), { ssr: false });
const KEY = "aethria-nudge";
export const recallNudge = (): Nudged => { try { return { ...NOT_YET, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Nudged>) }; } catch { return NOT_YET; } };
export const rememberNudge = (m: Nudged) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* It forgets, that is all. */ } };

/** The heart has its own moment first. */
const HEART_MS = 700;
/** From the bottom of a post to the top of its buttons, in the feed and on the post's own page. */
const FEET = { feed: 92, page: 52 };
/** Room for her and her bubble between the bar at the top and the like button, and the button itself on the screen. */
const fits = (el: HTMLElement | null, feet: number) => { if (!el) return false; const y = el.getBoundingClientRect().bottom - feet; return y > 240 && y < innerHeight - 40; };

/** Likes a post, and now and then lets Aethria ask for a comment as well. The server says whether that makes sense: not on their own post, not after they have written there, and not when they can't. */
export function useLikeNudge(post: PostView, whole: boolean, card: RefObject<HTMLDivElement | null>) {
  const liked = useRef(post.liked), [out, setOut] = useState<{ ji: string; n: number } | null>(null), [written, setWritten] = useState(0);
  const save = async (on: boolean) => {
    liked.current = on; if (!on) setOut(null);
    const from = Date.now(), ask = on && !post.isOwn && Boolean(post.author.id) && mayNudge(recallNudge(), from, dayKey(new Date()));
    const r = await likePost({ id: post.id, on, ...(ask && { nudge: true }) }), ji = r.ok ? r.data?.ji : undefined;
    if (ji !== undefined) setTimeout(() => {
      const m = recallNudge(), today = dayKey(new Date());
      if (!liked.current || isBusy() || !fits(card.current, whole ? FEET.page : FEET.feed) || !mayNudge(m, Date.now(), today)) return;
      rememberNudge(nudged(m, Date.now(), today)); setOut({ ji, n: m.n });
    }, Math.max(0, HEART_MS - (Date.now() - from)));
    return r;
  };
  return { save, written, popup: out && <LikeNudge post={post} whole={whole} ji={out.ji} n={out.n} onWritten={() => setWritten((w) => w + 1)} onGone={() => setOut(null)} /> };
}
