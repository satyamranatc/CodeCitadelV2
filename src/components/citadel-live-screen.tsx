"use client";
import { ConnectionQuality, ConnectionState, DisconnectReason, LocalVideoTrack, ParticipantEvent, Room, RoomEvent, Track, VideoPreset, type Participant, type RemoteTrack } from "livekit-client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { plural } from "@/lib/format";
import { cameraPlan, CORNER, fit, moveSpot, PLAIN, readTaste, screenPlan, spotAt, type Taste } from "@/lib/live-fit";
import { muteStudents } from "@/server/actions/live";
import type { LiveState } from "@/server/live";
import { useAction } from "./client";
import { closeLive, liveDo, setVideo, useLiveDock, type LiveClass } from "./live-dock-store";
import { Hand, Maximize, Mic, MicOff, Minimize, PopOut, ScreenShare, Settings, Users, Video, VideoOff, Volume, X } from "./icons";
import { Avatar, Button, cx, LiveDot } from "./ui";

interface Tile { id: string; name: string; teacher: boolean; me: boolean; speaking: boolean; mic: boolean; /** Their turn among the raised hands, from 1. 0 when it isn't up. */ hand: number; cam: Track | null; screen: Track | null }
/** Pictures shown at once. Everybody else is still heard, and whoever speaks comes to the front. */
const MOST = 9;
/** How often the teacher's screen says the class is still going, and how often a small window looks for questions. */
const HERE_MS = 5 * 60_000, NEWS_MS = 10_000, TASTE = "live-taste";
const taste = () => { try { return readTaste(localStorage.getItem(TASTE)); } catch { return PLAIN; } };
const encode = (o: object) => new TextEncoder().encode(JSON.stringify(o));
const isTeacher = (p: Participant) => { try { return (JSON.parse(p.metadata || "{}") as { role?: string }).role === "teacher"; } catch { return false; } };
const shown = (p: Participant, source: Track.Source) => { const t = p.getTrackPublication(source); return t?.track && !t.isMuted ? t.track : null; };

/** Always the whole picture in its own shape. Bars at the sides are better than a line of code cut off. */
function Picture({ track, mirror, className }: { track: Track; mirror?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; track.attach(el); return () => { track.detach(el); }; }, [track]);
  return <video ref={ref} autoPlay playsInline muted className={cx("size-full object-contain", mirror && "-scale-x-100", className)} />;
}

const REFUSED = "Your browser is blocking this. Allow the camera and microphone for this site, then try again.";
/** Why the video stopped, in words for the person looking at it. */
const WHY: Partial<Record<DisconnectReason, string>> = {
  [DisconnectReason.DUPLICATE_IDENTITY]: "You opened this class in another tab or on another device, so the video moved there.",
  [DisconnectReason.PARTICIPANT_REMOVED]: "Your teacher has taken you out of this class’s video.",
  [DisconnectReason.ROOM_DELETED]: "The live class has ended.",
};

/**
 * The video of a live class: the teacher's screen, cameras and voices, inside CodeCitadel. `LiveDock` keeps it alive while people move
 * around the site, and `small` is how it looks then. Students come in muted, and what nobody looks at isn't sent, which keeps laptops cool.
 */
export default function CitadelLiveScreen({ at, small, window: own, pop, back }: { at: LiveClass; small: boolean; /** In a window of its own, over other apps. */ window: boolean; pop: () => void; back: (tab?: string) => void }) {
  const { classId, name: className, canTeach } = at, { page } = useLiveDock(), stage = useRef<HTMLDivElement>(null), room = useRef<Room | null>(null), hands = useRef(new Set<string>()), here = useRef(page);
  const [state, setState] = useState<"connecting" | "on" | "again" | "off">("connecting"), [why, setWhy] = useState(""), [round, setRound] = useState(0), [weak, setWeak] = useState(false);
  const [tiles, setTiles] = useState<Tile[]>([]), [full, setFull] = useState(false), [silent, setSilent] = useState(false), [busy, setBusy] = useState(false), [setup, setSetup] = useState(false), mute = useAction();
  useEffect(() => { here.current = page; });

  const say = useCallback((event: "joined" | "left" | "here") => {
    const url = `/api/classrooms/${classId}/live/presence`, body = JSON.stringify({ event });
    // A page that is closing can still send this one.
    if (event === "left") return void navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }));
    void fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body }).then(() => { if (event === "joined") here.current?.told(); }).catch(() => {});
  }, [classId]);

  useEffect(() => {
    let gone = false, joined = false, drawing = 0;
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
        let said: { hand?: unknown; lower?: unknown } | null; try { said = JSON.parse(new TextDecoder().decode(bytes)) as typeof said; } catch { return; }
        const on = said?.hand, mine = r.localParticipant.identity;
        // Who is a teacher is written in their pass, which our server signed, so no student can lower someone's hand.
        if (said?.lower === true && isTeacher(p) && raised.delete(mine)) { void tellHand(); return sync(); }
        if (typeof on !== "boolean" || on === raised.has(p.identity)) return;
        if (on) { raised.add(p.identity); if (canTeach) toast(`${p.name || "A student"} raised a hand`, { id: `hand:${p.identity}` }); } else raised.delete(p.identity);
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
      void r.disconnect(); r.removeAllListeners(); bin.remove(); if (room.current === r) room.current = null;
    };
  }, [classId, canTeach, round, say]);

  useEffect(() => { const on = () => setFull(document.fullscreenElement === stage.current); document.addEventListener("fullscreenchange", on); return () => document.removeEventListener("fullscreenchange", on); }, []);

  const me = tiles.find((t) => t.me), on = state === "on" || state === "again";
  /** One switch at a time, so two quick taps don't fight over the camera. */
  const flip = async (f: (r: Room) => Promise<unknown>, refused: (err: unknown) => string) => { const r = room.current; if (!r || busy) return; setBusy(true); try { await f(r); } catch (err) { const text = refused(err); if (text) toast.error(text); } setBusy(false); };
  const mic = () => flip((r) => r.localParticipant.setMicrophoneEnabled(!me?.mic), () => REFUSED), cam = () => flip(async (r) => {
    if (me?.cam) return r.localParticipant.setCameraEnabled(false);
    const like = taste(), plan = cameraPlan(canTeach, like.light);
    return r.localParticipant.setCameraEnabled(true, { resolution: { width: plan.width, height: plan.height, frameRate: plan.fps }, ...(like.cam && { deviceId: { ideal: like.cam } }) }, { videoEncoding: { maxBitrate: plan.bitrate, maxFramerate: plan.fps } });
  }, () => REFUSED);
  const screen = () => flip(async (r) => {
    if (me?.screen) return r.localParticipant.setScreenShareEnabled(false);
    const like = taste(), plan = screenPlan(like);
    return r.localParticipant.setScreenShareEnabled(true, { audio: true, selfBrowserSurface: "include", surfaceSwitching: "include", resolution: { width: plan.width, height: plan.height, frameRate: plan.fps }, contentHint: like.moving ? "motion" : "detail" }, {
      degradationPreference: like.moving ? "maintain-framerate" : "maintain-resolution",
      screenShareEncoding: { maxBitrate: plan.bitrate, maxFramerate: plan.fps }, screenShareSimulcastLayers: [new VideoPreset(1280, 720, 700_000, Math.min(10, plan.fps))],
    });
  }, (err) => (/by system/i.test(String(err)) ? "Your computer is blocking this. Allow screen recording for this app in System Settings, under Privacy & Security, then open it again." : "")); // closing the list of windows isn't an error
  const hand = () => flip(async (r) => {
    const id = r.localParticipant.identity, up = !hands.current.has(id); if (up) hands.current.add(id); else hands.current.delete(id);
    setTiles((all) => all.map((t) => (t.me ? { ...t, hand: up ? hands.current.size : 0 } : t)));
    await r.localParticipant.publishData(encode({ hand: up }), { reliable: true });
  }, () => "That didn’t reach the class. Try again.");
  const lower = (id: string) => void room.current?.localParticipant.publishData(encode({ lower: true }), { reliable: true, destinationIdentities: [id] }).catch(() => {});

  const sharing = tiles.find((t) => t.screen && !t.me) ?? tiles.find((t) => t.screen), cams = tiles.filter((t) => t.cam), raised = tiles.filter((t) => t.hand).sort((a, b) => a.hand - b.hand), talking = tiles.filter((t) => t.speaking && !t.cam && !t.me);
  // Buttons elsewhere on the site do the same as the ones here.
  useEffect(() => { Object.assign(liveDo, { mic: () => void mic(), hand: () => void hand(), lower }); });
  useEffect(() => { setVideo({ state, mic: Boolean(me?.mic), hand: Boolean(me?.hand), hands: raised.map((t) => t.id), mics: tiles.filter((t) => t.mic).map((t) => t.id).sort(), picture: Boolean((sharing && !sharing.me) || cams.some((t) => !t.me)) }); });
  /** Android turns to its side for a shared screen. An iPhone can only give the whole screen to the video itself. */
  const whole = () => {
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
    const el = stage.current, video = el?.querySelector<HTMLVideoElement & { webkitEnterFullscreen?: () => void }>("video");
    if (!el?.requestFullscreen) return video?.webkitEnterFullscreen?.();
    void el.requestFullscreen().then(() => { if (sharing && matchMedia("(pointer: coarse)").matches) return (screenTurn()?.lock?.("landscape")); }).catch(() => {});
  };
  const again = () => { setState("connecting"); setRound((n) => n + 1); };
  const canShare = canTeach && Boolean(navigator.mediaDevices?.getDisplayMedia), sound = silent && on && <Button size="sm" onClick={() => void room.current?.startAudio().then(() => setSilent(false)).catch(() => {})}><Volume aria-hidden />Turn on sound</Button>;
  const status = state === "again" ? "Reconnecting…" : on ? (weak ? "Your internet is weak" : `${tiles.length} in the video`) : state === "connecting" ? "Connecting…" : "Not connected";

  if (small) {
    const wide = Boolean(sharing && !sharing.me), seen = wide ? sharing : cams.find((t) => t.teacher && !t.me) ?? cams.find((t) => t.speaking && !t.me) ?? cams.find((t) => !t.me) ?? cams[0], picture = seen && (wide ? seen.screen! : seen.cam!);
    return (
      <div className={cx("flex flex-col overflow-hidden bg-[#101418] text-white", own ? "h-full" : "rounded-2xl")}>
        {picture && <div className={cx("relative min-h-0", own ? "flex-1" : "aspect-video")}><Picture key={picture.sid} track={picture} mirror={seen.me} />{wide && seen.cam && <div className="absolute right-2 bottom-2 size-14 overflow-hidden rounded-full ring-2 ring-white/85"><Picture track={seen.cam} className="object-cover!" /></div>}<span className="absolute bottom-2 left-2 max-w-[90%] truncate rounded-full bg-black/60 px-2.5 py-0.5 text-sm">{seen.me ? "You" : wide ? `${seen.name.split(" ")[0]}’s screen` : seen.name}</span></div>}
        {own && !picture && <div className="grid flex-1 place-items-center"><Mic className="size-10 text-white/40" aria-hidden /></div>}
        {me?.screen && <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 text-sm"><span className="min-w-0 flex-1 truncate">You are sharing your screen</span><button type="button" disabled={busy} onClick={() => void screen()} className="min-h-8 cursor-pointer rounded-md px-2 font-medium hover:bg-white/15">Stop</button></div>}
        {sound && <div className="p-2">{sound}</div>}
        {/* On the class's own page the switches are at the top already. */}
        {(own || !page) && <div className="flex items-center gap-1 py-2 pr-2 pl-3">
          <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-sm font-medium">{className}</p><Now at={at} away={!page} status={status} hand={canTeach && raised[0] ? `${raised[0].name.split(" ")[0]} raised a hand` : ""} go={back} /></div>
          {state === "off" ? <Button size="sm" onClick={again}>Join again</Button> : <>
            <Little label={me?.mic ? "Mute" : "Unmute"} on={Boolean(me?.mic)} off={!on || busy} onClick={() => void mic()}>{me?.mic ? <Mic /> : <MicOff />}</Little>
            {!canTeach && <Little label={me?.hand ? "Lower hand" : "Raise hand"} on={Boolean(me?.hand)} off={!on || busy} onClick={() => void hand()}><Hand /></Little>}
            {!own && ("documentPictureInPicture" in window || (picture && document.pictureInPictureEnabled)) && <Little label="Float over other apps" onClick={pop}><PopOut /></Little>}
            <Little label="Back to the class" onClick={() => back()}><Maximize /></Little></>}
          {!own && <Little label="Leave the video" onClick={() => { closeLive(); toast("You left the video. The class is still live.", { action: { label: "Go back", onClick: () => back() } }); }}><X /></Little>}
        </div>}
      </div>
    );
  }

  const strip = sharing ? cams.filter((t) => t.id !== sharing.id).slice(0, 4) : [];
  return (
    <div ref={stage} className="relative flex h-full flex-col overflow-hidden bg-[#101418] text-white">
      <div className="flex min-h-13 shrink-0 flex-wrap items-center gap-2 px-3 py-2 sm:px-4 short:min-h-8 short:py-1">
        <span role="status" className={cx("flex items-center gap-2 text-sm", weak && on ? "text-[#f5c451]" : "text-white/75")}><Users className="size-4" aria-hidden />{status}</span>
        {talking.length > 0 && <span className="flex min-w-0 items-center gap-1.5 truncate rounded-full bg-white/10 px-3 py-1 text-sm"><Volume className="size-4 shrink-0" aria-hidden />{talking.slice(0, 2).map((t) => t.name.split(" ")[0]).join(", ")}</span>}
        {raised.length > 0 && (canTeach ? raised.slice(0, 3).map((t) => <button key={t.id} type="button" title={`Lower ${t.name}’s hand`} onClick={() => lower(t.id)} className="flex min-w-0 cursor-pointer items-center gap-1.5 truncate rounded-full bg-[#f5c451] px-3 py-1 text-sm font-medium text-[#2b2005]"><Hand className="size-4 shrink-0" aria-hidden />{t.name.split(" ")[0]}<X className="size-3.5" aria-hidden /></button>)
          : <span className="flex min-w-0 items-center gap-1.5 truncate rounded-full bg-[#f5c451] px-3 py-1 text-sm font-medium text-[#2b2005]"><Hand className="size-4 shrink-0" aria-hidden />{raised.slice(0, 3).map((t) => (t.me ? "You" : t.name.split(" ")[0])).join(", ")}</span>)}
        {raised.length > 3 && <span className="text-sm text-white/75">and {raised.length - 3} more</span>}
        <span className="ml-auto flex items-center gap-2">
          {sound}
          {canTeach && on && tiles.some((t) => !t.teacher && t.mic) && <Button size="sm" variant="secondary" disabled={mute.pending} onClick={() => mute.run(() => muteStudents({ id: classId }))}><MicOff aria-hidden />Mute everyone</Button>}
        </span>
      </div>

      <div className="relative min-h-0 flex-1">
        {state === "off" ? <Middle icon={<VideoOff className="size-8" aria-hidden />} title="The live screen is closed" text={why}><Button onClick={again}>Join again</Button></Middle>
          : sharing ? <div className="flex size-full flex-col gap-2 lg:flex-row landscape:flex-row">
            <Talk key={sharing.id} t={sharing} />
            {/* Beside the screen, never on top of it: the last lines of code are often what is being talked about. */}
            {strip.length > 0 && <div className="flex shrink-0 justify-center gap-2 px-2 pb-1 lg:w-52 lg:flex-col lg:px-0 lg:pr-3 landscape:w-32 landscape:flex-col landscape:px-0 landscape:pr-2 lg:landscape:w-52">{strip.map((t, i) => <Face key={t.id} t={t} className={cx("aspect-video w-32 lg:w-full landscape:w-full", i > 1 && "max-lg:hidden")} />)}</div>}
          </div> : cams.length > 0 ? <Faces all={cams.slice(0, MOST)} />
            : <Middle icon={state === "connecting" ? <span className="size-8 animate-spin rounded-full border-3 border-white/20 border-t-white motion-reduce:animate-none" /> : <Video className="size-8" aria-hidden />} title={state === "connecting" ? "Opening the live screen" : canTeach ? "You’re live" : className}
              text={state === "connecting" ? "This takes a few seconds." : canTeach ? "Your class can hear you. Share your screen or turn on your camera when you’re ready." : "You can hear your teacher. Their screen shows up here when they share it."}>
              {canTeach && on && <>{canShare && <Button disabled={busy} onClick={() => void screen()}><ScreenShare aria-hidden />Share screen</Button>}<Button variant="secondary" disabled={busy} onClick={() => void cam()}><Video aria-hidden />Turn on camera</Button></>}
            </Middle>}
      </div>

      <div className="relative flex shrink-0 items-start justify-center gap-1 px-2 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:gap-3 short:pt-1.5 short:pb-1.5">
        {setup && <Setup canTeach={canTeach} room={room} close={() => setSetup(false)} />}
        <Control label={me?.mic ? "Mute" : "Unmute"} on={Boolean(me?.mic)} off={!on || busy} onClick={() => void mic()}>{me?.mic ? <Mic aria-hidden /> : <MicOff aria-hidden />}</Control>
        <Control label={me?.cam ? "Stop camera" : "Camera"} on={Boolean(me?.cam)} off={!on || busy} onClick={() => void cam()}>{me?.cam ? <Video aria-hidden /> : <VideoOff aria-hidden />}</Control>
        {canShare && <Control label={me?.screen ? "Stop sharing" : "Share screen"} on={Boolean(me?.screen)} off={!on || busy} onClick={() => void screen()}><ScreenShare aria-hidden /></Control>}
        {!canTeach && <Control label={me?.hand ? "Lower hand" : "Raise hand"} on={Boolean(me?.hand)} off={!on || busy} onClick={() => void hand()}><Hand aria-hidden /></Control>}
        <Control label="Settings" on={setup} off={!on} onClick={() => setSetup(!setup)}><Settings aria-hidden /></Control>
        {"documentPictureInPicture" in window && <span className="max-sm:hidden"><Control label="Float" on={false} off={!on} onClick={pop}><PopOut aria-hidden /></Control></span>}
        <Control label={full ? "Exit full screen" : "Full screen"} on={false} off={false} onClick={whole}>{full ? <Minimize aria-hidden /> : <Maximize aria-hidden />}</Control>
      </div>
    </div>
  );
}

const screenTurn = () => (typeof screen === "undefined" ? undefined : (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }));
/** One line under the class's name: what needs this person now, or how the video is doing. It only looks while they are on another page. */
function Now({ at, away, status, hand, go }: { at: LiveClass; away: boolean; status: string; hand: string; go: (tab?: string) => void }) {
  const { data } = useSWR(away ? `/api/live/${at.classId}` : null, async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as LiveState; }, { refreshInterval: NEWS_MS }), [last, setLast] = useState<string | null>(null);
  const live = data?.live ? data : null, theirs = live?.messages.filter((m) => !m.mine) ?? [], newest = theirs.at(-1)?.id ?? "";
  if (live && last === null) setLast(newest);
  const over = data && !data.live;
  useEffect(() => { if (over) { closeLive(); toast("The live class has ended."); } }, [over]);
  const fresh = last === null ? 0 : theirs.length - 1 - theirs.findIndex((m) => m.id === last), ask = !at.canTeach && live?.activities.some((a) => a.open && !a.mine), news = ask ? "New question" : fresh > 0 && newest !== last ? plural(fresh, "new message") : "";
  if (news) return <button type="button" onClick={() => go("discussion")} className="flex max-w-full cursor-pointer items-center gap-1.5 text-sm font-medium text-[#f5c451] hover:underline"><LiveDot /><span className="truncate">{news}</span></button>;
  return <p role="status" className={cx("truncate text-sm", hand ? "text-[#f5c451]" : "text-white/70")}>{hand || status}</p>;
}

/** The size of a box on the page, kept up to date. */
function useSize() {
  const ref = useRef<HTMLDivElement>(null), [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => { const el = ref.current; if (!el) return; const eye = new ResizeObserver(([e]) => setSize({ width: Math.floor(e!.contentRect.width), height: Math.floor(e!.contentRect.height) })); eye.observe(el); return () => eye.disconnect(); }, []);
  return [ref, size] as const;
}
/** Everyone the same size, as large as this screen allows. */
function Faces({ all }: { all: Tile[] }) {
  const [ref, { width, height }] = useSize(), f = fit(all.length, width, height);
  return <div className="size-full px-3 sm:px-4"><div ref={ref} className="flex size-full flex-wrap content-center justify-center gap-2 overflow-hidden">{f.width > 0 && all.map((t) => <Face key={t.id} t={t} style={{ width: f.width, height: f.height }} />)}</div></div>;
}
/** A shared screen, with the face of whoever is sharing it in a circle on top. The circle can be moved, sized, made large, or put away. */
function Talk({ t }: { t: Tile }) {
  const [box, size] = useSize(), [spot, setSpot] = useState(CORNER), [face, setFace] = useState<"circle" | "large" | "away">("circle");
  const large = face === "large" && t.cam, screen = t.me ? <OwnScreen track={t.screen!} /> : <Shared track={t.screen!} name={t.name} />, pill = "absolute min-h-9 cursor-pointer rounded-full bg-black/70 px-4 text-sm font-medium hover:bg-black/85";
  return (
    <div ref={box} className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
      {large ? <><Picture track={t.cam!} mirror={t.me} /><button type="button" onClick={() => setFace("circle")} className={cx(pill, "top-2 right-3")}>Back to the screen</button></> : screen}
      {!large && t.cam && size.width > 0 && (face === "away" ? <button type="button" onClick={() => setFace("circle")} className={cx(pill, "right-3 bottom-3 flex items-center gap-2")}><Video className="size-4" aria-hidden />Show {t.me ? "your camera" : t.name.split(" ")[0]}</button>
        : <Circle t={t} size={size} spot={spot} setSpot={setSpot} large={() => setFace("large")} away={() => setFace("away")} />)}
    </div>
  );
}
function Circle({ t, size: { width, height }, spot, setSpot, large, away }: { t: Tile; size: { width: number; height: number }; spot: typeof CORNER; setSpot: (s: typeof CORNER) => void; large: () => void; away: () => void }) {
  const at = spotAt(spot, width, height), [held, setHeld] = useState(false), [shown, setShown] = useState(false);
  /** Follows the finger from where it went down. The handle at its edge makes it larger instead. */
  const pull = (e: React.PointerEvent<HTMLElement>, grow: boolean) => {
    if (e.button || (!grow && (e.target as Element).closest("button"))) return;
    const el = e.currentTarget, x = e.clientX, y = e.clientY, from = spot; let moved = false;
    e.stopPropagation(); el.setPointerCapture(e.pointerId); setHeld(true);
    const move = (m: PointerEvent) => { const left = m.clientX - x, top = m.clientY - y; moved ||= Math.hypot(left, top) > 4; if (moved) setSpot(moveSpot(from, width, height, grow ? { grow: (left + top) / 1.4 } : { left, top })); };
    // A tap, where there is no pointer to hover with, shows the buttons.
    const drop = () => { setHeld(false); if (!moved && !grow) setShown((s) => !s); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", drop); el.removeEventListener("pointercancel", drop); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", drop); el.addEventListener("pointercancel", drop);
  };
  const keys: Record<string, Parameters<typeof moveSpot>[3]> = { ArrowLeft: { left: -24 }, ArrowRight: { left: 24 }, ArrowUp: { top: -24 }, ArrowDown: { top: 24 }, "+": { grow: 24 }, "=": { grow: 24 }, "-": { grow: -24 } };
  const button = "grid size-8 cursor-pointer place-items-center rounded-full bg-black/70 text-white hover:bg-black [&_svg]:size-4", seen = cx("transition-opacity group-hover:opacity-100 group-focus-within:opacity-100", shown || held ? "opacity-100" : "opacity-0 pointer-events-none group-hover:pointer-events-auto group-focus-within:pointer-events-auto");
  return (
    <div role="group" tabIndex={0} aria-label={`${t.me ? "Your" : `${t.name}’s`} camera. Arrow keys move it, plus and minus change its size.`} style={{ left: at.left, top: at.top, width: at.side, height: at.side }}
      onPointerDown={(e) => pull(e, false)} onDoubleClick={large} onKeyDown={(e) => { const by = e.target === e.currentTarget && keys[e.key]; if (by) { e.preventDefault(); setSpot(moveSpot(spot, width, height, by)); } }}
      className={cx("group absolute touch-none rounded-full outline-none select-none focus-visible:ring-4 focus-visible:ring-white", held ? "cursor-grabbing" : "cursor-grab transition-[left,top] duration-150 ease-out motion-reduce:transition-none")}>
      <div className={cx("size-full overflow-hidden rounded-full bg-[#1d2329] shadow-[0_10px_30px_rgb(0_0_0/0.45)] ring-3 transition-shadow", t.speaking ? "ring-[#4db6ac]" : "ring-white/85")}><Picture track={t.cam!} mirror={t.me} className="object-cover!" /></div>
      <div className={cx("absolute inset-x-0 -top-2 flex justify-center gap-1.5", seen)}>
        <button type="button" title="Make it large" onClick={large} className={button}><Maximize aria-hidden /><span className="sr-only">Make it large</span></button>
        <button type="button" title="Hide the camera" onClick={away} className={button}><X aria-hidden /><span className="sr-only">Hide the camera</span></button>
      </div>
      <span aria-hidden title="Change its size" onPointerDown={(e) => pull(e, true)} className={cx("absolute right-[8%] bottom-[8%] size-7 cursor-nwse-resize touch-none rounded-full border-3 border-white bg-[#4db6ac] shadow-md", seen)} />
    </div>
  );
}
/** Somebody else's screen. On a phone a whole laptop is too small to read, so it can be made larger and moved around with a finger. */
function Shared({ track, name }: { track: Track; name: string }) {
  const [near, setNear] = useState(false), box = useRef<HTMLDivElement>(null);
  return <>
    <div ref={box} tabIndex={near ? 0 : undefined} aria-label={near ? `${name}’s screen` : undefined} className="size-full overflow-auto overscroll-contain" onDoubleClick={() => setNear(!near)}><div className={near ? "h-[220%] w-[220%]" : "size-full"}><Picture track={track} /></div></div>
    <p className="pointer-events-none absolute top-2 left-3 max-w-[60%] truncate rounded-full bg-black/60 px-3 py-1 text-sm">{name}’s screen</p>
    <button type="button" aria-pressed={near} onClick={() => setNear(!near)} className="absolute top-2 right-3 min-h-8 cursor-pointer rounded-full bg-black/60 px-3 text-sm font-medium hover:bg-black/80">{near ? "Show all" : "Zoom in"}</button>
  </>;
}
/** Drawing the teacher's own screen back to them is work for nothing, and a screen inside a screen. It is there when asked for. */
function OwnScreen({ track }: { track: Track }) {
  const [show, setShow] = useState(false);
  if (show) return <><Picture track={track} /><button type="button" onClick={() => setShow(false)} className="absolute top-2 right-3 min-h-8 cursor-pointer rounded-full bg-black/60 px-3 text-sm font-medium hover:bg-black/80">Hide preview</button></>;
  return <Middle icon={<ScreenShare className="size-8" aria-hidden />} title="Your class sees your screen" text="Go on with your work. The preview is off here, so your laptop stays free for it."><Button variant="secondary" onClick={() => setShow(true)}>Show preview</Button></Middle>;
}

/** Which microphone, camera and speaker, and how the screen is sent. Kept on this device for the next class. */
function Setup({ canTeach, room, close }: { canTeach: boolean; room: RefObject<Room | null>; close: () => void }) {
  const [like, setLike] = useState(taste), [found, setFound] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    const look = () => void navigator.mediaDevices.enumerateDevices().then((all) => setFound(all.filter((d) => d.deviceId)), () => {});
    look(); navigator.mediaDevices.addEventListener("devicechange", look);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", key);
    return () => { navigator.mediaDevices.removeEventListener("devicechange", look); document.removeEventListener("keydown", key); };
  }, [close]);
  const keep = (next: Partial<Taste>) => { const all = { ...like, ...next }; setLike(all); try { localStorage.setItem(TASTE, JSON.stringify(all)); } catch { /* It holds for this class. */ } };
  const kinds = [["audioinput", "mic", "Microphone"], ["videoinput", "cam", "Camera"], ["audiooutput", "speaker", "Speaker"]] as const;
  const light = async (on: boolean) => {
    keep({ light: on });
    // Applies to the camera at once. A shared screen takes it the next time it is shared.
    const plan = cameraPlan(canTeach, on), t = room.current?.localParticipant.getTrackPublication(Track.Source.Camera)?.track;
    if (t instanceof LocalVideoTrack) await t.restartTrack({ resolution: { width: plan.width, height: plan.height, frameRate: plan.fps } }).catch(() => {});
  };
  return (
    <section aria-label="Settings" className="absolute bottom-full left-1/2 z-10 mb-1 max-h-[60dvh] w-88 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 space-y-3 overflow-y-auto rounded-2xl bg-[#1d2329] p-4 shadow-2xl ring-1 ring-white/10">
      <div className="flex items-center justify-between"><h2 className="text-base! text-white">Settings</h2><Little label="Close" onClick={close}><X /></Little></div>
      {kinds.map(([kind, key, label]) => { const list = found.filter((d) => d.kind === kind); return list.length > 0 && <label key={kind} className="block text-sm text-white/75">{label}
        <select value={list.some((d) => d.deviceId === like[key]) ? like[key] : list[0]!.deviceId} onChange={(e) => { keep({ [key]: e.target.value }); void room.current?.switchActiveDevice(kind, e.target.value).catch(() => toast.error("That device didn’t open.")); }} className="mt-1 block min-h-11 w-full rounded-lg bg-white/10 px-3 text-base text-white [&_option]:text-black">{list.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || label}</option>)}</select></label>; })}
      {!found.some((d) => d.kind === "audioinput") && <p className="text-sm text-white/75">Turn on your microphone or camera once to choose between them.</p>}
      {canTeach && <label className="flex cursor-pointer gap-3"><input type="checkbox" checked={like.moving} onChange={(e) => keep({ moving: e.target.checked })} className="mt-1 size-4.5 accent-[#4db6ac]" /><span>I’m sharing a video<span className="block text-sm text-white/65">Smooth movement instead of the sharpest text. Counts from your next share.</span></span></label>}
      <label className="flex cursor-pointer gap-3"><input type="checkbox" checked={like.light} onChange={(e) => void light(e.target.checked)} className="mt-1 size-4.5 accent-[#4db6ac]" /><span>Save power<span className="block text-sm text-white/65">{canTeach ? "A smaller picture, for heavy work beside the class or a low battery." : "A smaller picture from your camera, for a low battery or little data."}</span></span></label>
    </section>
  );
}

function Middle({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children?: ReactNode }) {
  return <div className="grid size-full place-items-center overflow-y-auto px-6 text-center"><div className="max-w-md"><span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white/8 text-white/80 short:hidden">{icon}</span><h2 className="mt-5 text-xl text-white">{title}</h2><p className="mt-2 text-white/70">{text}</p><div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div></div></div>;
}
function Face({ t, className, style }: { t: Tile; className?: string; style?: CSSProperties }) {
  return (
    <div style={style} className={cx("relative min-h-0 shrink-0 overflow-hidden rounded-2xl bg-white/8 ring-2 transition-shadow", t.speaking ? "ring-[#4db6ac]" : "ring-transparent", className)}>
      {t.cam ? <Picture track={t.cam} mirror={t.me} /> : <Avatar name={t.name} />}
      <span className="absolute bottom-2 left-2 flex max-w-[90%] items-center gap-1.5 truncate rounded-full bg-black/60 px-2.5 py-0.5 text-sm">{!t.mic && <MicOff className="size-3.5 shrink-0" aria-label="Muted" />}<span className="truncate">{t.me ? "You" : t.name}</span></span>
    </div>
  );
}
function Little({ label, on, off, onClick, children }: { label: string; on?: boolean; off?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" title={label} aria-pressed={on} disabled={off} onClick={onClick} className={cx("grid size-9 shrink-0 cursor-pointer place-items-center rounded-full transition-colors disabled:cursor-default disabled:opacity-45 [&_svg]:size-4.5", on ? "bg-white text-[#101418]" : "text-white enabled:hover:bg-white/15")}>{children}<span className="sr-only">{label}</span></button>;
}
function Control({ label, on, off, onClick, children }: { label: string; on: boolean; off: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={on} disabled={off} onClick={onClick} className="group flex w-15 cursor-pointer flex-col items-center gap-1.5 text-xs text-white/75 disabled:cursor-default disabled:opacity-45 sm:w-20"><span className={cx("grid size-12 place-items-center rounded-full transition-[background-color,scale] group-active:scale-95 [&_svg]:size-5.5 short:size-9", on ? "bg-white text-[#101418]" : "bg-white/12 text-white group-enabled:group-hover:bg-white/20")}>{children}</span><span className="text-center leading-tight sm:whitespace-nowrap short:sr-only">{label}</span></button>;
}
