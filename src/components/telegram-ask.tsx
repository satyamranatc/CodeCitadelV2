"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { mayAskHere, waitFor } from "@/lib/telegram-ask";
import type { TelegramAsk as Asked } from "@/server/telegram";
import { isBusy } from "./aethria-home";
import { useLiveDock } from "./live-dock-store";

/** Fetched only when it is about to open. */
const TelegramWindow = dynamic(() => import("./telegram-window"), { ssr: false });
const KEY = "telegram-ask", BUSY_MS = 5000, MISSED_MS = 60_000;
const closedAt = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };
const noteClosed = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* It comes back a little sooner, that is all. */ } };
/** Null when nobody could be asked, such as without a connection. */
export const askServer = (qr = false): Promise<Asked | null> => fetch(`/api/telegram${qr ? "?qr" : ""}`, { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<Asked>) : null)).catch(() => null);

/** Waits for a quiet moment and opens the window, as often as it takes. The layout only puts it on the page of a student who hasn't connected. */
export function TelegramAsk() {
  const path = usePathname(), { at: live } = useLiveDock(), [ask, setAsk] = useState<Asked | null>(null), [round, setRound] = useState(0), [done, setDone] = useState(false), may = !live && mayAskHere(path);
  useEffect(() => {
    if (done || ask || !may) return;
    let off = false, timer = 0;
    const later = (ms: number) => { if (!off) timer = window.setTimeout(look, ms); };
    const look = async () => {
      if (isBusy()) return later(BUSY_MS);
      // Another tab may have asked in the meantime.
      const left = waitFor(closedAt(), Date.now()); if (left > BUSY_MS) return later(left);
      const now = await askServer(true); if (off) return;
      if (now?.connected) return setDone(true);
      if (!now?.url) return later(MISSED_MS);
      if (isBusy()) return later(BUSY_MS);
      setAsk(now);
    };
    later(waitFor(closedAt(), Date.now()));
    return () => { off = true; clearTimeout(timer); };
  }, [path, may, ask, done, round]);
  if (!ask) return null;
  return <TelegramWindow url={ask.url!} qr={ask.qr ?? ""} onClose={(connected) => { noteClosed(); setAsk(null); if (connected) setDone(true); else setRound((n) => n + 1); }} />;
}
