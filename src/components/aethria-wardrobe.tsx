"use client";
import { useEffect, useSyncExternalStore } from "react";
import type { Outfit } from "@/lib/aethria-moods";

/** The costumes are the heavy part of her, and nobody sees one in the first seconds. So they are fetched once, a little after she is, and every Aethria on the page shares them. */
type Wardrobe = typeof import("./aethria-costumes");
let wardrobe: Wardrobe | null = null, coming: Promise<void> | null = null;
const waiting = new Set<() => void>(), watch = (f: () => void) => { waiting.add(f); return () => { waiting.delete(f); }; };
export function openWardrobe() { coming ??= import("./aethria-costumes").then((w) => { wardrobe = w; waiting.forEach((f) => f()); }, () => { /* No connection. She tries again next time. */ coming = null; }); return coming; }
/** Until they are here she does the things that need none. */
export const dressed = () => wardrobe !== null;

export function Worn({ part, as }: { part: "behind" | "cape" | "costume" | "effects"; as: Outfit }) {
  const w = useSyncExternalStore(watch, () => wardrobe, () => null);
  useEffect(() => { void openWardrobe(); }, []);
  if (!w) return null;
  return part === "behind" ? <w.Behind as={as} /> : part === "cape" ? <w.Cape as={as} /> : part === "costume" ? <w.Costume as={as} /> : <w.Effects as={as} />;
}
