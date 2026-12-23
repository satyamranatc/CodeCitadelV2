"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import CitadelLiveScreen, { handUp, type ScreenProps } from "./citadel-live-screen";
import { directCall, type CallNews } from "./direct-call";
import { HERE_MS, REFUSED, shareRefused, tellPresence, type Call } from "./live-call";
import { showCheer } from "./live-cheer";
import { closeLive, useLiveDock, type LiveClass } from "./live-dock-store";

const START: CallNews = { state: "connecting", why: "", weak: false, tiles: [], silent: false };
/** The video of a small class, straight from the teacher's browser to each student's. */
function useDirectCall({ classId, me, host, canTeach }: LiveClass): Call {
  const { page } = useLiveDock(), here = useRef(page), call = useRef<ReturnType<typeof directCall> | null>(null), [news, setNews] = useState(START), [round, setRound] = useState(0), [busy, setBusy] = useState(false);
  useEffect(() => { here.current = page; });
  useEffect(() => {
    let gone = false, joined = false, mine: ReturnType<typeof directCall> | null = null;
    void (async () => {
      // Waiting a moment lets a page that is drawn twice, or left at once, never connect.
      await new Promise((ok) => setTimeout(ok, 0)); if (gone) return;
      try {
        const res = await fetch(`/api/classrooms/${classId}/live/token`, { method: "POST" }), d = (await res.json().catch(() => ({}))) as { ice?: RTCIceServer[]; name?: string; message?: string };
        if (gone) return;
        if (!res.ok || !d.ice) throw new Error(d.message ?? "The live screen didn’t open. Check your connection and try again.");
        mine = call.current = directCall({ classId, me, name: d.name ?? "You", canTeach, host, ice: d.ice, hand: (name, id) => canTeach && handUp(name, id), stopped: (text) => toast(text), cheer: (k, name) => showCheer(k, name, canTeach),
          joined: () => { joined = true; if (!canTeach) tellPresence(classId, "joined", () => here.current?.told()); },
          news: (n) => { if (gone) return; if (n.state === "off" && n.why && !here.current) { toast(n.why); return closeLive(); } setNews(n); } });
        if (host) await mine.setMic(true).catch(() => toast("Allow the microphone when you’re ready to speak."));
      } catch (err) { if (!gone) setNews({ ...START, state: "off", why: err instanceof Error ? err.message : "The live screen didn’t open." }); }
    })();
    const beat = canTeach ? setInterval(() => { if (mine) tellPresence(classId, "here"); }, HERE_MS) : undefined, bye = () => { if (joined && !canTeach) { joined = false; tellPresence(classId, "left"); } };
    window.addEventListener("pagehide", bye);
    return () => { gone = true; clearInterval(beat); window.removeEventListener("pagehide", bye); bye(); mine?.close(); if (call.current === mine) call.current = null; };
  }, [classId, me, host, canTeach, round]);

  /** One switch at a time. */
  const flip = async (f: (c: ReturnType<typeof directCall>) => Promise<unknown>, refused: (err: unknown) => string) => { const c = call.current; if (!c || busy) return; setBusy(true); try { await f(c); } catch (err) { const text = refused(err); if (text) toast.error(text); } setBusy(false); };
  return {
    ...news, busy, cameras: false, cam: () => {}, mic: () => void flip((c) => c.setMic(!c.micOn()), () => REFUSED), share: () => void flip((c) => c.share(), shareRefused),
    hand: () => call.current?.hand(), lower: (id) => call.current?.lower(id), mute: (id) => call.current?.mute(id), cheer: (k) => call.current?.cheer(k), hear: () => call.current?.hear(), again: () => { setNews(START); setRound((n) => n + 1); },
    device: (kind, id) => call.current?.device(kind, id) ?? Promise.resolve(), light: () => call.current?.light(),
  };
}
export default function DirectScreen(p: ScreenProps) { return <CitadelLiveScreen {...p} call={useDirectCall(p.at)} />; }
