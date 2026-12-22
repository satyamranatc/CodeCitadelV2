"use client";
import { ConnectionState, DisconnectReason, Room, RoomEvent, Track, VideoPresets, type Participant, type RemoteTrack } from "livekit-client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { muteStudents } from "@/server/actions/live";
import { useAction } from "./client";
import { Hand, Maximize, Mic, MicOff, Minimize, ScreenShare, Users, Video, VideoOff, Volume } from "./icons";
import { Avatar, Button, cx } from "./ui";

interface Tile { id: string; name: string; teacher: boolean; me: boolean; speaking: boolean; mic: boolean; hand: boolean; cam: Track | null; screen: Track | null }
/** Pictures shown at once. Everybody else is still heard, and whoever speaks comes to the front. */
const MOST = 9;
/** How often the teacher's screen says the class is still going. */
const HERE_MS = 5 * 60_000;
const isTeacher = (p: Participant) => { try { return (JSON.parse(p.metadata || "{}") as { role?: string }).role === "teacher"; } catch { return false; } };
const shown = (p: Participant, source: Track.Source) => { const t = p.getTrackPublication(source); return t?.track && !t.isMuted ? t.track : null; };

function Picture({ track, mirror, whole }: { track: Track; mirror?: boolean; whole?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; track.attach(el); return () => { track.detach(el); }; }, [track]);
  return <video ref={ref} autoPlay playsInline muted className={cx("size-full", whole ? "object-contain" : "object-cover", mirror && "-scale-x-100")} />;
}

const REFUSED = "Your browser is blocking this. Allow the camera and microphone for this site, then try again.";
/** Why the video stopped, in words for the person looking at it. Null means nothing is wrong. */
const WHY: Partial<Record<DisconnectReason, string>> = {
  [DisconnectReason.DUPLICATE_IDENTITY]: "You opened this class in another tab or on another device, so the video moved there.",
  [DisconnectReason.PARTICIPANT_REMOVED]: "Your teacher has taken you out of this class’s video.",
  [DisconnectReason.ROOM_DELETED]: "The live class has ended.",
};

/**
 * The video of a live class: the teacher's screen, cameras and voices, inside CodeCitadel. It stays connected while someone
 * looks at the questions or the lab, so the teacher's voice goes on. Students come in muted, and what they don't look at isn't sent.
 */
export default function CitadelLiveScreen({ classId, className, canTeach, visible, onPresence }: { classId: string; className: string; canTeach: boolean; visible: boolean; onPresence: () => void }) {
  const stage = useRef<HTMLDivElement>(null), voices = useRef<HTMLDivElement>(null), room = useRef<Room | null>(null), hands = useRef(new Set<string>()), told = useRef(onPresence);
  const [state, setState] = useState<"connecting" | "on" | "again" | "off">("connecting"), [why, setWhy] = useState(""), [round, setRound] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>([]), [full, setFull] = useState(false), [silent, setSilent] = useState(false), [busy, setBusy] = useState(false), mute = useAction();
  useEffect(() => { told.current = onPresence; });

  const say = useCallback((event: "joined" | "left" | "here") => {
    const url = `/api/classrooms/${classId}/live/presence`, body = JSON.stringify({ event });
    // A page that is closing can still send this one.
    if (event === "left") return void navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }));
    void fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body }).then(() => { if (event === "joined") told.current(); }).catch(() => {});
  }, [classId]);

  useEffect(() => {
    let gone = false, joined = false, drawing = 0;
    const raised = hands.current, bin = voices.current;
    const r = new Room({
      adaptiveStream: true, dynacast: true, videoCaptureDefaults: { resolution: VideoPresets.h540.resolution },
      publishDefaults: { simulcast: true, videoEncoding: { maxBitrate: 800_000, maxFramerate: 24 }, screenShareEncoding: { maxBitrate: 2_000_000, maxFramerate: 15 } },
    });
    room.current = r;
    const draw = () => {
      drawing = 0;
      if (gone) return;
      setTiles([r.localParticipant, ...r.remoteParticipants.values()].map((p) => ({ id: p.identity, name: p.name || "Someone", teacher: isTeacher(p), me: p === r.localParticipant, speaking: p.isSpeaking, mic: p.isMicrophoneEnabled, hand: raised.has(p.identity), cam: shown(p, Track.Source.Camera), screen: shown(p, Track.Source.ScreenShare) }))
        .sort((a, b) => Number(b.teacher) - Number(a.teacher) || Number(b.speaking && !!b.cam) - Number(a.speaking && !!a.cam) || a.name.localeCompare(b.name)));
    };
    // A full class makes many small changes at once. They are drawn together, a few times a second at most.
    const sync = () => { if (!drawing) drawing = window.setTimeout(draw, 120); };
    const tellHand = (to?: string[]) => r.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ hand: raised.has(r.localParticipant.identity) })), { reliable: true, ...(to && { destinationIdentities: to }) }).catch(() => {});
    r.on(RoomEvent.ParticipantConnected, (p) => { if (raised.has(r.localParticipant.identity)) void tellHand([p.identity]); sync(); })
      .on(RoomEvent.ParticipantDisconnected, (p) => { raised.delete(p.identity); sync(); })
      .on(RoomEvent.TrackSubscribed, (t: RemoteTrack) => { if (t.kind === Track.Kind.Audio) bin?.appendChild(t.attach()); sync(); })
      .on(RoomEvent.TrackUnsubscribed, (t: RemoteTrack) => { t.detach().forEach((el) => el.remove()); sync(); })
      .on(RoomEvent.TrackMuted, sync)
      .on(RoomEvent.AudioPlaybackStatusChanged, () => setSilent(!r.canPlaybackAudio))
      .on(RoomEvent.DataReceived, (bytes, p) => {
        if (!p) return;
        let on: unknown; try { on = (JSON.parse(new TextDecoder().decode(bytes)) as { hand?: unknown }).hand; } catch { return; }
        if (typeof on !== "boolean" || on === raised.has(p.identity)) return;
        if (on) { raised.add(p.identity); if (canTeach) toast(`${p.name || "A student"} raised a hand`); } else raised.delete(p.identity);
        sync();
      })
      .on(RoomEvent.Reconnecting, () => setState("again")).on(RoomEvent.Reconnected, () => { setState("on"); sync(); })
      .on(RoomEvent.Disconnected, (reason) => { if (gone) return; raised.clear(); setTiles([]); setWhy((reason !== undefined && WHY[reason]) || "The connection to the live screen was lost."); setState("off"); });
    for (const e of [RoomEvent.TrackUnmuted, RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished, RoomEvent.ActiveSpeakersChanged] as const) r.on(e, sync);

    void (async () => {
      try {
        // Waiting a moment lets a page that is drawn twice, or left at once, never ask for a pass.
        await new Promise((ok) => setTimeout(ok, 0));
        if (gone) return;
        const res = await fetch(`/api/classrooms/${classId}/live/token`, { method: "POST" }), d = (await res.json().catch(() => ({}))) as { token?: string; url?: string; message?: string };
        if (gone) return;
        if (!res.ok || !d.token || !d.url) throw new Error(d.message ?? "The live screen didn’t open.");
        await r.connect(d.url, d.token);
        // Left while it was connecting: nobody may stay in the room as a ghost.
        if (gone) return void r.disconnect();
        joined = true; setState("on"); setSilent(!r.canPlaybackAudio); draw();
        if (canTeach) await r.localParticipant.setMicrophoneEnabled(true).catch(() => toast("Allow the microphone when you’re ready to speak."));
        else say("joined");
      } catch (err) {
        if (gone) return;
        console.warn("[live video]", err);
        setWhy(err instanceof Error && !("code" in err) ? err.message : "The live screen didn’t open. Check your connection and try again."); setState("off");
      }
    })();
    const beat = canTeach ? setInterval(() => { if (r.state === ConnectionState.Connected) say("here"); }, HERE_MS) : undefined;
    const bye = () => { if (joined && !canTeach) { joined = false; say("left"); } };
    window.addEventListener("pagehide", bye);
    return () => {
      gone = true; clearInterval(beat); clearTimeout(drawing); window.removeEventListener("pagehide", bye); bye(); raised.clear();
      void r.disconnect(); r.removeAllListeners(); bin?.replaceChildren(); if (room.current === r) room.current = null;
    };
  }, [classId, canTeach, round, say]);

  useEffect(() => { const on = () => setFull(document.fullscreenElement === stage.current); document.addEventListener("fullscreenchange", on); return () => document.removeEventListener("fullscreenchange", on); }, []);

  const me = tiles.find((t) => t.me), on = state === "on" || state === "again";
  /** One switch at a time, so two quick taps don't fight over the camera. */
  const flip = async (f: (r: Room) => Promise<unknown>, refused: string) => { const r = room.current; if (!r || busy) return; setBusy(true); try { await f(r); } catch { if (refused) toast.error(refused); } setBusy(false); };
  const mic = () => flip((r) => r.localParticipant.setMicrophoneEnabled(!me?.mic), REFUSED), cam = () => flip((r) => r.localParticipant.setCameraEnabled(!me?.cam), REFUSED);
  // Closing the browser's own list of windows isn't an error. "detail" keeps small code sharp instead of keeping it smooth.
  const screen = () => flip((r) => r.localParticipant.setScreenShareEnabled(!me?.screen, { audio: true, resolution: VideoPresets.h1080.resolution, contentHint: "detail" }), "");
  const hand = () => flip(async (r) => {
    const id = r.localParticipant.identity, up = !hands.current.has(id); if (up) hands.current.add(id); else hands.current.delete(id);
    setTiles((all) => all.map((t) => (t.me ? { ...t, hand: up } : t)));
    await r.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ hand: up })), { reliable: true });
  }, "That didn’t reach the class. Try again.");
  const whole = () => void (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen?.())?.catch(() => {});

  const sharing = tiles.find((t) => t.screen), cams = tiles.filter((t) => t.cam), raised = tiles.filter((t) => t.hand), talking = tiles.filter((t) => t.speaking && !t.cam && !t.me);
  const canShare = canTeach && typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getDisplayMedia), canFill = typeof document !== "undefined" && document.fullscreenEnabled;
  return (
    <div ref={stage} className="relative flex h-full flex-col overflow-hidden bg-[#101418] text-white">
      <div ref={voices} className="hidden" />
      <div className="flex min-h-13 shrink-0 flex-wrap items-center gap-2 px-3 py-2 sm:px-4">
        <span role="status" className="flex items-center gap-2 text-sm text-white/75"><Users className="size-4" aria-hidden />{state === "again" ? "Reconnecting…" : on ? `${tiles.length} in the video` : state === "connecting" ? "Connecting…" : "Not connected"}</span>
        {talking.length > 0 && <span className="flex min-w-0 items-center gap-1.5 truncate rounded-full bg-white/10 px-3 py-1 text-sm"><Volume className="size-4 shrink-0" aria-hidden />{talking.slice(0, 2).map((t) => t.name.split(" ")[0]).join(", ")}</span>}
        {raised.length > 0 && <span className="flex min-w-0 items-center gap-1.5 truncate rounded-full bg-[#f5c451] px-3 py-1 text-sm font-medium text-[#2b2005]"><Hand className="size-4 shrink-0" aria-hidden />{raised.slice(0, 3).map((t) => (t.me ? "You" : t.name.split(" ")[0])).join(", ")}{raised.length > 3 && ` and ${raised.length - 3} more`}</span>}
        <span className="ml-auto flex items-center gap-2">
          {silent && on && <Button size="sm" onClick={() => void room.current?.startAudio().then(() => setSilent(false)).catch(() => {})}><Volume aria-hidden />Turn on sound</Button>}
          {canTeach && on && tiles.some((t) => !t.teacher && t.mic) && <Button size="sm" variant="secondary" disabled={mute.pending} onClick={() => mute.run(() => muteStudents({ id: classId }))}><MicOff aria-hidden />Mute everyone</Button>}
        </span>
      </div>

      <div className="relative min-h-0 flex-1">
        {state === "off" ? <Middle icon={<VideoOff className="size-8" aria-hidden />} title="The live screen is closed" text={why}><Button onClick={() => { setState("connecting"); setRound((n) => n + 1); }}>Join again</Button></Middle>
          : sharing ? <>
            <div className="size-full"><Picture track={sharing.screen!} whole /></div>
            {!full && <p className="absolute top-2 left-3 rounded-full bg-black/60 px-3 py-1 text-sm">{sharing.me ? "You are sharing your screen" : `${sharing.name}’s screen`}</p>}
            {cams.length > 0 && <div className="absolute right-3 bottom-3 flex gap-2">{cams.slice(0, 2).map((t, i) => <Face key={t.id} t={t} className={cx("h-20 w-28 sm:h-28 sm:w-44", i > 0 && "max-sm:hidden")} />)}</div>}
          </> : cams.length > 0 ? <div className={cx("grid size-full auto-rows-fr gap-2 px-3 sm:px-4", cams.length === 1 ? "grid-cols-1" : cams.length <= 4 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 lg:grid-cols-3")}>{cams.slice(0, MOST).map((t) => <Face key={t.id} t={t} />)}</div>
            : <Middle icon={visible && state === "connecting" ? <span className="size-8 animate-spin rounded-full border-3 border-white/20 border-t-white motion-reduce:animate-none" /> : <Video className="size-8" aria-hidden />} title={state === "connecting" ? "Opening the live screen" : canTeach ? "You’re live" : className}
              text={state === "connecting" ? "This takes a few seconds." : canTeach ? "Your class can hear you. Share your screen or turn on your camera when you’re ready." : "You can hear your teacher. Their screen shows up here when they share it."}>
              {canTeach && on && <>{canShare && <Button disabled={busy} onClick={() => void screen()}><ScreenShare aria-hidden />Share screen</Button>}<Button variant="secondary" disabled={busy} onClick={() => void cam()}><Video aria-hidden />Turn on camera</Button></>}
            </Middle>}
      </div>

      <div className="flex shrink-0 items-start justify-center gap-1.5 px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:gap-3">
        <Control label={me?.mic ? "Mute" : "Unmute"} on={Boolean(me?.mic)} off={!on || busy} onClick={() => void mic()}>{me?.mic ? <Mic aria-hidden /> : <MicOff aria-hidden />}</Control>
        <Control label={me?.cam ? "Stop camera" : "Camera"} on={Boolean(me?.cam)} off={!on || busy} onClick={() => void cam()}>{me?.cam ? <Video aria-hidden /> : <VideoOff aria-hidden />}</Control>
        {canShare && <Control label={me?.screen ? "Stop sharing" : "Share screen"} on={Boolean(me?.screen)} off={!on || busy} onClick={() => void screen()}><ScreenShare aria-hidden /></Control>}
        {!canTeach && <Control label={me?.hand ? "Lower hand" : "Raise hand"} on={Boolean(me?.hand)} off={!on || busy} onClick={() => void hand()}><Hand aria-hidden /></Control>}
        {canFill && <Control label={full ? "Exit full screen" : "Full screen"} on={false} off={false} onClick={whole}>{full ? <Minimize aria-hidden /> : <Maximize aria-hidden />}</Control>}
      </div>
    </div>
  );
}

function Middle({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children?: ReactNode }) {
  return <div className="grid size-full place-items-center px-6 text-center"><div className="max-w-md"><span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white/8 text-white/80">{icon}</span><h2 className="mt-5 text-xl text-white">{title}</h2><p className="mt-2 text-white/70">{text}</p><div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div></div></div>;
}
function Face({ t, className }: { t: Tile; className?: string }) {
  return (
    <div className={cx("relative min-h-0 overflow-hidden rounded-2xl bg-white/8 ring-2 transition-shadow", t.speaking ? "ring-[#4db6ac]" : "ring-transparent", className)}>
      {t.cam ? <Picture track={t.cam} mirror={t.me} /> : <Avatar name={t.name} />}
      <span className="absolute bottom-2 left-2 flex max-w-[90%] items-center gap-1.5 truncate rounded-full bg-black/60 px-2.5 py-0.5 text-sm">{!t.mic && <MicOff className="size-3.5 shrink-0" aria-label="Muted" />}<span className="truncate">{t.me ? "You" : t.name}</span></span>
    </div>
  );
}
function Control({ label, on, off, onClick, children }: { label: string; on: boolean; off: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={on} disabled={off} onClick={onClick} className="group flex w-17 cursor-pointer flex-col items-center gap-1.5 text-xs text-white/75 disabled:cursor-default disabled:opacity-45 sm:w-20"><span className={cx("grid size-12 place-items-center rounded-full transition-[background-color,scale] group-active:scale-95 [&_svg]:size-5.5", on ? "bg-white text-[#101418]" : "bg-white/12 text-white group-enabled:group-hover:bg-white/20")}>{children}</span><span className="whitespace-nowrap">{label}</span></button>;
}
