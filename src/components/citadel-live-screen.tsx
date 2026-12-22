"use client";
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  VideoPresets,
  type LocalParticipant,
  type Participant,
  type RemoteParticipant,
  type RemoteTrack,
  type TrackPublication,
} from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ClipboardList, Code2, Maximize, Mic, Minimize, Users, Video, Volume } from "./icons";
import { Badge, Button, LiveDot, cx } from "./ui";

interface ParticipantTile {
  identity: string;
  name: string;
  isTeacher: boolean;
  isLocal: boolean;
  speaking: boolean;
  micOn: boolean;
  camOn: boolean;
  handRaised: boolean;
  camTrack: Track | null;
  screenTrack: Track | null;
}

function isTeacherMeta(p: Participant): boolean {
  try {
    return (JSON.parse(p.metadata || "{}") as { role?: string }).role === "teacher";
  } catch {
    return false;
  }
}

function VideoSurface({
  track,
  mirror,
  contain,
  className,
}: {
  track: Track;
  mirror?: boolean;
  contain?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      className={cx("size-full", contain ? "object-contain" : "object-cover", mirror && "-scale-x-100", className)}
    />
  );
}

/**
 * Edge-to-edge full-screen native live classroom video & screen-share stage powered by LiveKit Cloud.
 * - Stays 100% inside Code Citadel (no external tabs, no Google login, no raw links).
 * - Optimized for LiveKit's free tier: adaptiveStream + dynacast + 15fps crisp screen share + students muted by default.
 * - Audio continues seamlessly in the background when students switch to Polls or Coding Lab.
 * - Automatically logs verified join/leave attendance to Code Citadel's backend.
 */
export function CitadelLiveScreen({
  classId,
  className,
  canTeach,
  livekitReady,
  visible,
  onSwitchTab,
  onPresenceChange,
}: {
  classId: string;
  className: string;
  canTeach: boolean;
  livekitReady: boolean;
  visible: boolean;
  onSwitchTab: (tab: "discussion" | "lab") => void;
  onPresenceChange: () => void;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const audioBinRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<Room | null>(null);
  const handsRef = useRef<Set<string>>(new Set());

  const [conn, setConn] = useState<ConnectionState>(ConnectionState.Disconnected);
  const [error, setError] = useState<string | null>(null);
  const [tiles, setTiles] = useState<ParticipantTile[]>([]);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(true);

  const reportPresence = useCallback(
    (event: "joined" | "left") => {
      if (canTeach) return;
      const url = `/api/classrooms/${classId}/live/presence`;
      const payload = JSON.stringify({ event });
      if (event === "left" && typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon(url, new Blob([payload], { type: "application/json" }));
        return;
      }
      void fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: payload }).then(() => {
        onPresenceChange();
      });
    },
    [canTeach, classId, onPresenceChange],
  );

  const snapshot = useCallback((room: Room) => {
    const build = (p: LocalParticipant | RemoteParticipant, isLocal: boolean): ParticipantTile => {
      const camPub = p.getTrackPublication(Track.Source.Camera) as TrackPublication | undefined;
      const scrPub = p.getTrackPublication(Track.Source.ScreenShare) as TrackPublication | undefined;
      const micPub = p.getTrackPublication(Track.Source.Microphone) as TrackPublication | undefined;
      return {
        identity: p.identity,
        name: p.name || (isLocal ? "You" : "Participant"),
        isTeacher: isTeacherMeta(p),
        isLocal,
        speaking: p.isSpeaking,
        micOn: Boolean(micPub && !micPub.isMuted),
        camOn: Boolean(camPub?.track && !camPub.isMuted),
        handRaised: handsRef.current.has(p.identity),
        camTrack: camPub?.track && !camPub.isMuted ? camPub.track : null,
        screenTrack: scrPub?.track && !scrPub.isMuted ? scrPub.track : null,
      };
    };

    const list: ParticipantTile[] = [
      build(room.localParticipant, true),
      ...[...room.remoteParticipants.values()].map((p) => build(p, false)),
    ];
    // Teachers & screen sharers first
    list.sort((a, b) => Number(Boolean(b.screenTrack)) - Number(Boolean(a.screenTrack)) || Number(b.isTeacher) - Number(a.isTeacher) || a.name.localeCompare(b.name));
    setTiles(list);

    const lp = room.localParticipant;
    setMicOn(lp.isMicrophoneEnabled);
    setCamOn(lp.isCameraEnabled);
    setScreenOn(lp.isScreenShareEnabled);
  }, []);

  const connect = useCallback(async () => {
    if (!livekitReady) return;
    setError(null);
    setConn(ConnectionState.Connecting);

    try {
      const res = await fetch(`/api/classrooms/${classId}/live/token`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { token?: string; url?: string; error?: string };
      if (!res.ok || !data.token || !data.url) {
        setError(data.error ?? "Could not connect to live video.");
        setConn(ConnectionState.Disconnected);
        return;
      }

      const room = new Room({
        // Bandwidth optimizations for free tier: auto-pause hidden/small video layers
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: {
          resolution: VideoPresets.h720.resolution,
        },
        publishDefaults: {
          simulcast: true,
          screenShareEncoding: {
            maxBitrate: 1_500_000,
            maxFramerate: 15, // Razor-sharp code/IDE text at 1/4 the bandwidth of 60fps
          },
          videoEncoding: {
            maxBitrate: 900_000,
            maxFramerate: 24,
          },
        },
      });
      roomRef.current = room;

      const sync = () => snapshot(room);

      room
        .on(RoomEvent.ConnectionStateChanged, (state) => {
          setConn(state);
          if (state === ConnectionState.Connected) {
            reportPresence("joined");
            sync();
          }
        })
        .on(RoomEvent.ParticipantConnected, sync)
        .on(RoomEvent.ParticipantDisconnected, (p) => {
          handsRef.current.delete(p.identity);
          sync();
        })
        .on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
          if (track.kind === Track.Kind.Audio && audioBinRef.current) {
            const el = track.attach();
            el.autoplay = true;
            audioBinRef.current.appendChild(el);
          }
          sync();
        })
        .on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
          track.detach().forEach((el) => el.remove());
          sync();
        })
        .on(RoomEvent.TrackMuted, sync)
        .on(RoomEvent.TrackUnmuted, sync)
        .on(RoomEvent.LocalTrackPublished, sync)
        .on(RoomEvent.LocalTrackUnpublished, sync)
        .on(RoomEvent.ActiveSpeakersChanged, sync)
        .on(RoomEvent.AudioPlaybackStatusChanged, () => {
          setAudioUnlocked(room.canPlaybackAudio);
        })
        .on(RoomEvent.DataReceived, (payload, participant) => {
          try {
            const msg = JSON.parse(new TextDecoder().decode(payload)) as { type?: string; on?: boolean };
            if (msg.type === "hand" && participant) {
              if (msg.on) {
                handsRef.current.add(participant.identity);
                if (canTeach) toast.info(`${participant.name || "A student"} raised their hand`);
              } else {
                handsRef.current.delete(participant.identity);
              }
              sync();
            }
          } catch {
            // ignore non-JSON data messages
          }
        });

      await room.connect(data.url, data.token);
      setAudioUnlocked(room.canPlaybackAudio);

      // Teachers start with mic on by default; students join muted (saves 80%+ free-tier bandwidth)
      if (canTeach) {
        await room.localParticipant.setMicrophoneEnabled(true).catch(() => {
          toast.info("Allow microphone permission when you're ready to speak.");
        });
      }
      sync();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to live video.");
      setConn(ConnectionState.Disconnected);
    }
  }, [canTeach, classId, livekitReady, reportPresence, snapshot]);

  // Connect once when livekitReady is true; keep connected in background while switching tabs
  useEffect(() => {
    if (!livekitReady) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void connect();
    });
    return () => {
      cancelled = true;
      reportPresence("left");
      roomRef.current?.disconnect();
      roomRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livekitReady, classId]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleMic = async () => {
    const room = roomRef.current;
    if (!room) return;
    try {
      await room.localParticipant.setMicrophoneEnabled(!micOn);
      snapshot(room);
    } catch {
      toast.error("Microphone permission was denied.");
    }
  };

  const toggleCam = async () => {
    const room = roomRef.current;
    if (!room) return;
    try {
      await room.localParticipant.setCameraEnabled(!camOn);
      snapshot(room);
    } catch {
      toast.error("Camera permission was denied.");
    }
  };

  const toggleScreen = async () => {
    const room = roomRef.current;
    if (!room || !canTeach) return;
    try {
      await room.localParticipant.setScreenShareEnabled(!screenOn, {
        audio: true,
        resolution: VideoPresets.h1080.resolution,
      });
      snapshot(room);
    } catch {
      // User cancelled browser screen picker
    }
  };

  const toggleHand = async () => {
    const room = roomRef.current;
    if (!room) return;
    const next = !handRaised;
    setHandRaised(next);
    if (next) handsRef.current.add(room.localParticipant.identity);
    else handsRef.current.delete(room.localParticipant.identity);
    const bytes = new TextEncoder().encode(JSON.stringify({ type: "hand", on: next }));
    await room.localParticipant.publishData(bytes, { reliable: true }).catch(() => {});
    snapshot(room);
  };

  const toggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) await el.requestFullscreen?.().catch(() => {});
    else await document.exitFullscreen?.().catch(() => {});
  };

  const unlockAudio = async () => {
    const room = roomRef.current;
    if (!room) return;
    await room.startAudio().catch(() => {});
    setAudioUnlocked(room.canPlaybackAudio);
  };

  const screenTile = tiles.find((t) => t.screenTrack);
  const cameraTiles = tiles.filter((t) => t.camTrack);
  const raisedHands = tiles.filter((t) => t.handRaised);

  if (!livekitReady) {
    return (
      <div className={cx("flex h-full items-center justify-center p-6", !visible && "hidden")}>
        <div className="max-w-lg rounded-2xl border border-line bg-surface p-6 text-center space-y-3">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
            <Video className="size-6" aria-hidden />
          </span>
          <h2 className="text-xl text-ink">Enable Native Edge-to-Edge Live Video</h2>
          <p className="text-sm text-muted">
            Add your free LiveKit Cloud keys (<code className="font-mono">LIVEKIT_URL</code>, <code className="font-mono">LIVEKIT_API_KEY</code>, <code className="font-mono">LIVEKIT_API_SECRET</code>) to <code className="font-mono">.env.local</code> and Vercel to stream full-screen inside Code Citadel with automatic attendance tracking.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={stageRef} className={cx("relative flex h-full w-full flex-col overflow-hidden bg-[#0b0d14] text-white", !visible && "hidden")}>
      {/* Hidden audio bin keeps teacher audio alive even when switching to Class or Lab tab */}
      <div ref={audioBinRef} className="hidden" />

      {/* Floating Top Overlay Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-black/75 via-black/35 to-transparent px-4 py-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <Badge tone="danger"><LiveDot />{conn === ConnectionState.Connected ? "Live Screen" : conn}</Badge>
          <span className="rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md">
            {className}
          </span>
          <span className="num inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md">
            <Users className="size-3.5" aria-hidden />
            {tiles.length} in room
          </span>
          {raisedHands.length > 0 && canTeach && (
            <span className="rounded-full bg-amber-400/90 px-3 py-1 text-xs font-semibold text-black">
              ✋ {raisedHands.map((h) => h.name.split(" ")[0]).join(", ")}
            </span>
          )}
        </div>

        {/* Citadel Quick Switcher Overlay (also works inside browser Fullscreen!) */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {!audioUnlocked && (
            <button
              type="button"
              onClick={unlockAudio}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-semibold text-black shadow-sm"
            >
              <Volume className="size-3.5" aria-hidden />
              Enable class audio
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen?.();
              onSwitchTab("discussion");
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/22"
          >
            <ClipboardList className="size-3.5" aria-hidden />
            Polls &amp; Chat
          </button>
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen?.();
              onSwitchTab("lab");
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/22"
          >
            <Code2 className="size-3.5" aria-hidden />
            Coding Lab
          </button>
        </div>
      </div>

      {/* Main Edge-to-Edge Video / Screen Share Canvas */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        {error ? (
          <div className="max-w-md rounded-2xl border border-white/15 bg-white/8 p-6 text-center backdrop-blur-md space-y-3">
            <p className="font-semibold text-white">Couldn&rsquo;t connect to live video</p>
            <p className="text-sm text-white/70">{error}</p>
            <Button size="sm" onClick={() => void connect()}>Try again</Button>
          </div>
        ) : screenTile?.screenTrack ? (
          <>
            {/* 100% Edge-to-Edge Shared Screen */}
            <VideoSurface track={screenTile.screenTrack} contain className="h-full w-full bg-black" />
            <div className="pointer-events-none absolute top-14 left-4 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md">
              {screenTile.name} is presenting
            </div>
            {/* Floating Picture-in-Picture Camera Tile */}
            {cameraTiles.length > 0 && (
              <div className="absolute right-4 bottom-20 z-10 flex gap-2">
                {cameraTiles.slice(0, 2).map((t) => (
                  <div
                    key={t.identity}
                    className={cx(
                      "relative h-28 w-40 overflow-hidden rounded-2xl border bg-[#161925] shadow-lg sm:h-32 sm:w-48",
                      t.speaking ? "border-brand-mid ring-2 ring-brand-mid/60" : "border-white/20",
                    )}
                  >
                    <VideoSurface track={t.camTrack!} mirror={t.isLocal} />
                    <span className="absolute bottom-1.5 left-2 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-medium">
                      {t.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : cameraTiles.length > 0 ? (
          <div
            className={cx(
              "grid h-full w-full gap-2 p-3 pt-14 pb-20",
              cameraTiles.length === 1
                ? "grid-cols-1"
                : cameraTiles.length === 2
                  ? "grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
            )}
          >
            {cameraTiles.map((t) => (
              <div
                key={t.identity}
                className={cx(
                  "relative overflow-hidden rounded-2xl border bg-[#161925]",
                  t.speaking ? "border-brand-mid ring-2 ring-brand-mid/60" : "border-white/12",
                )}
              >
                <VideoSurface track={t.camTrack!} mirror={t.isLocal} />
                <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/65 px-3 py-1 text-xs font-medium backdrop-blur-md">
                  <span>{t.name}</span>
                  {t.isTeacher && <span className="text-brand-pale">· Host</span>}
                  {!t.micOn && <span className="text-white/60">· Muted</span>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="grid size-20 place-items-center rounded-3xl bg-brand/20 text-brand-pale ring-1 ring-brand/40">
              <Video className="size-9" aria-hidden />
            </div>
            <div className="max-w-md space-y-1.5">
              <h2 className="text-xl font-semibold text-white">
                {conn === ConnectionState.Connected
                  ? canTeach
                    ? "You’re live — share your screen or camera"
                    : "Connected to live classroom audio"
                  : "Connecting to Citadel Live..."}
              </h2>
              <p className="text-sm text-white/70">
                {canTeach
                  ? "Click Share Screen below for crisp 1080p code presentation, or turn on your camera. Students stay muted by default to keep bandwidth ultra-light."
                  : "Your attendance is tracked automatically. When your teacher shares their screen or camera, it appears edge-to-edge right here."}
              </p>
            </div>
            {canTeach && conn === ConnectionState.Connected && (
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <Button onClick={toggleScreen}>Share Screen</Button>
                <Button variant="secondary" onClick={toggleCam}>Turn on Camera</Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Bottom Citadel Control Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 py-3.5">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#121521]/90 px-3 py-2 shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={toggleMic}
            className={cx(
              "inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition active:scale-95",
              micOn ? "bg-white/15 text-white hover:bg-white/25" : "bg-rose-600/90 text-white hover:bg-rose-500",
            )}
          >
            <Mic className="size-4" aria-hidden />
            {micOn ? "Mic On" : "Muted"}
          </button>

          <button
            type="button"
            onClick={toggleCam}
            className={cx(
              "inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition active:scale-95",
              camOn ? "bg-white/15 text-white hover:bg-white/25" : "bg-white/8 text-white/80 hover:bg-white/18",
            )}
          >
            <Video className="size-4" aria-hidden />
            {camOn ? "Cam On" : "Cam Off"}
          </button>

          {canTeach && (
            <button
              type="button"
              onClick={toggleScreen}
              className={cx(
                "inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition active:scale-95",
                screenOn ? "bg-brand text-white hover:bg-brand-strong" : "bg-white/12 text-white hover:bg-white/22",
              )}
            >
              <span>{screenOn ? "Stop Sharing" : "Share Screen"}</span>
            </button>
          )}

          {!canTeach && (
            <button
              type="button"
              onClick={toggleHand}
              className={cx(
                "inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition active:scale-95",
                handRaised ? "bg-amber-400 text-black" : "bg-white/10 text-white hover:bg-white/20",
              )}
            >
              <span>✋</span>
              <span>{handRaised ? "Hand Raised" : "Raise Hand"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20 active:scale-95"
          >
            {isFullscreen ? <Minimize className="size-4" aria-hidden /> : <Maximize className="size-4" aria-hidden />}
            <span className="max-sm:hidden">{isFullscreen ? "Exit" : "Fullscreen"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
