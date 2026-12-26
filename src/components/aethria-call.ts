"use client";
import { useSyncExternalStore } from "react";
import type { ReplyView } from "@/server/community";

/** Somebody is calling Aethria with an @. She comes out when her name is there, thinks while the server writes her answer, and says when it stands. */
export interface Call { n: number; step: "heard" | "thinking" | "answered" | "late"; /** Where the answer is, when that isn't on the screen already. */ href?: string }
export interface Answered { answered: boolean; /** The comments that page shows, hers with them. */ replies?: ReplyView[] }

const EVERY = 2500, LONGEST = 50_000;
let call: Call | null = null, n = 0, leaving: ReturnType<typeof setTimeout> | undefined;
const ears = new Set<() => void>();
function set(next: Omit<Call, "n"> | null, stay = 0) {
  clearTimeout(leaving); call = next && { ...next, n: ++n }; for (const tell of [...ears]) tell();
  if (next && stay) leaving = setTimeout(() => set(null), stay);
}
/** Her name was just written. She doesn't drop an answer she is thinking about for it. */
export function hears() { if (call?.step !== "thinking") set({ step: "heard" }, 7000); }
/** Her name was rubbed out again. */
export function unheard() { if (call?.step === "heard") set(null); }
/** It was sent. The page asks every few seconds whether she has answered, and `then` shows the answer where it belongs. */
export async function asked({ where, id, from: first, href, then }: { where: "post" | "class" | "chat"; id: string; /** The first comment on the screen. */ from?: string; href?: string; then?: (a: Answered) => void }) {
  const from = Date.now(); set({ step: "thinking" }); const mine = n;
  while (Date.now() - from < LONGEST) {
    await new Promise((r) => setTimeout(r, EVERY));
    const a = await fetch(`/api/aethria/called?in=${where}&id=${id}&s=${Math.ceil((Date.now() - from) / 1000)}${first ? `&from=${first}` : ""}`, { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<Answered>) : null)).catch(() => null);
    if (a?.answered) { then?.(a); if (n === mine) set({ step: "answered", href }, 6000); return; }
  }
  if (n === mine) set({ step: "late" }, 7000);
}
export const useCall = () => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => call, () => null);
