"use client";
import { ConnectionQuality, ConnectionState, DisconnectReason, LocalVideoTrack, ParticipantEvent, Room, RoomEvent, Track, VideoPreset, type Participant, type RemoteTrack } from "livekit-client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { cameraPlan, screenPlan } from "@/lib/live-fit";
import { CHEER_GAP_MS, isCheer } from "@/lib/live-direct";
import { muteStudents, sendDirect } from "@/server/actions/live";
import CitadelLiveScreen, { handUp, type ScreenProps } from "./citadel-live-screen";
import { useAction } from "./client";
import { HERE_MS, MOVED, REFUSED, shareRefused, taste, tellPresence, type Call, type Tile } from "./live-call";
import { showCheer } from "./live-cheer";
import { wholeScreen } from "./screen-codec";
import { closeLive, useLiveDock, type LiveClass } from "./live-dock-store";

const encode = (o: object) => new TextEncoder().encode(JSON.stringify(o));
const isTeacher = (p: Participant) => { try { return (JSON.parse(p.metadata || "{}") as { role?: string }).role === "teacher"; } catch { return false; } };
const shown = (p: Participant, source: Track.Source) => { const t = p.getTrackPublication(source); return t?.track && !t.isMuted ? (p.isLocal && source === Track.Source.ScreenShare ? Object.assign(t.track, { whole: wholeScreen(t.track.mediaStreamTrack) }) : t.track) : null; };
/** Why the video stopped, in words for the person looking at it. */
const WHY: Partial<Record<DisconnectReason, string>> = {
  [DisconnectReason.DUPLICATE_IDENTITY]: MOVED,
  [DisconnectReason.PARTICIPANT_REMOVED]: "Your teacher has taken you out of this class’s video.",
  [DisconnectReason.ROOM_DELETED]: "The live class has ended.",
};

/** The video of a class too large to be sent by one browser. It goes through LiveKit. */
function useKitCall({ classId, canTeach }: LiveClass): Call {
  const { page } = useLiveDock(), room = useRef<Room | null>(null), hands = useRef(new Set<string>()), here = useRef(page), muting = useAction();
  const [state, setState] = useState<Call["state"]>("connecting"), [why, setWhy] = useState(""), [round, setRound] = useState(0), [weak, setWeak] = useState(false);
  const [tiles, setTiles] = useState<Tile[]>([]), [silent, setSilent] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { here.current = page; });

  useEffect(() => {
    let gone = false, joined = false, drawing = 0, asking = false; const cheered = new Map<string, number>();
    const raised = hands.current, like = taste();
    // Voices live outside the picture, so moving that from window to window is never heard.
    const bin = document.createElement("div"); bin.hidden = true; document.body.append(bin);
    // VP8 was measured against the H.264 chip of a MacBook Air: scrolling code came through at 15 pictures a second instead of 7, for about a tenth of one core.
    const r = new Room({
      // Asks for a little more than the screen has, so a large Windows laptop gets the full picture and not the half-size one. Past twice, it only costs data.
      adaptiveStream: { pixelDensity: Math.min(2, Math.max(1.5, devicePixelRatio)) }, dynacast: true,
      audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(like.mic && { deviceId: { ideal: like.mic } }) },
      ...(like.speaker && { audioOutput: { deviceId: like.speaker } }),
      publishDefaults: { simulcast: true, red: true, dtx: true, videoCodec: "vp8" },
    });
    room.current = r;
    const draw = () => {
      drawing = 0;
      if (gone) return;
      setTiles([r.localParticipant, ...r.remoteParticipants.values()].map((p) => ({ id: p.identity, name: p.name || "Someone", teacher: isTeacher(p), me: p === r.localParticipant, speaking: p.isSpeaking, mic: p.isMicrophoneEnabled, hand: [...raised].indexOf(p.identity) + 1, cam: shown(p, Track.Source.Camera), screen: shown(p, Track.Source.ScreenShare) }))
        .sort((a, b) => Number(b.teacher) - Number(a.teacher) || Number(b.speaking && !!b.cam) - Number(a.speaking && !!a.cam) || a.name.localeCompare(b.name)));
    };
    // A full class makes many small changes at once. They are drawn together, a few times a second at most.
    const sync = () => { if (!drawing) drawing = window.setTimeout(draw, 120); };
    const tellHand = (to?: string[]) => r.localParticipant.publishData(encode({ hand: raised.has(r.localParticipant.identity) }), { reliable: true, ...(to && { destinationIdentities: to }) }).catch(() => {});
    r.on(RoomEvent.ParticipantConnected, (p) => { if (raised.has(r.localParticipant.identity)) void tellHand([p.identity]); sync(); })
      .on(RoomEvent.ParticipantDisconnected, (p) => { raised.delete(p.identity); sync(); })
      .on(RoomEvent.TrackSubscribed, (t: RemoteTrack) => { if (t.kind === Track.Kind.Audio) bin.append(t.attach()); sync(); })
      .on(RoomEvent.TrackUnsubscribed, (t: RemoteTrack) => { t.detach().forEach((el) => el.remove()); sync(); })
      .on(RoomEvent.TrackMuted, sync)
      .on(RoomEvent.AudioPlaybackStatusChanged, () => setSilent(!r.canPlaybackAudio))
      .on(RoomEvent.DataReceived, (bytes, p) => {
        if (!p) return;
        let said: { hand?: unknown; lower?: unknown; cheer?: unknown } | null; try { said = JSON.parse(new TextDecoder().decode(bytes)) as typeof said; } catch { return; }
        if (isCheer(said?.cheer)) { const now = Date.now(); if (now - (cheered.get(p.identity) ?? 0) >= CHEER_GAP_MS) { cheered.set(p.identity, now); showCheer(said.cheer, p.name || "Someone", canTeach); } return; }
        const on = said?.hand, mine = r.localParticipant.identity;
        // Who is a teacher is written in their pass, which our server signed, so no student can lower someone's hand.
        if (said?.lower === true && isTeacher(p) && raised.delete(mine)) { void tellHand(); return sync(); }
        if (typeof on !== "boolean" || on === raised.has(p.identity)) return;
        if (on) { raised.add(p.identity); if (canTeach) handUp(p.name || "A student", p.identity); } else raised.delete(p.identity);
        sync();
      })
      .on(RoomEvent.ConnectionQualityChanged, (q, p) => { if (p === r.localParticipant) setWeak(q === ConnectionQuality.Poor); })
      .on(RoomEvent.Reconnecting, () => setState("again")).on(RoomEvent.Reconnected, () => { setState("on"); sync(); })
      .on(RoomEvent.Disconnected, (reason) => { if (gone) return; raised.clear(); setTiles([]); const known = reason !== undefined && WHY[reason];
        if (known && !here.current) { toast(known); return closeLive(); }
        setWhy(known || "The connection to the live screen was lost."); setState("off"); });
    // The laptop is busy, perhaps compiling something. The face gives way first: the shared code stays sharp.
    r.localParticipant.on(ParticipantEvent.LocalTrackCpuConstrained, (t) => { if (t.source === Track.Source.Camera) void t.prioritizePerformance().catch(() => {}); });
    for (const e of [RoomEvent.TrackUnmuted, RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished, RoomEvent.ActiveSpeakersChanged] as const) r.on(e, sync);

    void (async () => {
      try {
        // Waiting a moment lets a page that is drawn twice, or left at once, never ask for a pass.
        await new Promise((ok) => setTimeout(ok, 0));
        if (gone) return;
        const res = await fetch(`/api/classrooms/${classId}/live/token`, { method: "POST" }), d = (await res.json().catch(() => ({}))) as { token?: string; url?: string; message?: string };
        if (gone) return;
        if (!res.ok || !d.token || !d.url) throw new Error(d.message ?? "The live screen didn’t open.");
        asking = true; await r.connect(d.url, d.token); asking = false;
        // Left while it was connecting: nobody may stay in the room as a ghost.
        if (gone) return void r.disconnect();
        joined = true; setState("on"); setSilent(!r.canPlaybackAudio); draw();
        if (canTeach) await r.localParticipant.setMicrophoneEnabled(true).catch(() => toast("Allow the microphone when you’re ready to speak."));
        else tellPresence(classId, "joined", () => here.current?.told());
      } catch (err) {
        if (gone) return;
        console.warn("[live video]", err);
        // The free minutes are used up, or LiveKit is down. The class moves to the road that needs no company, for everybody.
        if (asking && canTeach && (await sendDirect({ id: classId }).catch(() => null))?.ok) { setWhy("Opening the live screen another way."); return here.current?.told(); }
        if (gone) return;
        setWhy(err instanceof Error && !("code" in err) ? err.message : "The live screen didn’t open. Check your connection and try again."); setState("off");
      }
    })();
    const beat = canTeach ? setInterval(() => { if (r.state === ConnectionState.Connected) tellPresence(classId, "here"); }, HERE_MS) : undefined;
    const bye = () => { if (joined && !canTeach) { joined = false; tellPresence(classId, "left"); } };
    window.addEventListener("pagehide", bye);
    return () => {
      gone = true; clearInterval(beat); clearTimeout(drawing); window.removeEventListener("pagehide", bye); bye(); raised.clear();
      void r.disconnect(); r.removeAllListeners(); bin.remove(); if (room.current === r) room.current = null;
    };
  }, [classId, canTeach, round]);

  const me = tiles.find((t) => t.me);
  /** One switch at a time, so two quick taps don't fight over the camera. */
  const flip = async (f: (r: Room) => Promise<unknown>, refused: (err: unknown) => string) => { const r = room.current; if (!r || busy) return; setBusy(true); try { await f(r); } catch (err) { const text = refused(err); if (text) toast.error(text); } setBusy(false); };
  const mic = () => flip((r) => r.localParticipant.setMicrophoneEnabled(!me?.mic), () => REFUSED), cam = () => flip(async (r) => {
    if (me?.cam) return r.localParticipant.setCameraEnabled(false);
    const like = taste(), plan = cameraPlan(canTeach, like.light);
    return r.localParticipant.setCameraEnabled(true, { resolution: { width: plan.width, height: plan.height, frameRate: plan.fps }, ...(like.cam && { deviceId: { ideal: like.cam } }) }, { videoEncoding: { maxBitrate: plan.bitrate, maxFramerate: plan.fps } });
  }, () => REFUSED);
  const share = () => flip(async (r) => {
    if (me?.screen) return r.localParticipant.setScreenShareEnabled(false);
    const like = taste(), plan = screenPlan(like);
    return r.localParticipant.setScreenShareEnabled(true, { audio: true, selfBrowserSurface: "include", surfaceSwitching: "include", resolution: { width: plan.width, height: plan.height, frameRate: plan.fps }, contentHint: like.moving ? "motion" : "detail" }, {
      degradationPreference: like.moving ? "maintain-framerate" : "maintain-resolution",
      screenShareEncoding: { maxBitrate: plan.bitrate, maxFramerate: plan.fps }, screenShareSimulcastLayers: [new VideoPreset(1280, 720, 700_000, Math.min(10, plan.fps))],
    });
  }, shareRefused);
  const hand = () => flip(async (r) => {
    const id = r.localParticipant.identity, up = !hands.current.has(id); if (up) hands.current.add(id); else hands.current.delete(id);
    setTiles((all) => all.map((t) => (t.me ? { ...t, hand: up ? hands.current.size : 0 } : t)));
    await r.localParticipant.publishData(encode({ hand: up }), { reliable: true });
  }, () => "That didn’t reach the class. Try again.");
  const cheer: Call["cheer"] = (k) => { const p = room.current?.localParticipant; if (!p) return; showCheer(k, p.name || "You", false); void p.publishData(encode({ cheer: k }), { reliable: true }).catch(() => {}); };
  const lower = (id: string) => void room.current?.localParticipant.publishData(encode({ lower: true }), { reliable: true, destinationIdentities: [id] }).catch(() => {});


  return {
    state, why, weak, tiles, silent, busy: busy || muting.pending, cameras: true, mic: () => void mic(), cam: () => void cam(), share: () => void share(), hand: () => void hand(), cheer, lower, mute: (student) => muting.run(() => muteStudents({ id: classId, ...(student && { student }) })),
    hear: () => void room.current?.startAudio().then(() => setSilent(false)).catch(() => {}), again: () => { setState("connecting"); setRound((n) => n + 1); }, device: (kind, id) => room.current?.switchActiveDevice(kind, id) ?? Promise.resolve(),
    // Applies to the camera at once. A shared screen takes it the next time it is shared.
    light: (on) => { const plan = cameraPlan(canTeach, on), t = room.current?.localParticipant.getTrackPublication(Track.Source.Camera)?.track; if (t instanceof LocalVideoTrack) void t.restartTrack({ resolution: { width: plan.width, height: plan.height, frameRate: plan.fps } }).catch(() => {}); },
  };
}
export default function LiveKitScreen(p: ScreenProps) { return <CitadelLiveScreen {...p} call={useKitCall(p.at)} />; }
