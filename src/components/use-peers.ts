"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LabFile } from "@/lib/labs";
import { applyPatch, makePatch, readWire, type Signal, type Wire } from "@/lib/live-sync";
import type { LiveCode } from "@/server/live-lab";

/**
 * Browsers in a live class talk to each other directly when they can: each student's to the teacher's. On one
 * network that takes a few milliseconds and the server isn't involved. It only introduces them, and it stays
 * the road for anybody whose network refuses, so nothing here has to succeed.
 */
const ICE: RTCConfiguration = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
const GATHER_MS = 1200, GIVE_UP_MS = 12_000, RETRY_MS = 15_000, TRIES = 4, BIG = 60_000, /** By now the server has a program that was too large to send. */ SAVED_MS = 6000;
interface Link { pc: RTCPeerConnection; ch?: RTCDataChannel; user: string; timer?: ReturnType<typeof setTimeout>; got?: { key: string; rev: number; files: LabFile[]; out: string } }

/** The whole invitation in one message: waiting a moment for addresses costs less than posting each one. */
const gathered = (pc: RTCPeerConnection) => new Promise<void>((done) => {
  if (pc.iceGatheringState === "complete") return done();
  const t = setTimeout(done, GATHER_MS);
  pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); done(); } });
});

export function usePeers({ classId, me, host, on, onCode, onNudge }: { classId: string; me: string; /** This is the teacher's screen, which every student connects to. */ host: boolean; on: boolean; onCode: (key: string, c: LiveCode) => void; onNudge: () => void }) {
  const [tab] = useState(() => crypto.randomUUID()), [ready, setReady] = useState<string[]>([]);
  const links = useRef(new Map<string, Link>()), mine = useRef<{ key: string; rev: number; files: LabFile[]; out: string } | null>(null), calls = useRef({ onCode, onNudge });
  const target = useRef(""), /** When this screen last said it was the teacher's, by the server's clock. */ said = useRef(0), tries = useRef(0), retry = useRef<ReturnType<typeof setTimeout>>(undefined), big = useRef<ReturnType<typeof setTimeout>>(undefined), connect = useRef<(to: string) => void>(() => {});
  useEffect(() => { calls.current = { onCode, onNudge }; });

  const count = useCallback(() => setReady([...new Set([...links.current.values()].filter((l) => l.ch?.readyState === "open" && l.pc.connectionState !== "disconnected").map((l) => l.user))]), []);
  const post = useCallback((to: string, kind: Signal["kind"], sdp = "") => fetch(`/api/live/${classId}/peer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tab, to, kind, sdp }) }).then(async (r) => (r.ok ? ((await r.json()) as { at: number }).at : 0)).catch(() => 0), [classId, tab]);
  const drop = useCallback((id: string) => { const l = links.current.get(id); if (!l) return; links.current.delete(id); clearTimeout(l.timer); l.pc.close(); count(); }, [count]);

  const tell = (ch: RTCDataChannel | undefined, text: string) => { if (ch?.readyState === "open") try { ch.send(text); } catch { /* it is closing; the server's copy covers this */ } };
  const whole = (): Wire | null => (mine.current ? { t: "code", ...mine.current } : null);
  const open = useCallback((id: string, l: Link, ch: RTCDataChannel) => {
    l.ch = ch;
    const start = () => { clearTimeout(l.timer); tries.current = 0; const w = whole(); if (w) tell(ch, JSON.stringify(w)); count(); };
    ch.onopen = start; if (ch.readyState === "open") start();
    ch.onclose = () => { if (links.current.get(id) === l) { drop(id); if (!host) again(); } };
    ch.onmessage = (e: MessageEvent<string>) => {
      const w = readWire(e.data); if (!w) return;
      if (w.t === "nudge") return calls.current.onNudge();
      if (w.t === "need") { const all = whole(); if (all) tell(ch, JSON.stringify(all)); return; }
      if (w.t === "code") l.got = { key: w.key, rev: w.rev, files: w.files, out: w.out };
      else if (w.t === "patch") { if (!l.got || l.got.key !== w.key || l.got.rev !== w.from) return tell(ch, JSON.stringify({ t: "need" } satisfies Wire)); const files = applyPatch(l.got.files, w.p); if (files.reduce((n, f) => n + f.content.length, 0) > 200_000) return; l.got = { ...l.got, rev: w.rev, files }; }
      else return;
      calls.current.onCode(l.got.key, { user: l.user, files: l.got.files, out: l.got.out, rev: l.got.rev, at: Date.now() });
    };
    function again() { clearTimeout(retry.current); if (target.current && tries.current++ < TRIES) retry.current = setTimeout(() => connect.current(target.current), RETRY_MS * Math.random() + 500); }
  }, [count, drop, host]);

  const make = useCallback((id: string) => {
    drop(id);
    const pc = new RTCPeerConnection(ICE), l: Link = { pc, user: id.split(".")[0]! };
    links.current.set(id, l);
    const gone = () => { if (links.current.get(id) !== l) return; drop(id); if (!host && target.current === id && tries.current++ < TRIES) { clearTimeout(retry.current); retry.current = setTimeout(() => connect.current(id), RETRY_MS); } };
    l.timer = setTimeout(gone, GIVE_UP_MS);
    pc.onconnectionstatechange = () => { if (pc.connectionState === "failed" || pc.connectionState === "closed") gone(); else count(); }; // gone quiet: the server brings everything until it is back
    return l;
  }, [count, drop, host]);

  useEffect(() => {
    connect.current = (to) => void (async () => {
      const l = make(to);
      try {
        open(to, l, l.pc.createDataChannel("class"));
        await l.pc.setLocalDescription(await l.pc.createOffer()); await gathered(l.pc);
        if (links.current.get(to) === l) await post(to, "offer", l.pc.localDescription!.sdp);
      } catch { drop(to); }
    })();
  }, [drop, make, open, post]);

  /** An introduction has arrived on the class's stream. */
  const meet = useCallback((s: Signal) => {
    if (!on || typeof RTCPeerConnection === "undefined") return;
    if (host) {
      // The teacher has the class open on another screen too, and the last one opened is the one students follow. They go back to the stream, which tells them.
      if (s.kind === "host" && said.current && s.at > said.current) for (const id of [...links.current.keys()]) drop(id);
      if (s.kind !== "offer" || s.to !== `${me}.${tab}`) return;
      return void (async () => {
        const l = make(s.from); // a student who reloaded has a new tab name; their old link ends by itself
        try {
          l.pc.ondatachannel = (e) => open(s.from, l, e.channel);
          await l.pc.setRemoteDescription({ type: "offer", sdp: s.sdp }); await l.pc.setLocalDescription(await l.pc.createAnswer()); await gathered(l.pc);
          if (links.current.get(s.from) === l) await post(s.from, "answer", l.pc.localDescription!.sdp);
        } catch { drop(s.from); }
      })();
    }
    if (s.kind === "host") {
      if (target.current === s.from && links.current.has(s.from)) return;
      for (const id of [...links.current.keys()]) drop(id);
      target.current = s.from; tries.current = 0; clearTimeout(retry.current);
      retry.current = setTimeout(() => connect.current(s.from), Math.random() * 1200); // a whole class answers the teacher at once
    } else if (s.kind === "answer") { const pc = links.current.get(s.from)?.pc; if (pc?.signalingState === "have-local-offer") pc.setRemoteDescription({ type: "answer", sdp: s.sdp }).catch(() => drop(s.from)); }
  }, [on, host, me, tab, make, open, post, drop]);

  useEffect(() => {
    if (!on || !host || typeof RTCPeerConnection === "undefined") return;
    // A hidden tab hears no introductions, so on coming back it says hello again. Students already connected ignore it.
    const hello = () => { if (!document.hidden) void post("*", "host").then((at) => { if (at) said.current = at; }); };
    hello();
    document.addEventListener("visibilitychange", hello);
    return () => document.removeEventListener("visibilitychange", hello);
  }, [on, host, post]);
  useEffect(() => { const all = links.current; return () => { clearTimeout(retry.current); clearTimeout(big.current); for (const id of [...all.keys()]) { const l = all.get(id)!; all.delete(id); clearTimeout(l.timer); l.pc.close(); } }; }, [on]);

  const nudge = useCallback(() => { for (const l of links.current.values()) tell(l.ch, JSON.stringify({ t: "nudge" } satisfies Wire)); }, []);
  /** Sends this person's code the moment it changes. Returns its version, for the copy that goes to the server. */
  const push = useCallback((key: string, files: LabFile[], out: string) => {
    const old = mine.current, rev = Math.max(Date.now(), (old?.rev ?? 0) + 1), p = old && old.key === key && old.out === out ? makePatch(old.files, files) : undefined;
    if (p === null) return old!.rev;
    mine.current = { key, rev, files, out };
    const w: Wire = p && old ? { t: "patch", key, rev, from: old.rev, p } : { t: "code", key, rev, files, out }, text = JSON.stringify(w);
    // A very large program would hold up the small messages behind it. The server brings it instead.
    if (text.length < BIG) for (const l of links.current.values()) tell(l.ch, text);
    else { clearTimeout(big.current); big.current = setTimeout(nudge, SAVED_MS); }
    return rev;
  }, [nudge]);
  return useMemo(() => ({ tab, ready, meet, push, nudge }), [tab, ready, meet, push, nudge]);
}
export type Peers = ReturnType<typeof usePeers>;
