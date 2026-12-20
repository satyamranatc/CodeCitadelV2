"use client";
import { useSyncExternalStore } from "react";
import { OS_NAME, type Os } from "@/lib/path/pics";
import { cx } from "../ui";

/** Windows or Mac. It starts with the computer somebody is using, and remembers when they choose the other one. */
const KEY = "cc-os", heard = new Set<() => void>();
let picked: Os | null = null;
const read = (): Os => { if (!picked) { try { const s = localStorage.getItem(KEY); if (s === "mac" || s === "win") picked = s; } catch { /* private window */ } picked ??= /Mac/.test(navigator.userAgent) && !/iPhone|iPad/.test(navigator.userAgent) ? "mac" : "win"; } return picked; };
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
const choose = (os: Os) => { picked = os; try { localStorage.setItem(KEY, os); } catch { /* private window */ } for (const f of heard) f(); };
export const useOs = () => useSyncExternalStore(listen, read, (): Os => "win");

/** Two or more things to choose from, side by side. */
export const Pick = <T extends string>({ label, items, on, onPick }: { label: string; items: [T, string][]; on: T; onPick: (v: T) => void }) => (
  <div role="group" aria-label={label} className="inline-flex rounded-xl bg-sunken p-1">{items.map(([v, name]) => <button key={v} type="button" aria-pressed={v === on} onClick={() => onPick(v)} className={cx("min-h-11 rounded-lg px-4 font-medium transition-colors", v === on ? "bg-brand text-on-brand" : "text-muted hover:text-ink")}>{name}</button>)}</div>
);
export const OsPick = ({ os }: { os: Os }) => <Pick label="Your computer" items={[["win", OS_NAME.win], ["mac", OS_NAME.mac]]} on={os} onPick={choose} />;
