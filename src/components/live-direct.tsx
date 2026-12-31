"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { joinText } from "@/lib/live-direct";
import CitadelLiveScreen, { handUp, tellStopped, type ScreenProps } from "./citadel-live-screen";
import { directCall, type CallNews } from "./direct-call";
import { useClassRecording } from "./class-recorder";
import { askPass, HERE_MS, REFUSED, SENDS_NOTHING, shareRefused, tellPresence, type Call } from "./live-call";
import { showCheer } from "./live-cheer";
import { answered, hailed, NameCalled, useNameCalls } from "./name-call";
import { closeLive, useLiveDock, type LiveClass } from "./live-dock-store";

const START: CallNews = { state: "connecting", why: "", weak: false, tiles: [], silent: false, own: SENDS_NOTHING, filmed: false };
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
        const d = await askPass<{ ice: RTCIceServer[]; name: string }>(classId, () => gone, () => setNews({ ...START, why: joinText("pass", 1), slow: true }));
        if (gone) return;
        if (!d.ice) throw new Error("The live screen didn’t open. Check your connection and try again.");
        mine = call.current = directCall({ classId, me, name: d.name ?? "You", canTeach, host, ice: d.ice, hand: (name, id) => canTeach && handUp(name, id), stopped: (text) => tellStopped(text, () => mine!.share()), cheer: (k, name) => showCheer(k, name, canTeach), called: (n) => { if (!canTeach) hailed(n); }, here: (id, name) => { if (canTeach) answered(id, name); },
          joined: () => { joined = true; if (!canTeach) tellPresence(classId, "joined", () => here.current?.told()); },
          news: (n) => { if (gone) return; if (n.state === "off" && n.why && !here.current) { toast(n.why); return closeLive(); } setNews(n); } });
        if (host) await mine.setMic(true).catch(() => toast("Allow the microphone when you’re ready to speak."));
      } catch (err) { if (!gone) setNews({ ...START, state: "off", why: err instanceof Error ? err.message : "The live screen didn’t open." }); }
    })();
    const beat = canTeach ? setInterval(() => { if (mine) tellPresence(classId, "here"); }, HERE_MS) : undefined, bye = () => { if (joined && !canTeach) { joined = false; tellPresence(classId, "left"); } };
    window.addEventListener("pagehide", bye);
    return () => { gone = true; clearInterval(beat); window.removeEventListener("pagehide", bye); bye(); mine?.close(); if (call.current === mine) call.current = null; };
  }, [classId, me, host, canTeach, round]);

  const film = useCallback((on: boolean) => call.current?.film(on), []);
  /** One switch at a time. */
  const flip = async (f: (c: ReturnType<typeof directCall>) => Promise<unknown>, refused: (err: unknown) => string) => { const c = call.current; if (!c || busy) return; setBusy(true); try { await f(c); } catch (err) { const text = refused(err); if (text) toast.error(text); } setBusy(false); };
  return {
    ...news, busy, cameras: false, cam: () => {}, mic: () => void flip((c) => c.setMic(!c.micOn()), () => REFUSED), share: () => void flip((c) => c.share(), shareRefused),
    hand: () => call.current?.hand(), lower: (id) => call.current?.lower(id), mute: (id) => call.current?.mute(id), cheer: (k) => call.current?.cheer(k), hear: () => call.current?.hear(), again: () => { setNews(START); setRound((n) => n + 1); },
    device: (kind, id) => call.current?.device(kind, id) ?? Promise.resolve(), light: () => call.current?.light(), film, summon: (id, n) => call.current?.summon(id, n), imHere: () => call.current?.imHere(),
  };
}
export default function DirectScreen(p: ScreenProps) { const call = useDirectCall(p.at); useClassRecording(p.at, call); useNameCalls(p.at, call); return <><CitadelLiveScreen {...p} call={call} /><NameCalled at={p.at} call={call} /></>; }
