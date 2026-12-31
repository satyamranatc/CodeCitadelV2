"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { micNews, micText, type Moment } from "@/lib/live-moments";
import type { Tile } from "./live-call";
import { Mic, MicOff } from "./icons";
import { Avatar, cx } from "./ui";
import { Words } from "./words";

/** A comment stays long enough to be read, a microphone only long enough to be noticed. */
const SAY_MS = 6500, MIC_MS = 2800, MOST = 3;
type Shown = Moment & { id: number };
let now: Shown[] = [], next = 0;
const ears = new Set<() => void>(), tell = () => { for (const f of [...ears]) f(); }, NONE: Shown[] = [];
export function showMoment(m: Moment) {
  const one = { ...m, id: ++next };
  // When it is full, a microphone gives way before somebody's words do.
  const out = now.length < MOST ? undefined : now.find((x) => x.kind !== "say") ?? now[0];
  now = [...now.filter((x) => x !== out), one]; tell();
  setTimeout(() => { if (now.includes(one)) { now = now.filter((x) => x !== one); tell(); } }, m.kind === "say" ? SAY_MS : MIC_MS);
}

/** Says when someone else's microphone goes on or off. */
export function useMicNews(tiles: Tile[], on: boolean) {
  const before = useRef(new Map<string, boolean>());
  useEffect(() => {
    if (on) for (const m of micNews(before.current, tiles)) showMoment(m);
    before.current = new Map(tiles.map((t) => [t.id, t.mic]));
  }, [tiles, on]);
}

/** What just happened, rising in the bottom left corner. A comment opens the chat. */
export function Moments({ chat }: { chat: (() => void) | undefined }) {
  const all = useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => now, () => NONE);
  return (
    <div aria-live="polite" className="pointer-events-none absolute bottom-28 left-3 z-20 flex w-80 max-w-[calc(100%-1.5rem)] flex-col items-start sm:left-4 short:bottom-16">{all.map((m) => (
      // It makes its own room first, so the ones above glide up instead of jumping.
      <div key={m.id} className="moment-room grid max-w-full"><div className="min-h-0 min-w-0 overflow-hidden pt-2">
        {m.kind === "say" ? <button type="button" onClick={chat} style={{ "--stay": `${SAY_MS}ms` } as React.CSSProperties} className="moment pointer-events-auto flex max-w-full cursor-pointer items-start gap-2.5 rounded-2xl rounded-bl-md bg-[#1d2329] py-2.5 pr-4 pl-2.5 text-left text-white ring-1 ring-white/12 ring-inset">
          <Avatar name={m.name} className="size-8 shrink-0 text-xs" />
          <span className="min-w-0 leading-snug"><span className="block truncate text-xs text-white/70">{m.name}{m.staff && ", teacher"}</span><span className="on-colour line-clamp-3 break-words"><Words text={m.text} /></span></span></button>
          : <span style={{ "--stay": `${MIC_MS}ms` } as React.CSSProperties} className="moment flex w-fit max-w-full items-center gap-2 rounded-full bg-[#1d2329] px-3.5 py-1.5 text-sm text-white ring-1 ring-white/12 ring-inset">{m.kind === "on" ? <Mic className="size-4 shrink-0 text-[#4db6ac]" aria-hidden /> : <MicOff className="size-4 shrink-0 text-white/60" aria-hidden />}<span className="truncate">{micText(m)}</span></span>}
      </div></div>))}</div>
  );
}

/** Three bars that move while someone speaks. */
export function Voice({ className }: { className?: string }) {
  return <span aria-hidden className={cx("inline-flex h-3.5 shrink-0 items-center gap-0.5", className)}>{[0, 1, 2].map((i) => <i key={i} style={{ animationDelay: `${i * -260}ms` }} className={cx("talk w-0.75 rounded-full bg-current", i === 1 ? "h-full" : "h-2/3")} />)}</span>;
}
