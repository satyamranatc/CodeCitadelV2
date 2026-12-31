"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { plural } from "@/lib/format";
import { canStretch, CORNER, fit, moveSpot, nearlyFits, spotAt, type Taste } from "@/lib/live-fit";
import { AskPop } from "./live-ask";
import { LOOK } from "./news-cards";
import { fmtLength } from "@/lib/class-recording";
import { decide, useRecording } from "./class-recorder";
import { useUploads } from "./youtube-uploader";
import { CheerPad, Cheers } from "./live-cheer";
import { Crowd } from "./live-crowd";
import { Moments, useMicNews, Voice } from "./live-moments";
import { callStudent, NamesSetting, useCalling, useHail } from "./name-call";
import { FloatingTalk, useLiveNews } from "./live-talk";
import { keepTaste, shareRefused, taste, type Call, type Picture as Moving, type Tile } from "./live-call";
import { closeLive, liveDo, setVideo, useLiveDock, type LiveClass } from "./live-dock-store";
import { ping } from "./ping";
import { canSendScreen } from "./screen-codec";
import { Bell, Hand, Maximize, MessageCircle, Mic, MicOff, Minimize, Pause, PopOut, ScreenShare, Settings, Smile, Stretch, Video, VideoOff, Volume, X, ZoomIn, ZoomOut } from "./icons";
import { Avatar, Button, cx, LiveDot } from "./ui";

const Waiting = dynamic(() => import("./waiting-scene"), { ssr: false });
/** Around somebody's screen it is dark, so only the picture is bright. Any other time the live screen has the page's own colours. */
const DARK = { "--on": "#ffffff", "--under": "#101418", "--soft": "rgb(255 255 255 / 0.14)", "--soft-on": "#ffffff", "--lit": "#ffffff", "--lit-on": "#101418" } as CSSProperties;
const LIGHT = { "--on": "var(--ink)", "--under": "color-mix(in oklab, var(--brand-soft) 55%, var(--surface))", "--soft": "color-mix(in oklab, var(--brand) 13%, var(--surface))", "--soft-on": "var(--brand-strong)", "--lit": "var(--brand)", "--lit-on": "var(--on-brand)" } as CSSProperties;
/** Pictures shown at once. Everybody else is still heard, and whoever speaks comes to the front. */
const MOST = 9;
/** How often a small window looks for questions. */
export const handUp = (name: string, id: string) => { ping(); toast(`${name} raised a hand`, { id: `hand:${id}` }); };
/** The sharing stopped without anybody pressing the button. A browser only lets a person start it again, so here is the button for that. */
export function tellStopped(text: string, share: () => Promise<unknown>) {
  ping(); toast(text, { id: "share-stopped", duration: 30_000, action: { label: "Share again", onClick: () => void share().catch((e: unknown) => { const why = shareRefused(e); if (why) toast.error(why); }) } });
}
/** In a window of its own, over other apps, when `window` is set. */
export interface ScreenProps { at: LiveClass; small: boolean; window: boolean; pop: () => void; back: (tab?: string) => void }

/** Always the whole picture in its own shape. Bars at the sides are better than a line of code cut off. */
function Picture({ track, mirror, className, shape }: { track: Moving; mirror?: boolean; className?: string; /** Hears how wide the picture is for its height, each time that changes. */ shape?: (ratio: number) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; track.attach(el); return () => { track.detach(el); }; }, [track]);
  const told = shape && ((e: SyntheticEvent<HTMLVideoElement>) => { const v = e.currentTarget; if (v.videoHeight) shape(v.videoWidth / v.videoHeight); });
  return <video ref={ref} autoPlay playsInline muted onLoadedMetadata={told} onResize={told} className={cx("size-full object-contain", mirror && "-scale-x-100", className)} />;
}

/**
 * The video of a live class: the teacher's screen, cameras and voices, inside CodeCitadel. `LiveDock` keeps it alive while people move
 * around the site, and `small` is how it looks then. Students come in muted, and what nobody looks at isn't sent, which keeps laptops cool.
 */
export default function CitadelLiveScreen({ at, small, window: own, pop, back, call }: ScreenProps & { call: Call }) {
  const { name: className, canTeach } = at, what = at.meeting ? "meeting" : "class", { page, unread } = useLiveDock(), stage = useRef<HTMLDivElement>(null), { state, why, slow, weak, tiles, silent, busy, cameras, mic, cam, share: screen, hand, lower, mute, cheer, hear, again } = call;
  const [full, setFull] = useState(false), [setup, setSetup] = useState(false), [pad, setPad] = useState(false), view = useView();

  const { on: recording } = useRecording(), calling = useCalling(), hail = useHail(), lit = Boolean(hail && !hail.done), sends = canTeach && Boolean(call.own.screen);
  // A reload or a closed tab would stop the shared screen for everybody, so the browser asks first.
  useEffect(() => { if (!sends) return; const ask = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", ask); return () => window.removeEventListener("beforeunload", ask); }, [sends]);
  useEffect(() => { const on = () => setFull(document.fullscreenElement === stage.current); document.addEventListener("fullscreenchange", on); return () => document.removeEventListener("fullscreenchange", on); }, []);

  const me = tiles.find((t) => t.me), on = state === "on" || state === "again";
  const sharing = tiles.find((t) => t.screen && !t.me) ?? tiles.find((t) => t.screen), cams = tiles.filter((t) => t.cam), raised = tiles.filter((t) => t.hand).sort((a, b) => a.hand - b.hand), talking = tiles.filter((t) => t.speaking && !t.me);
  useMicNews(tiles, !small && on);
  // Buttons elsewhere on the site do the same as the ones here.
  useEffect(() => { Object.assign(liveDo, { mic, hand, lower, mute }); });
  useEffect(() => { setVideo({ state, mic: Boolean(me?.mic), hand: Boolean(me?.hand), hands: raised.map((t) => t.id), mics: tiles.filter((t) => t.mic).map((t) => t.id).sort(), picture: Boolean((sharing && !sharing.me) || cams.some((t) => !t.me)), wide: Boolean(sharing && !sharing.me) }); });
  /** Android turns to its side for a shared screen. An iPhone can only give the whole screen to the video itself. */
  const whole = () => {
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
    const el = stage.current, video = el?.querySelector<HTMLVideoElement & { webkitEnterFullscreen?: () => void }>("video");
    if (!el?.requestFullscreen) return video?.webkitEnterFullscreen?.();
    void el.requestFullscreen().then(() => { if (sharing && matchMedia("(pointer: coarse)").matches) return (screenTurn()?.lock?.("landscape")); }).catch(() => {});
  };
  const canShare = canTeach && (cameras ? Boolean(navigator.mediaDevices?.getDisplayMedia) : canSendScreen()), sound = silent && on && <Button data-keep size="sm" onClick={() => hear()}><Volume aria-hidden />Turn on sound</Button>;
  const status = state === "again" ? "Reconnecting…" : on ? (weak ? "Your internet is weak" : `${tiles.length} in the video`) : state === "connecting" ? (call.alone ? "Waiting for your teacher" : "Connecting…") : "Not connected";

  if (small) {
    const wide = Boolean(sharing && !sharing.me), seen = wide ? sharing : cams.find((t) => t.teacher && !t.me) ?? cams.find((t) => t.speaking && !t.me) ?? cams.find((t) => !t.me) ?? cams[0], picture = seen && (wide ? seen.screen! : seen.cam!);
    return (
      <div style={DARK} className={cx("relative flex flex-col overflow-hidden bg-[#101418] text-white", own ? "h-full" : "rounded-2xl")}>
        <Cheers small />
        {lit && <span aria-hidden className="name-light pointer-events-none absolute inset-0 z-30 rounded-[inherit]" />}
        {/* Over other apps this window is all they see. On the site there is a card for it. */}
        {lit && own && <p role="alert" className="flex items-center gap-2 bg-brand py-1.5 pr-2 pl-3 text-sm font-medium text-on-brand"><Bell filled className="size-4 shrink-0" aria-hidden /><span className="min-w-0 flex-1">You are being called</span></p>}
        {picture && <div className={cx("relative min-h-0", own ? "flex-1" : "aspect-video")}><Picture key={picture.sid} track={picture} mirror={seen.me} />{wide && seen.cam && <div className="absolute right-2 bottom-2 size-14 overflow-hidden rounded-full ring-2 ring-white/85"><Picture track={seen.cam} className="object-cover!" /></div>}<span className="absolute bottom-2 left-2 max-w-[90%] truncate rounded-full bg-black/60 px-2.5 py-0.5 text-sm">{seen.me ? "You" : wide ? `${seen.name.split(" ")[0]}’s screen` : seen.name}</span></div>}
        {own && !picture && (canTeach ? <FloatingTalk at={at} /> : <div className="grid flex-1 place-items-center"><Mic className="size-10 text-white/40" aria-hidden /></div>)}
        {/* What this person sends into the class, in one line: whether it is recorded, and their screen. */}
        <div className="flex flex-wrap items-center gap-x-2 bg-white/10 px-3 py-1.5 text-sm empty:hidden">
          {at.records && <RecordingLight className="rounded-full px-2.5 py-0.5 text-white" />}
          {me?.screen && <span className="flex min-w-40 flex-1 items-center gap-2"><span className="min-w-0 flex-1 truncate">Sharing your screen</span><button type="button" disabled={busy} onClick={screen} className="-my-1.5 min-h-11 cursor-pointer rounded-md px-2 font-medium hover:bg-white/15">Stop</button></span>}
        </div>
        {sound && <div className="p-2">{sound}</div>}
        {/* On the class's own page the switches are at the top already. */}
        {(own || !page) && <div className="flex items-center gap-1 py-2 pr-2 pl-3">
          <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-sm font-medium">{className}</p><Now at={at} away={!page} status={status} hand={canTeach && raised[0] ? `${raised[0].name.split(" ")[0]} raised a hand` : calling ? `Calling ${calling.name}` : ""} go={back} /></div>
          {state === "off" ? <Button size="sm" onClick={again}>Join again</Button> : <>
            <Little label={me?.mic ? "Mute" : "Unmute"} on={Boolean(me?.mic)} off={!on || busy} onClick={mic}>{me?.mic ? <Mic /> : <MicOff />}</Little>
            {!canTeach && <Little label={me?.hand ? "Lower hand" : "Raise hand"} on={Boolean(me?.hand)} off={!on || busy} onClick={hand}><Hand /></Little>}
            {!own && ("documentPictureInPicture" in window || (picture && document.pictureInPictureEnabled)) && <Little label="Float over other apps" onClick={pop}><PopOut /></Little>}
            <Little label={`Back to the ${what}`} onClick={() => back()}><Maximize /></Little></>}
          {!own && <Little label="Leave the video" onClick={() => { closeLive(); toast(`You left the video. The ${what} is still live${recording ? ", and its recording waits for you" : ""}.`, { action: { label: "Go back", onClick: () => back() } }); }}><X /></Little>}
        </div>}
      </div>
    );
  }

  // Over somebody's screen everything else lies on top, and goes away while nobody moves (`useQuiet` in live-room.tsx). The picture has the whole page.
  /** A student who is in, with no teacher in the video. */
  const alone = !canTeach && !sharing && !cams.length && (call.alone || (state === "on" && tiles.length > 0 && !tiles.some((t) => t.teacher)));
  const wide = Boolean(sharing && !sharing.me);
  const over = "group-data-broad/live:absolute group-data-broad/live:inset-x-0 z-20 transition-opacity duration-300 motion-reduce:transition-none group-data-quiet/live:pointer-events-none group-data-quiet/live:opacity-0";
  /** Whatever lies on somebody's screen has its own ground, so it can be read over white code as well as black. */
  const pill = wide ? "bg-[#1d2329]" : "bg-(--on)/10";
  const chat = () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); page?.chat(); };
  const asides = wide ? talking.filter((t) => t.id !== sharing?.id) : [];
  const strip = sharing ? cams.filter((t) => t.id !== sharing.id).slice(0, 4) : [];
  return (
    <div ref={stage} style={{ ...(wide ? DARK : LIGHT), ...(full && { "--bar": "0px" }) } as CSSProperties} className="relative flex h-full flex-col overflow-hidden bg-(--under) text-(--on) group-data-quiet/live:cursor-none">
      <div data-bar style={wide ? { "--soft": "#1d2329" } as CSSProperties : undefined} className={cx(over, "relative group-data-broad/live:pointer-events-none group-data-broad/live:top-(--bar) group-data-broad/live:*:pointer-events-auto", "flex min-h-13 shrink-0 flex-wrap items-center gap-2 px-3 py-2 sm:px-4 short:min-h-8 short:py-1")}>
        {/* How many are here is on the right, with their faces. */}
        <span role="status" className={cx("flex items-center gap-2 text-sm", state === "on" && !weak ? "sr-only" : wide && "rounded-full bg-[#1d2329] px-3 py-1", weak && on ? (wide ? "text-[#f5c451]" : "text-warn") : "text-(--on)/75")}>{status}</span>
        {at.records ? <RecordingLight className={cx("rounded-full px-3 py-1", pill)} /> : call.filmed && <span className={cx("flex items-center gap-2 rounded-full px-3 py-1 text-sm", pill)}><LiveDot />Your teacher is recording</span>}
        {/* Up here and not over the picture, where it would hide the first lines of code. */}
        {sharing && !sharing.me && <span className={cx("flex min-w-0 items-center gap-1.5 truncate rounded-full px-3 py-1 text-sm group-data-broad/live:hidden", pill)}><ScreenShare className="size-4 shrink-0" aria-hidden />{sharing.name.split(" ")[0]}’s screen</span>}
        {talking.length > 0 && <span className={cx("flex min-w-0 animate-[pop_200ms_ease-out] items-center gap-2 truncate rounded-full px-3 py-1 text-sm", pill)}><Voice className={wide ? "text-[#4db6ac]" : "text-brand"} /><span className="truncate"><span className="sr-only">Speaking: </span>{firsts(talking)}</span></span>}
        {raised.length > 0 && (canTeach ? raised.slice(0, 3).map((t) => <button key={t.id} type="button" title={`Lower ${t.name}’s hand`} onClick={() => lower(t.id)} className="flex min-w-0 cursor-pointer items-center gap-1.5 truncate rounded-full bg-[#f5c451] px-3 py-1 text-sm font-medium text-[#2b2005]"><Hand className="size-4 shrink-0" aria-hidden />{t.name.split(" ")[0]}<X className="size-3.5" aria-hidden /></button>)
          : <span className="flex min-w-0 items-center gap-1.5 truncate rounded-full bg-[#f5c451] px-3 py-1 text-sm font-medium text-[#2b2005]"><Hand className="size-4 shrink-0" aria-hidden />{raised.slice(0, 3).map((t) => (t.me ? "You" : t.name.split(" ")[0])).join(", ")}</span>)}
        {raised.length > 3 && <span className="text-sm text-(--on)/75">and {raised.length - 3} more</span>}
        {calling && <span role="status" className={cx("flex min-w-0 animate-[pop_200ms_ease-out] items-center gap-1.5 truncate rounded-full px-3 py-1 text-sm", pill)}><Bell className={cx("size-4 shrink-0", wide ? "text-[#4db6ac]" : "text-brand")} aria-hidden /><span className="truncate">Calling {calling.name}{calling.n > 1 && `, ${plural(calling.n, "time")}`}</span></span>}
        <span className="ml-auto flex items-center gap-2">
          {sound}
          {canTeach && on && tiles.some((t) => !t.teacher && t.mic) && <Button size="sm" variant="secondary" disabled={busy} onClick={() => mute()}><MicOff aria-hidden />Mute everyone</Button>}
          {on && tiles.length > 0 && <Crowd tiles={tiles} canTeach={canTeach} lower={lower} mute={mute} summon={(t) => callStudent(call, t)} />}
        </span>
      </div>

      <div className="relative min-h-0 flex-1">
        {state === "off" ? <Middle icon={<VideoOff className="size-8" aria-hidden />} title="The live screen is closed" text={why}><Button onClick={again}>Join again</Button></Middle>
          : sharing ? <div className="flex size-full flex-col gap-2 lg:flex-row landscape:flex-row">
            <Talk key={sharing.id} t={sharing} view={view} />
            {/* Beside the screen, never on top of it: the last lines of code are often what is being talked about. */}
            {strip.length > 0 && <div className="flex shrink-0 justify-center gap-2 px-2 pb-1 lg:w-52 lg:flex-col lg:px-0 lg:pr-3 landscape:w-32 landscape:flex-col landscape:px-0 landscape:pr-2 lg:landscape:w-52">{strip.map((t, i) => <Face key={t.id} t={t} className={cx("aspect-video w-32 lg:w-full landscape:w-full", i > 1 && "max-lg:hidden")} />)}</div>}
          </div> : cams.length > 0 ? <Faces all={cams.slice(0, MOST)} />
            : alone ? <Waiting title={why.includes("stepped out") ? "Your teacher will be back soon" : "Your teacher isn’t on screen yet"} text={`You’re in the ${what}. The screen opens here by itself as soon as your teacher is there.`} subject={className} />
            : <Middle icon={state === "connecting" ? <span className="size-8 animate-spin rounded-full border-3 border-(--on)/20 border-t-(--on) motion-reduce:animate-none" /> : <Video className="size-8" aria-hidden />} title={state === "connecting" ? why ? className : "Opening the live screen" : canTeach ? "You’re live" : className}
              text={state === "connecting" ? why || "This takes a few seconds." : canTeach ? cameras ? "Your class can hear you. Share your screen or turn on your camera when you’re ready." : canShare ? "Share your screen when you’re ready. Your class hears you when your microphone is on." : "Your class can hear you. Phones can’t share their screen from a website, so open this class on a laptop for that." : "You can hear your teacher. Their screen shows up here when they share it."}>
              {state === "connecting" && slow && <Button variant="secondary" onClick={again}>Try again now</Button>}
              {canTeach && on && <>{canShare && <Button disabled={busy} onClick={screen}><ScreenShare aria-hidden />Share screen</Button>}{cameras && <Button variant="secondary" disabled={busy} onClick={cam}><Video aria-hidden />Turn on camera</Button>}</>}
            </Middle>}
      </div>

      <Cheers />
      <Moments chat={page ? chat : undefined} />
      {/* The bar with the names is away while nobody moves. Whoever shares the screen is expected to talk; anyone else is news. */}
      {asides.length > 0 && <span className="absolute bottom-4 left-4 z-20 hidden max-w-[60%] animate-[pop_200ms_ease-out_250ms_backwards] items-center gap-2 rounded-full bg-[#1d2329] px-3 py-1 text-sm text-white ring-1 ring-white/12 ring-inset group-data-quiet/live:flex"><Voice className="text-[#4db6ac]" /><span className="truncate">{firsts(asides)}</span></span>}
      {unread > 0 && page && <button type="button" onClick={chat} className="absolute right-4 bottom-4 z-20 hidden min-h-10 cursor-pointer items-center gap-2 rounded-full bg-[#4db6ac] px-4 text-sm font-semibold text-[#06201e] shadow-lg group-data-quiet/live:flex"><MessageCircle className="size-4" aria-hidden />{plural(unread, "new message")}</button>}
      <div data-bar className={cx("relative z-20 transition-opacity duration-300 group-data-quiet/live:pointer-events-none group-data-quiet/live:opacity-0 motion-reduce:transition-none", wide && "group-data-broad/live:absolute group-data-broad/live:bottom-3 group-data-broad/live:left-1/2 group-data-broad/live:w-max group-data-broad/live:max-w-[calc(100%-1rem)] group-data-broad/live:-translate-x-1/2 group-data-broad/live:rounded-3xl group-data-broad/live:bg-[#101418] group-data-broad/live:px-3 group-data-broad/live:pb-2.5! group-data-broad/live:shadow-[0_10px_40px_rgb(0_0_0/0.4)] group-data-broad/live:ring-1 group-data-broad/live:ring-white/15 short:group-data-broad/live:bottom-2 short:group-data-broad/live:pb-1.5!", "flex shrink-0 items-start justify-center gap-1 px-2 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:gap-3 short:pt-1.5 short:pb-1.5")}>
        {pad && <CheerPad canTeach={canTeach} send={cheer} ask={() => { cheer("question"); if (!me?.hand) hand(); }} close={() => setPad(false)} />}
        {setup && <Setup canTeach={canTeach} records={Boolean(at.records)} call={call} close={() => setSetup(false)} />}
        <Control label={me?.mic ? "Mute" : "Unmute"} on={Boolean(me?.mic)} heard={Boolean(me?.mic && me.speaking)} off={!on || busy} onClick={mic}>{me?.mic ? <Mic aria-hidden /> : <MicOff aria-hidden />}</Control>
        {cameras && <Control label={me?.cam ? "Stop camera" : "Camera"} on={Boolean(me?.cam)} off={!on || busy} onClick={cam}>{me?.cam ? <Video aria-hidden /> : <VideoOff aria-hidden />}</Control>}
        {canShare && <Control label={me?.screen ? "Stop sharing" : "Share screen"} on={Boolean(me?.screen)} off={!on || busy} onClick={screen}><ScreenShare aria-hidden /></Control>}
        {!canTeach && <Control label={me?.hand ? "Lower hand" : "Raise hand"} on={Boolean(me?.hand)} off={!on || busy} onClick={hand}><Hand aria-hidden /></Control>}
        <Control label="React" on={pad} off={!on} onClick={() => { setPad(!pad); setSetup(false); }}><Smile aria-hidden /></Control>
        {wide && <><Control wide label={view.near ? "Show all" : "Zoom in"} on={view.near} off={false} onClick={view.zoom}>{view.near ? <ZoomOut aria-hidden /> : <ZoomIn aria-hidden />}</Control>{view.can && <Control wide label={view.fill ? "True shape" : "Fill screen"} on={view.fill} off={false} onClick={view.flip}><Stretch aria-hidden /></Control>}</>}
        {page && <Control label="Chat" on={false} off={false} count={unread} onClick={chat}><MessageCircle aria-hidden /></Control>}
        <Control label="Settings" on={setup} off={!on} onClick={() => { setSetup(!setup); setPad(false); }}><Settings aria-hidden /></Control>
        {"documentPictureInPicture" in window && <span className="max-sm:hidden"><Control label="Float" on={false} off={!on} onClick={pop}><PopOut aria-hidden /></Control></span>}
        <Control label={full ? "Exit full screen" : "Full screen"} on={false} off={false} onClick={whole}>{full ? <Minimize aria-hidden /> : <Maximize aria-hidden />}</Control>
      </div>
    </div>
  );
}

/** Whether the recording runs, for the one who makes it. It says why when it waits, and also shows active background YouTube uploads. */
function RecordingLight({ className }: { className?: string }) {
  const { on, hold, seconds, saving, trouble } = useRecording();
  const uploads = useUploads();
  const activeUpload = Object.values(uploads).find(
    (u) => u.state === "starting" || u.state === "uploading" || u.state === "publishing" || u.state === "cleaning",
  );
  const time = <span className="num font-semibold">{fmtLength(seconds)}</span>;
  if (!on && !saving && !trouble && !activeUpload) return null;

  const recPill = on || saving || trouble ? (
    <span
      role="status"
      className={cx(
        "inline-flex items-center gap-2 text-sm font-medium",
        on && !hold ? "bg-[#be123c]! text-white!" : hold ? "bg-amber-500/20 text-amber-200" : "",
        className,
      )}
    >
      {trouble && !on ? (
        "Not recording"
      ) : saving && !on ? (
        "Saving recording…"
      ) : hold ? (
        <>
          <Pause className="size-4 shrink-0" aria-hidden />
          <span>
            {hold === "share" ? "REC paused · waiting for screen" : hold === "net" ? "REC paused · waiting for internet" : "REC paused"}{" "}
            <span aria-hidden>{time}</span>
          </span>
        </>
      ) : (
        <>
          <LiveDot />
          <span>REC</span> <span aria-hidden>{time}</span>
        </>
      )}
    </span>
  ) : null;

  const uploadPill = activeUpload ? (
    <span role="status" className={cx("inline-flex items-center gap-1.5 text-xs font-medium", className)}>
      <span className="size-2 animate-pulse rounded-full bg-brand-mid" aria-hidden />
      {activeUpload.state === "publishing"
        ? "Adding to Lectures…"
        : activeUpload.state === "cleaning"
          ? "Cleaning local file…"
          : `YouTube ${activeUpload.percent}%`}
    </span>
  ) : null;

  return (
    <>
      {recPill}
      {uploadPill}
    </>
  );
}
/** The first two names, and how many more. */
const firsts = (all: Tile[]) => all.slice(0, 2).map((t) => t.name.split(" ")[0]).join(", ") + (all.length > 2 ? ` and ${all.length - 2} more` : "");
const screenTurn = () => (typeof screen === "undefined" ? undefined : (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }));
/** One line under the class's name: what needs this person now, or how the video is doing. It only looks while they are on another page. */
function Now({ at, away, status, hand, go }: { at: LiveClass; away: boolean; status: string; hand: string; go: (tab?: string) => void }) {
  const { data, mutate } = useLiveNews(at, away), { unread } = useLiveDock(), [last, setLast] = useState<string | null>(null), rung = useRef("");
  const live = data?.live ? data : null, theirs = live?.messages.filter((m) => !m.mine) ?? [], newest = theirs.at(-1)?.id ?? "";
  if (live && last === null) setLast(newest);
  // A class that ended while the page was away may have a new one after it, and that isn't this one.
  const over = data && (!data.live || data.id !== at.sessionId);
  useEffect(() => { if (over) { closeLive(); toast(`The live ${at.meeting ? "meeting" : "class"} has ended.`); } }, [over, at.meeting]);
  // The page under this window shows the attendance card. It looks now and then, and this has just heard of it.
  const asked = !at.canTeach && live?.roll?.open ? live.roll.key : "";
  useEffect(() => { if (asked) window.dispatchEvent(new Event(LOOK)); }, [asked]);
  const fresh = last === null ? 0 : theirs.length - 1 - theirs.findIndex((m) => m.id === last), ask = !at.canTeach && live?.activities.some((a) => a.open && !a.mine), news = ask ? "New question" : fresh > 0 && newest !== last ? plural(fresh, "new message") : "";
  useEffect(() => { if (!newest) return; if (rung.current && rung.current !== newest) ping(); rung.current = newest; }, [newest]);
  const pop = away && !at.canTeach && live && <AskPop classId={at.classId} a={live.activities[0]} away refresh={() => void mutate()} open={() => go("discussion")} />;
  if (!away && unread) return <p role="status" className="truncate text-sm text-[#f5c451]">{plural(unread, "new message")}</p>;
  // A teacher reads the comments themselves, right above this window (live-talk.tsx).
  if (news && !at.canTeach) return <>{pop}<button type="button" onClick={() => go("discussion")} className="flex max-w-full cursor-pointer items-center gap-1.5 text-sm font-medium text-[#f5c451] hover:underline"><LiveDot /><span className="truncate">{news}</span></button></>;
  return <>{pop}<p role="status" className={cx("truncate text-sm", hand ? "text-[#f5c451]" : "text-white/70")}>{hand || status}</p></>;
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
function Talk({ t, view }: { t: Tile; view: View }) {
  const [box, size] = useSize(), [spot, setSpot] = useState(CORNER), [face, setFace] = useState<"circle" | "large" | "away">("circle");
  const large = face === "large" && t.cam, screen = t.me ? <OwnScreen track={t.screen!} /> : <Shared track={t.screen!} name={t.name} view={view} />, pill = cx(PILL, "absolute min-h-9 px-4");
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
/** Its own white on its own dark, so it can be read in the light colours too. */
const PILL = "cursor-pointer rounded-full bg-[#1d2329]/90 text-sm font-medium text-white hover:bg-[#1d2329]";
/** Whether this person likes a picture that fills the whole screen better than one in its true shape with bars at the sides. */
const FILL = "live-fill", keptFill = () => { try { return localStorage.getItem(FILL) === "1"; } catch { return false; } };
/** How somebody else's screen is looked at. Kept above the picture, because its buttons are in the bar below. */
function useView() {
  const [near, setNear] = useState(false), [fill, setFill] = useState(keptFill), [can, setCan] = useState(false);
  return { near, fill, can, setCan, zoom: () => setNear(!near), flip: () => { setFill(!fill); try { localStorage.setItem(FILL, fill ? "" : "1"); } catch { /* It holds for this class. */ } } };
}
type View = ReturnType<typeof useView>;
/** Somebody else's screen. On a phone a whole laptop is too small to read, so it can be made larger and moved around with a finger. */
function Shared({ track, name, view: { near, fill, setCan, zoom } }: { track: Moving; name: string; view: View }) {
  const [box, size] = useSize(), [shape, setShape] = useState(0), space = size.height ? size.width / size.height : 0, exact = nearlyFits(shape, space), can = canStretch(shape, space) && !exact;
  useEffect(() => setCan(can), [can, setCan]);
  return <>
    <div ref={box} tabIndex={near ? 0 : undefined} aria-label={near ? `${name}’s screen` : undefined} className="size-full overflow-auto overscroll-contain" onDoubleClick={zoom}><div className={near ? "h-[220%] w-[220%]" : "size-full"}><Picture track={track} shape={setShape} className={exact || (can && fill) ? "object-fill!" : ""} /></div></div>
    {!shape && <p role="status" className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center text-(--on)/75">Opening {name.split(" ")[0]}’s screen…</p>}
    {/* With room to spare around the picture. When it has the whole page, this is in the bar below. */}
    <button type="button" aria-pressed={near} onClick={zoom} className={cx(PILL, "absolute top-2 right-3 z-10 min-h-9 px-4 group-data-broad/live:hidden")}>{near ? "Show all" : "Zoom in"}</button>
  </>;
}
/** Drawing the teacher's own screen back to them is work for nothing, and a screen inside a screen. A window or a tab is there when asked for. */
function OwnScreen({ track }: { track: Moving }) {
  const [show, setShow] = useState(false);
  if (show && !track.whole) return <><Picture track={track} /><button type="button" onClick={() => setShow(false)} className={cx(PILL, "absolute top-2 right-3 min-h-9 px-4")}>Hide preview</button></>;
  return <Middle icon={<ScreenShare className="size-8" aria-hidden />} title="Your class sees your screen" text={track.whole ? "Your whole screen is shared, so your class sees this page too while it is open. Go to the window you want to teach from." : "Go on with your work. The preview is off here, so your laptop stays free for it."}>{!track.whole && <Button variant="secondary" onClick={() => setShow(true)}>Show preview</Button>}</Middle>;
}

/** Which microphone, camera and speaker, and how the screen is sent. Kept on this device for the next class. */
function Setup({ canTeach, records, call, close }: { canTeach: boolean; records: boolean; call: Call; close: () => void }) {
  const [like, setLike] = useState(taste), [found, setFound] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    const look = () => void navigator.mediaDevices.enumerateDevices().then((all) => setFound(all.filter((d) => d.deviceId)), () => {});
    look(); navigator.mediaDevices.addEventListener("devicechange", look);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", key);
    return () => { navigator.mediaDevices.removeEventListener("devicechange", look); document.removeEventListener("keydown", key); };
  }, [close]);
  const keep = (next: Partial<Taste>) => { const all = { ...like, ...next, names: taste().names }; setLike(all); keepTaste(all); };
  const kinds = [["audioinput", "mic", "Microphone"], ["videoinput", "cam", "Camera"], ["audiooutput", "speaker", "Speaker"]] as const;
  const light = (on: boolean) => { keep({ light: on }); call.light(on); };
  return (
    <section data-keep aria-label="Settings" className="absolute bottom-full left-1/2 z-10 mb-1 max-h-[60dvh] w-88 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 space-y-3 overflow-y-auto rounded-3xl border border-line bg-surface p-5 text-ink shadow-2xl">
      <div className="flex items-center justify-between"><h2 className="text-base!">Settings</h2><button type="button" title="Close" onClick={close} className="-mr-2 grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-4.5" aria-hidden /><span className="sr-only">Close</span></button></div>
      {kinds.map(([kind, key, label]) => { const list = found.filter((d) => d.kind === kind); return list.length > 0 && (call.cameras || kind !== "videoinput") && <label key={kind} className="block text-sm text-muted">{label}
        <select value={list.some((d) => d.deviceId === like[key]) ? like[key] : list[0]!.deviceId} onChange={(e) => { keep({ [key]: e.target.value }); void call.device(kind, e.target.value).catch(() => toast.error("That device didn’t open.")); }} className="mt-1 block min-h-11 w-full rounded-xl bg-sunken px-3 text-base text-ink">{list.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || label}</option>)}</select></label>; })}
      {!found.some((d) => d.kind === "audioinput") && <p className="text-sm text-muted">Turn on your microphone once to choose between them.</p>}
      <label className="flex cursor-pointer gap-3"><input type="checkbox" checked={like.ping} onChange={(e) => { keep({ ping: e.target.checked }); ping(); }} className="mt-1 size-4.5 shrink-0 accent-brand" /><span>Sound for new messages</span></label>
      {!canTeach && <label className="flex cursor-pointer gap-3"><input type="checkbox" checked={like.aloud} onChange={(e) => keep({ aloud: e.target.checked })} className="mt-1 size-4.5 shrink-0 accent-brand" /><span>Aethria’s voice<span className="block text-sm text-muted">She asks out loud if you’re still with us. Only you hear it.</span></span></label>}
      {canTeach && <label className="flex cursor-pointer gap-3"><input type="checkbox" checked={like.moving} onChange={(e) => keep({ moving: e.target.checked })} className="mt-1 size-4.5 shrink-0 accent-brand" /><span>I’m sharing a video<span className="block text-sm text-muted">Smooth movement instead of the sharpest text. Counts from your next share.</span></span></label>}
      {canTeach && <NamesSetting />}
      {records && <>
        <label className="flex cursor-pointer gap-3"><input type="checkbox" checked={like.record} onChange={(e) => { keep({ record: e.target.checked }); decide(); }} className="mt-1 size-4.5 shrink-0 accent-brand" /><span>Record this class<span className="block text-sm text-muted">Your screen and your voice, saved on this computer. It waits while you aren’t sharing.</span></span></label>
        {like.record && <label className="flex cursor-pointer gap-3"><input type="checkbox" checked={like.fill} onChange={(e) => { keep({ fill: e.target.checked }); decide(); }} className="mt-1 size-4.5 shrink-0 accent-brand" /><span>Fill the whole video<span className="block text-sm text-muted">No bars at the sides. Your screen is made a little wider, and nothing is cut off.</span></span></label>}
      </>}
      {(canTeach || call.cameras) && <label className="flex cursor-pointer gap-3"><input type="checkbox" checked={like.light} onChange={(e) => light(e.target.checked)} className="mt-1 size-4.5 shrink-0 accent-brand" /><span>Save power<span className="block text-sm text-muted">{canTeach ? "A smaller picture, for heavy work beside the class or a low battery." : "A smaller picture from your camera, for a low battery or little data."}</span></span></label>}
    </section>
  );
}

function Middle({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children?: ReactNode }) {
  return <div className="grid size-full place-items-center overflow-y-auto px-6 text-center"><div className="max-w-md"><span className="mx-auto grid size-16 place-items-center rounded-2xl bg-(--on)/8 text-(--on)/80 short:hidden">{icon}</span><h2 className="mt-5 text-xl text-(--on)">{title}</h2><p className="mt-2 text-(--on)/70">{text}</p><div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div></div></div>;
}
function Face({ t, className, style }: { t: Tile; className?: string; style?: CSSProperties }) {
  return (
    <div style={style} className={cx("relative min-h-0 shrink-0 overflow-hidden rounded-2xl bg-(--on)/8 ring-2 transition-shadow", t.speaking ? "ring-[#4db6ac]" : "ring-transparent", className)}>
      {t.cam ? <Picture track={t.cam} mirror={t.me} /> : <Avatar name={t.name} />}
      <span className="absolute bottom-2 left-2 flex max-w-[90%] items-center gap-1.5 truncate rounded-full bg-black/60 px-2.5 py-0.5 text-sm text-white">{!t.mic ? <MicOff className="size-3.5 shrink-0 animate-[pop_200ms_ease-out]" aria-label="Muted" /> : t.speaking && <Voice className="h-3 text-[#4db6ac]" />}<span className="truncate">{t.me ? "You" : t.name}</span></span>
    </div>
  );
}
function Little({ label, on, off, onClick, children }: { label: string; on?: boolean; off?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" title={label} aria-pressed={on} disabled={off} onClick={onClick} className={cx("grid size-9 shrink-0 cursor-pointer place-items-center rounded-full transition-colors disabled:cursor-default disabled:opacity-45 [&_svg]:size-4.5", on ? "bg-white text-[#101418]" : "text-white enabled:hover:bg-white/15")}>{children}<span className="sr-only">{label}</span></button>;
}
function Control({ label, on, off, count = 0, wide, heard, onClick, children }: { label: string; on: boolean; off: boolean; /** Their own voice is coming through. */ heard?: boolean; /** Only while the picture has the whole page. */ wide?: boolean; /** Something new behind it. */ count?: number; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={on} disabled={off} onClick={onClick} className={cx("group w-15 min-w-0 cursor-pointer flex-col items-center gap-1.5 text-xs text-(--on)/85 disabled:cursor-default disabled:opacity-45 sm:w-20 short:sm:w-15", wide ? "hidden group-data-broad/live:flex" : "flex")}><span className={cx("relative grid size-12 place-items-center rounded-full transition-[background-color,scale,box-shadow] group-active:scale-95 [&_svg]:size-5.5 short:size-9", heard && "ring-4 ring-[#4db6ac]/60", on ? "bg-(--lit) text-(--lit-on)" : "bg-(--soft) text-(--soft-on) group-enabled:group-hover:brightness-95")}>{children}{count > 0 && <span className="num absolute -top-1 -right-1 grid h-5.5 min-w-5.5 place-items-center rounded-full bg-[#4db6ac] px-1.5 text-xs font-semibold text-[#06201e]">{count > 9 ? "9+" : count}<span className="sr-only"> new</span></span>}</span><span className="text-center leading-tight sm:whitespace-nowrap short:sr-only">{label}</span></button>;
}
