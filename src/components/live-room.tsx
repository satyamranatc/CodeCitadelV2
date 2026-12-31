"use client";
import { createContext, memo, use, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import useSWR from "swr";
import { fmtTimeShort, plural } from "@/lib/format";
import { meetPath } from "@/lib/meeting";
import { classSign, newer, type Signal } from "@/lib/live-sync";
import { answerLive, askQuestion, closeQuestion, draftWithAi, endLive, joinLive, markLiveAnswer, sayLive, startLive, unsayLive } from "@/server/actions/live";
import type { LiveRoom as Room, LiveState } from "@/server/live";
import type { LiveCode, LiveCodes } from "@/server/live-lab";
import { ActionButton, CodeInput, failed, useAction } from "./client";
import { ThemeToggle } from "./theme-toggle";
import { ChevronLeft, ChevronRight, ClipboardList, Code2, Hand, MessageCircle, Mic, MicOff, Plus, Send, Trash2, Video, X } from "./icons";
import Link from "./link";
import { AskPop } from "./live-ask";
import { LiveCheckIn } from "./live-check-in";
import { showMoment } from "./live-moments";
import { WaitingRoom } from "./waiting-room";
import { closeLive, liveDo, openLive, setPage, setSlot, setUnread, useLiveVideo } from "./live-dock-store";
import { useHail } from "./name-call";
import { within } from "./live-call";
import { ping } from "./ping";
import { RollCall, RollDesk } from "./roll-call";
import { SavedRecordings } from "./saved-recordings";
import { LabTab, type Shared } from "./live-lab";
import { RoadArt } from "./roadmap-art";
import { Avatar, Badge, Button, cx, Empty, Field, LinkButton, LiveDot, Meter, Panel } from "./ui";
import { Words } from "./words";
import { usePeers } from "./use-peers";

/** How long a student's direct line to the teacher must hold before the stream is let go, and how often the server is asked while it holds. */
const HOLDS_MS = 3000, SURE_MS = 60_000, MARKS_MS = 8000;

type Activity = Room["activities"][number];

const fetcher = async (url: string) => { const r = await fetch(url, { signal: within(10_000) }); if (!r.ok) throw new Error(); return (await r.json()) as LiveState & { shared?: LiveCodes }; };
/** Everyone's latest code in the class lab. Opening another lab starts it again. */
function merge(old: Shared | null, next: LiveCodes): Shared {
  const by = old?.key === next.key ? { ...old.by } : {};
  for (const c of next.codes) if (newer(c, by[c.user])) by[c.user] = c;
  return { key: next.key, by };
}

/** Code can arrive many times a second from a full class. The first piece shows at once, the rest a few times a second. */
const DRAW_MS = 80;
/**
 * While a class is live, one open stream brings every change, and the code in its lab as people type.
 * Browsers that can reach each other also send code directly, which is quicker and costs the server nothing. A student whose
 * line to the teacher's screen is open lets the stream go: an open stream keeps a server running for the whole class. That screen
 * says when something changed, and the student's asks for it. If the line drops, the stream is opened again at once.
 * If a network blocks streams it asks every 5 seconds instead. Hidden tabs do neither, except the
 * teacher's: they show their code in another window, and still want to hear that someone has written.
 */
function useLive(classId: string, me: string, canTeach: boolean, initial: LiveState) {
  const [streaming, setStreaming] = useState(false), [direct, setDirect] = useState(false), [shared, setShared] = useState<Shared | null>(null);
  const inbox = useRef<LiveCodes[]>([]), drawing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const take = useCallback((next: LiveCodes) => {
    inbox.current.push(next);
    const draw = () => {
      drawing.current = undefined;
      const all = inbox.current; inbox.current = [];
      if (!all.length) return;
      setShared((o) => all.reduce<Shared | null>(merge, o));
      drawing.current = setTimeout(draw, DRAW_MS);
    };
    if (!drawing.current) draw();
  }, []);
  useEffect(() => () => { clearTimeout(drawing.current); drawing.current = undefined; }, []);
  const { data = initial, error, mutate } = useSWR(`/api/live/${classId}?lab=1`, fetcher, { refreshInterval: streaming ? 0 : direct ? SURE_MS : 5000, fallbackData: initial, onSuccess: (d) => { if (d.shared) take(d.shared); } });
  const live = data.live, lab = data.live ? data.lab?.key ?? "" : "", host = data.live && data.host === me;

  const asking = useRef<ReturnType<typeof setTimeout>>(undefined), labNow = useRef(lab);
  // A student's screen says it has sent something. The stream usually brings it first, so this only asks when it hasn't.
  // To students the teacher's screen says the same, and they ask at slightly different times.
  const onNudge = useCallback(() => { asking.current ??= setTimeout(() => { asking.current = undefined; void mutate(); }, canTeach ? 500 : 100 + Math.random() * 900); }, [mutate, canTeach]);
  // Only for the lab that is open now: a late message must not bring an old one back.
  const onCode = useCallback((key: string, c: LiveCode) => { if (key === labNow.current) take({ key, codes: [c] }); }, [take]);
  const peers = usePeers({ classId, me, host, on: live && (host || !canTeach), onCode, onNudge });
  const meet = useRef(peers.meet), { tab, nudge } = peers, lined = live && !canTeach && peers.ready.length > 0, sign = classSign(data);
  useEffect(() => { if (host) nudge(); }, [host, nudge, sign]);
  useEffect(() => {
    if (!lined) return;
    const t = setTimeout(() => setDirect(true), HOLDS_MS);
    return () => { clearTimeout(t); setDirect(false); };
  }, [lined]);
  // Marks for code arrive a little after it is sent, and the teacher's screen doesn't say so while the question is open.
  const marking = direct && data.live && data.activities.some((a) => a.mine?.pending);
  useEffect(() => { if (!marking) return; const t = setInterval(() => void mutate(), MARKS_MS); return () => clearInterval(t); }, [marking, mutate]);
  useEffect(() => { meet.current = peers.meet; labNow.current = lab; });

  useEffect(() => {
    if (!live) return;
    // One look after letting go, for anything that changed in between.
    if (direct) return void mutate();
    let source: EventSource | undefined, silent: ReturnType<typeof setTimeout> | undefined, blocked = false;
    const stop = () => { clearTimeout(silent); source?.close(); source = undefined; setStreaming(false); };
    const start = () => {
      if (source || blocked || (document.hidden && !canTeach)) return;
      source = new EventSource(`/api/live/${classId}/stream?lab=1&tab=${tab}`);
      silent = setTimeout(() => { blocked = true; stop(); }, 10_000);
      source.onmessage = (e) => { clearTimeout(silent); clearTimeout(asking.current); asking.current = undefined; setStreaming(true); void mutate(JSON.parse(e.data) as LiveState, { revalidate: false }); };
      source.addEventListener("code", (e) => take(JSON.parse((e as MessageEvent<string>).data) as LiveCodes));
      source.addEventListener("peer", (e) => meet.current(JSON.parse((e as MessageEvent<string>).data) as Signal));
      source.onerror = () => setStreaming(false); // it reconnects by itself; asking covers the gap
    };
    const visible = () => (document.hidden && !canTeach ? stop() : start());
    start();
    document.addEventListener("visibilitychange", visible);
    return () => { document.removeEventListener("visibilitychange", visible); clearTimeout(asking.current); asking.current = undefined; stop(); };
  }, [live, direct, classId, mutate, take, tab, canTeach]);
  return { data, error, mutate, shared, peers };
}

/** Left alone, each failed look waits twice as long as the one before, up to many minutes, and the class would start without the student. */
const LOBBY_RETRY_MS = 4000;
/** Before a class: the teacher starts it, and students wait. */
export function LiveLobby({ classId, teacherName, subject, schedule, begins = null, video, canTeach, archived }: { classId: string; teacherName: string; /** The names of the class and what it teaches, for the quizzes. */ subject: string; schedule: string; /** When today's class starts, if it is still to come or on now. */ begins?: number | null; /** Whether there is video as well as questions and the lab. */ video: boolean; canTeach: boolean; archived: boolean }) {
  const router = useRouter(), { data, mutate } = useSWR(`/api/live/${classId}`, fetcher, { refreshInterval: 10_000, refreshWhenHidden: !canTeach, onErrorRetry: (_err, _key, _config, again, o) => void setTimeout(() => void again(o), LOBBY_RETRY_MS) }), live = data?.live;
  // The teacher goes in. A student gets a button in the waiting room: somebody may be sitting in the classroom, only looking around.
  const waits = !canTeach && !archived;
  useEffect(() => { if (live && !waits) router.replace(`/live/${classId}`); }, [live, waits, classId, router]);
  if (waits) return <WaitingRoom classId={classId} live={Boolean(live)} begins={begins} teacherName={teacherName} schedule={schedule} subject={subject} />;
  return (
    <Panel className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:gap-8 sm:p-8">
      <RoadArt name="editor" className="size-20 shrink-0 sm:size-28" />
      <div className="min-w-0 flex-1">
        <h2 className="text-2xl">{canTeach ? "Start a live class" : "No class right now"}</h2>
        <p className="mt-1 max-w-[60ch] text-muted">{canTeach ? archived ? "This class is archived. Restore it in Settings to go live." : `${video ? "Your screen and voice, questions" : "Questions"}, chat and a coding lab in one place. Students get a notification, and attendance marks itself as they join. For students in the room, press Attendance and ask.` : `When ${teacherName} starts the class, this page takes you there by itself.`}</p>
        {schedule && <p className="mt-2 text-sm font-medium">{schedule}</p>}
        {canTeach && !archived && <div className="mt-5"><StartForm classId={classId} refresh={() => void mutate()} /></div>}
      </div>
    </Panel>
  );
}

/** A meeting anybody with its link is in, instead of a class. `guest` is somebody without an account. */
export interface Meet { code: string; guest: boolean }
/** True inside a meeting, for the few words that speak of a class or its students. */
const InMeeting = createContext(false);
export type LiveTab = "screen" | "discussion" | "lab";
/** The live class, on a page of its own: edge-to-edge video screen, questions/chat, and coding lab. All stay mounted so audio & typing never drop. */
export function LiveRoom({
  classId,
  className,
  me,
  initial,
  canTeach,
  hasAi,
  livekitReady = false,
  records = false,
  meet,
  tab: first,
}: {
  classId: string;
  className: string;
  me: string;
  initial: LiveState;
  canTeach: boolean;
  hasAi: boolean;
  livekitReady?: boolean;
  /** May record the class on this computer. */
  records?: boolean;
  meet?: Meet;
  tab: LiveTab;
}) {
  const { data, error, mutate, shared, peers } = useLive(classId, me, canTeach, initial), { nudge } = peers;
  // Also tells the teacher's screen directly, in case the two are on different servers.
  const refresh = useCallback(() => { if (!canTeach) nudge(); return mutate(); }, [mutate, nudge, canTeach]);
  const [tab, setTab] = useState<LiveTab>(first), room = data.live ? data : null, { pending: joining, run: joins } = useAction();
  // Opening the page is only looking around: somebody may be sitting in the classroom. Joining is a button, and from then on they are in, also after a reload.
  // Another server may still say "not joined" for a second, which must not take the video away again.
  const [came, setCame] = useState(""), inside = canTeach || Boolean(room && (room.joined || came === room.id));
  if (room?.joined && came !== room.id) setCame(room.id);
  const last = room?.messages.findLast((m) => !m.mine)?.id ?? "", current = room?.activities.find((a) => a.open)?.id ?? "";
  // What was already there when Class was last on screen. Anything else gets a dot while another tab is open.
  const [read, setRead] = useState({ last, current });
  if (tab === "discussion" && (read.last !== last || read.current !== current)) setRead({ last, current });
  // Messages from others that came in while the chat was out of sight.
  const messages = room?.messages, theirs = messages?.filter((m) => !m.mine) ?? [], unread = tab === "discussion" ? 0 : theirs.length - 1 - theirs.findIndex((m) => m.id === read.last), heard = useRef(theirs.at(-1)?.at ?? 0), [wanted, setWanted] = useState(0);
  useEffect(() => { setUnread(unread); return () => setUnread(0); }, [unread]);
  // By time and not by id, so a message that is taken back never makes an older one new again.
  useEffect(() => {
    const fresh = (messages ?? []).filter((m) => !m.mine && m.at > heard.current); if (!fresh.length) return;
    heard.current = fresh.at(-1)!.at;
    if (tab !== "discussion" || document.hidden) ping();
    if (tab === "screen") for (const m of fresh.slice(-3)) showMoment({ kind: "say", name: m.name, text: m.text, staff: m.staff });
  }, [messages, tab]);
  const go = useCallback((t: LiveTab) => { setTab(t); window.history.replaceState(null, "", `/live/${classId}${t === "screen" ? "" : `?tab=${t}`}`); }, [classId]);
  // The video belongs to the whole site (live-dock.tsx). This page starts it and gives it a place, and it goes on when the page is left.
  const video = useLiveVideo(), called = useHail() !== null, session = room?.id ?? "", starter = room?.starter ?? "", direct = room?.direct ?? false, on = livekitReady && (video.state === "on" || video.state === "again");
  useEffect(() => { if (!session) closeLive(); else if (livekitReady && inside) openLive({ classId, sessionId: session, name: className, canTeach, me, host: starter === me, direct, records, ...(meet && { meeting: true }) }); }, [session, livekitReady, inside, classId, className, canTeach, me, starter, direct, records, meet]);
  useEffect(() => { setPage({ back: () => go("screen"), chat: () => { setWanted((n) => n + 1); go("discussion"); }, told: () => void mutate() }); return () => setPage(null); }, [go, mutate]);

  // The teacher's screen has the whole window, on anything but a phone held upright: there it is as wide as it can be already.
  const roomy = useSyncExternalStore(onRoomy, () => matchMedia(ROOMY).matches, () => false), broad = Boolean(room) && roomy && tab === "screen" && on && video.wide, quiet = useQuiet(broad), [bar, height] = useHeight();
  const word = meet ? "meeting" : "class", home = !meet ? `/classes/${classId}` : canTeach ? "/meetings" : meetPath(meet.code);
  if (!room && meet) return <main id="main" className="mx-auto grid min-h-dvh max-w-2xl content-center px-4"><Empty title="The meeting has ended" action={<LinkButton href={home}>{canTeach ? "Back to Meetings" : "Back to the start"}</LinkButton>}>{canTeach ? "Its link stays the same, so you can start it again whenever you like." : `Thank you for coming. The same link works the next time too.${meet.guest ? "" : " Code you wrote in the lab is saved in your Labs."}`}</Empty></main>;
  if (!room) return <main id="main" className="mx-auto grid min-h-dvh max-w-2xl content-center px-4"><Empty title="The live class has ended" action={<LinkButton href={`/classes/${classId}`}>Back to {className}</LinkButton>}>{canTeach ? "Attendance and answers are kept on the Live class tab. Students’ code is there too." : "Your answers are on the Live class tab. Code you wrote in the lab is saved in your Labs."}</Empty>{records && <SavedRecordings classId={classId} className="mt-8" />}</main>;
  const news = current && current !== read.current ? "New question" : unread ? plural(unread, "new message") : "";
  const tabs = [
    ...(livekitReady ? [["screen", "Screen", Video, ""]] as const : []),
    ["discussion", "Questions", ClipboardList, tab !== "discussion" ? news : ""],
    ["lab", "Lab", Code2, tab !== "lab" && room.lab ? "Open" : ""],
  ] as const;
  return (
    <InMeeting value={Boolean(meet)}><div data-broad={broad || undefined} data-quiet={quiet || undefined} style={{ "--bar": `${height}px` } as React.CSSProperties} className="app group/live relative flex h-dvh flex-col overflow-hidden">
      <header ref={bar} data-bar className={cx("shrink-0 border-b border-line bg-surface pt-[env(safe-area-inset-top)]", broad && "absolute inset-x-0 top-0 z-30 transition-[translate,opacity] duration-300 motion-reduce:transition-none", quiet && "pointer-events-none -translate-y-full opacity-0")}>
        <div className="flex flex-wrap items-center gap-x-3 px-3 sm:px-5 short:flex-nowrap lg:grid lg:min-h-16 lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-h-14 min-w-0 flex-1 items-center gap-2 short:min-h-12">
            <Link href={home} className="-ml-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><ChevronLeft className="size-6" aria-hidden /><span className="sr-only">Back to {meet && canTeach ? "Meetings" : className}</span></Link>
            <div className="min-w-0 leading-tight"><h1 className="truncate text-base!">{room.title}</h1><p className="truncate text-sm text-muted">{error ? "Reconnecting" : `${meet ? plural(room.presentCount, "person", "people") : plural(room.presentCount, "student")} joined, ${room.title.includes(className) ? `started ${fmtTimeShort(room.startedAt)}` : className}`}</p></div>
            <span className={cx("inline-flex", canTeach && "max-sm:hidden")}><Badge tone="danger"><LiveDot />Live</Badge></span>
          </div>
          <div role="tablist" aria-label={meet ? "Meeting" : "Live class"} className="order-last flex w-full gap-1 rounded-xl bg-sunken p-1 max-lg:mb-3 lg:order-none lg:w-96 short:order-none short:mb-0! short:w-80 short:shrink-0">{tabs.map(([k, label, Icon, dot]) => (
            <button key={k} type="button" role="tab" id={`tab-${k}`} aria-controls={`panel-${k}`} aria-selected={tab === k} onClick={() => go(k)} className={cx("inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg font-medium transition-colors", tab === k ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}><Icon className="size-4.5" aria-hidden />{label}{k === "discussion" && unread > 0 && !dot.startsWith("New question") ? <span title={dot} className="num grid h-5.5 min-w-5.5 place-items-center rounded-full bg-brand px-1.5 text-xs font-semibold text-on-brand">{unread > 9 ? "9+" : unread}<span className="sr-only"> new messages</span></span> : dot && <span className="inline-flex text-danger" title={dot}><LiveDot /><span className="sr-only">{dot}</span></span>}</button>
          ))}</div>
          <div className="flex items-center justify-end gap-2">
            {on && tab !== "screen" && <>
              <Switch label={video.mic ? "Mute" : "Unmute"} on={video.mic} onClick={() => liveDo.mic()}>{video.mic ? <Mic aria-hidden /> : <MicOff aria-hidden />}</Switch>
              {!canTeach && <Switch label={video.hand ? "Lower hand" : "Raise hand"} on={video.hand} onClick={() => liveDo.hand()}><Hand aria-hidden /></Switch>}
            </>}
            {/* A teacher has two more buttons here, and on a phone the name of the class needs the room. */}<ThemeToggle className={cx("size-11!", (canTeach || (on && tab !== "screen")) && "max-sm:hidden")} />
            {canTeach && !meet && <RollDesk classId={classId} room={room} refresh={refresh} />}
            {canTeach && <ActionButton size="sm" variant="danger" action={async () => { const r = await endLive({ id: classId }); refresh(); return r; }} confirm={{ title: meet ? "End the meeting?" : "End the live class?", body: meet ? "It ends for everybody. The link stays the same, so you can start again whenever you like." : "Any open question, the live screen, and the lab close. Attendance, answers and code are kept.", cta: `End ${word}` }}>End {word}</ActionButton>}
          </div>
        </div>
      </header>
      {!canTeach && tab !== "discussion" && <AskPop classId={classId} a={room.activities[0]} refresh={refresh} open={() => go("discussion")} />}
      {!canTeach && !meet && <RollCall asks={room.roll?.open ? [{ key: room.roll.key, classId, className }] : []} refresh={refresh} />}
      {!canTeach && !meet && room.joined && <LiveCheckIn key={room.id} session={room.id} hold={video.mic || called || room.activities.some((a) => a.open && !a.mine)} aloud={livekitReady && video.state === "on"} />}
      <main id="main" className="min-h-0 flex-1">
        {livekitReady && <div role="tabpanel" id="panel-screen" aria-labelledby="tab-screen" className={cx("h-full", tab !== "screen" && "hidden")}>{!inside ? <Outside className={className} meet={Boolean(meet)} /> : tab === "screen" && <Slot />}</div>}
        <div role="tabpanel" id="panel-discussion" aria-labelledby="tab-discussion" className={cx("h-full", tab !== "discussion" && "hidden")}><Discussion room={room} classId={classId} canTeach={canTeach} hasAi={hasAi} wanted={wanted} refresh={refresh} /></div>
        <div role="tabpanel" id="panel-lab" aria-labelledby="tab-lab" className={cx("h-full", tab !== "lab" && "hidden")}><LabTab room={room} classId={classId} meet={meet} me={me} canTeach={canTeach} shared={shared} peers={peers} shown={tab === "lab"} refresh={refresh} /></div>
      </main>
      {!inside && <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2.5 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <p className="min-w-0 flex-1 basis-64 leading-snug"><strong className="block font-semibold">{meet ? "The meeting is on again" : "You’re only looking around"}</strong><span className="text-sm text-muted">{meet ? "Join to see and hear everybody." : "Join to see and hear the class. You’re marked online then."}</span></p>
        <Button disabled={joining} onClick={() => joins(() => joinLive({ id: classId }), () => void mutate())} className="min-h-12! max-sm:w-full sm:px-7!"><Video aria-hidden />{joining ? "Joining" : `Join ${word}`}</Button>
      </div>}
    </div></InMeeting>
  );
}

const ROOMY = "(min-width: 1024px), (orientation: landscape)", onRoomy = (tell: () => void) => { const m = matchMedia(ROOMY); m.addEventListener("change", tell); return () => m.removeEventListener("change", tell); };
/** How tall the bar at the top is, for what lies under it. It takes two rows on a small screen. */
function useHeight() {
  const ref = useRef<HTMLElement>(null), [height, setHeight] = useState(64);
  useEffect(() => { const el = ref.current; if (!el) return; const eye = new ResizeObserver(() => setHeight(el.offsetHeight)); eye.observe(el); return () => eye.disconnect(); }, []);
  return [ref, height] as const;
}
const REST_MS = 3000;
/** True while someone only watches: nothing has moved for a moment, no bar is being used, and nothing on top is open. */
function useQuiet(on: boolean) {
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const busy = () => document.querySelector(`[data-keep], dialog[open], [data-bar] :focus-visible${matchMedia("(hover: hover)").matches ? ", [data-bar]:hover" : ""}`);
    const rest = () => { if (busy()) timer = setTimeout(rest, 1000); else setQuiet(true); };
    const wake = (e?: Event) => {
      // Chrome also says the pointer moved when only the page under it did.
      if (e?.type === "pointermove" && !(e as PointerEvent).movementX && !(e as PointerEvent).movementY) return;
      setQuiet(false); clearTimeout(timer); timer = setTimeout(rest, REST_MS);
    };
    const all = ["pointermove", "pointerdown", "keydown", "focusin"] as const;
    for (const k of all) document.addEventListener(k, wake); timer = setTimeout(rest, REST_MS);
    return () => { for (const k of all) document.removeEventListener(k, wake); clearTimeout(timer); setQuiet(false); };
  }, [on]);
  return on && quiet;
}
/** In place of the video for a student who hasn't joined. The button is in the bar at the bottom, on every tab. */
const Outside = ({ className, meet }: { className: string; meet: boolean }) => (
  <div className="grid h-full place-items-center overflow-y-auto bg-linear-to-b from-brand-soft to-bg px-6 py-8 text-center">
    <div className="max-w-md"><RoadArt name="editor" className="mx-auto size-28 short:hidden" /><h2 className="mt-4 text-2xl text-balance">{className} is live</h2>
      {meet ? <p className="mt-2 text-muted">Press Join meeting below to come in again.</p> : <><p className="mt-2 text-muted">At home? Press Join class below, and your teacher’s screen and voice open here.</p>
      <p className="mt-2 text-muted">In the classroom? You don’t have to join. Look at the questions and the lab as you like. Nothing is marked.</p></>}</div>
  </div>
);
/** Where the video goes while the Screen tab is open. */
function Slot() { return <div ref={(el) => { setSlot(el); return () => setSlot(null); }} className="size-full" />; }
const Switch = ({ label, on, onClick, children }: { label: string; on: boolean; onClick: () => void; children: React.ReactNode }) =>
  <button type="button" title={label} aria-pressed={on} onClick={onClick} className={cx("grid size-11 shrink-0 place-items-center rounded-full transition-colors [&_svg]:size-5", on ? "bg-brand text-on-brand" : "text-muted hover:bg-sunken hover:text-ink")}>{children}<span className="sr-only">{label}</span></button>;

type Pane = "questions" | "chat" | "people";
/** In the live class, or in the room and marked by their own tap. */
const isHere = (s: Room["roster"][number]) => s.present || Boolean(s.marked);
const percent = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
const marked = (a: Activity) => !a.answers.some((x) => x.pending);
/** The question and how the class is doing have most of the room. The chat stays small beside them, and on a phone each gets the screen in turn. */
const Discussion = memo(function Discussion({ room, classId, canTeach, hasAi, wanted, refresh }: { room: Room; classId: string; canTeach: boolean; hasAi: boolean; /** Goes up each time someone asks for the chat from the video. */ wanted: number; refresh: () => Promise<unknown> }) {
  const current = room.activities.find((a) => a.open), past = room.activities.filter((a) => a !== current);
  const meeting = use(InMeeting), [pane, setPane] = useState<Pane>("questions"), [side, setSide] = useState<Exclude<Pane, "questions">>("chat"), [asking, setAsking] = useState(false);
  const last = room.messages.findLast((m) => !m.mine)?.id ?? "", [read, setRead] = useState(last);
  if (pane === "chat" && read !== last) setRead(last);
  const show = (p: Pane) => { setPane(p); if (p !== "questions") setSide(p); };
  const [given, setGiven] = useState(wanted); if (given !== wanted) { setGiven(wanted); show("chat"); }
  const names: [Pane, string][] = [["questions", "Questions"], ["chat", "Chat"], ...(canTeach ? [["people", meeting ? `People ${room.roster.length}` : `Students ${room.roster.filter(isHere).length}/${room.roster.length}`] as [Pane, string]] : [])];
  const choice = (on: boolean) => cx("num inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 font-medium whitespace-nowrap transition-colors", on ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink");
  return (
    <div className="mx-auto flex h-full max-w-[100rem] flex-col gap-3 p-3 sm:p-4">
      <div role="group" aria-label="Show" className="flex shrink-0 rounded-xl bg-line/70 p-1 lg:hidden">{names.map(([k, label]) => { const dot = k === "questions" ? pane !== k && current && (canTeach || !current.mine) && "Open question" : k === "chat" && pane !== k && read !== last && "New message"; return <button key={k} type="button" aria-pressed={pane === k} onClick={() => show(k)} className={choice(pane === k)}>{label}{dot && <span className="inline-flex text-danger"><LiveDot /><span className="sr-only">{dot}</span></span>}</button>; })}</div>
      <div className="grid grid-cols-1 min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={cx("min-h-0 overflow-y-auto", pane !== "questions" && "max-lg:hidden")}><div className="mx-auto max-w-4xl space-y-4 pb-4">
          <Stats room={room} canTeach={canTeach} />
          {canTeach && !asking && <Button className="w-full" variant={current ? "secondary" : "primary"} onClick={() => setAsking(true)}><Plus aria-hidden />Ask a question</Button>}
          {/* Kept while closed, so a half-written question is still there. */}
          {canTeach && <div className={cx(!asking && "hidden")}><Ask classId={classId} hasAi={hasAi} replacing={Boolean(current)} refresh={refresh} close={() => setAsking(false)} /></div>}
          {current ? canTeach ? <TeacherQuestion key={current.id} a={current} classId={classId} room={room} refresh={refresh} /> : <StudentQuestion key={current.id} a={current} classId={classId} refresh={refresh} />
            : canTeach ? !asking && !past.length && <p className="px-6 py-10 text-center text-muted">Ask a multiple choice or coding question. Answers and {meeting ? "everybody’s" : "the class’s"} result show up here as they come in.</p>
              : <Empty title="No question right now">When your teacher asks one, it appears here by itself.</Empty>}
          {past.length > 0 && <section className="pt-2"><h2 className="mb-3 text-base!">Earlier questions</h2><Panel className="overflow-hidden">{past.map((a, i) => <Earlier key={a.id} a={a} first={i === 0} canTeach={canTeach}>{canTeach ? <TeacherQuestion a={a} classId={classId} room={room} refresh={refresh} /> : <StudentQuestion a={a} classId={classId} refresh={refresh} />}</Earlier>)}</Panel></section>}
        </div></div>
        <aside className={cx("flex min-h-0 flex-col gap-3", pane === "questions" && "max-lg:hidden")}>
          {canTeach && <div role="group" aria-label="Beside the questions" className="flex shrink-0 rounded-xl bg-line/70 p-1 max-lg:hidden">{names.slice(1).map(([k, label]) => <button key={k} type="button" aria-pressed={side === k} onClick={() => show(k)} className={choice(side === k)}>{label}</button>)}</div>}
          <div className={cx("min-h-0 flex-1", side !== "chat" && "hidden")}><Chat classId={classId} messages={room.messages} canTeach={canTeach} refresh={refresh} /></div>
          {canTeach && side === "people" && <People room={room} />}
        </aside>
      </div>
    </div>
  );
});

/** The class so far for the teacher, and their own score for a student. Nothing here gives an open question away. */
function Stats({ room, canTeach }: { room: Room; canTeach: boolean }) {
  const meeting = use(InMeeting), closed = room.activities.filter((a) => !a.open), open = room.activities.find((a) => a.open);
  if (!canTeach && !closed.length) return null;
  const answers = closed.reduce((n, a) => n + a.responses, 0), right = closed.filter(marked).reduce((n, a) => n + (a.correct ?? 0), 0), judged = closed.filter(marked).reduce((n, a) => n + a.responses, 0);
  const mine = closed.filter((a) => a.mine), earned = mine.reduce((n, a) => n + a.mine!.marks, 0), possible = closed.reduce((n, a) => n + a.marks, 0);
  const items: [string, string][] = canTeach
    ? [meeting ? ["Here", String(room.roster.length)] : ["In class", `${room.roster.filter(isHere).length} of ${room.roster.length}`], open ? ["Answered now", `${open.responses} of ${room.presentCount}`] : ["Take part", closed.length && room.presentCount ? `${Math.min(100, percent(answers, closed.length * room.presentCount))}%` : "–"], ["Correct", judged ? `${percent(right, judged)}%` : "–"]]
    : [["Answered", `${mine.length} of ${closed.length}`], ["Correct", String(mine.filter((a) => a.mine!.isCorrect).length)], ["Marks", `${earned} of ${possible}`]];
  return <dl className="grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface py-3" aria-label={canTeach ? "The class so far" : "Your score so far"}>{items.map(([k, v]) => <div key={k} className="px-3 text-center sm:px-5"><dt className="text-sm text-muted">{k}</dt><dd className="num mt-0.5 text-xl font-semibold sm:text-2xl">{v}</dd></div>)}</dl>;
}

/** One closed question on a line with its result. The whole of it opens on a tap. */
function Earlier({ a, first, canTeach, children }: { a: Activity; first: boolean; canTeach: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false), share = percent(a.correct ?? 0, a.responses), sure = marked(a);
  return (
    <div className={cx(!first && "border-t border-line")}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hover:bg-sunken">
        <span className="min-w-0 flex-1 truncate font-medium">{a.question}</span>
        {canTeach ? <span className="num shrink-0 text-sm text-muted">{!a.responses ? "No answers" : sure ? `${share}% correct` : "To mark"}</span> : <Badge tone={a.mine ? (a.mine.pending ? "warn" : a.mine.isCorrect ? "brand" : "danger") : "neutral"}>{a.mine ? (a.mine.pending ? "Being marked" : a.mine.isCorrect ? "Correct" : "Not correct") : "Missed"}</Badge>}
        {canTeach && a.responses > 0 && sure && <span className="w-20 shrink-0 max-sm:hidden"><Meter value={share} label={`${share}% correct`} /></span>}
        <ChevronRight aria-hidden className={cx("size-5 shrink-0 text-muted transition-transform", open && "rotate-90")} />
      </button>
      {open && <div className="border-t border-line bg-sunken p-3">{children}</div>}
    </div>
  );
}

/** Who is here, and how each of them is doing in this class's closed questions. */
function People({ room }: { room: Room }) {
  const { hands, mics } = useLiveVideo(), turn = (id: string) => (hands.indexOf(id) + 1) || Infinity, small = "min-h-9! px-2!";
  const closed = room.activities.filter((a) => !a.open), here = room.roster.filter(isHere).sort((a, b) => (turn(a.id) === turn(b.id) ? 0 : turn(a.id) - turn(b.id))), away = room.roster.filter((s) => !isHere(s));
  const score = (id: string) => { const own = closed.flatMap((a) => a.answers.filter((x) => x.student === id)); return { done: own.length, right: own.filter((x) => x.isCorrect).length }; };
  return (
    <Panel className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        {([["Here", here], ["Not here yet", away]] as const).map(([title, list]) => list.length > 0 && <section key={title}><h3 className="mb-1.5 text-sm! text-muted">{title}</h3><ul>{list.map((s) => { const r = score(s.id); return <li key={s.id} className={cx("flex items-center gap-3 py-1.5", !isHere(s) && "text-muted")}><Avatar name={s.name} photo={s.photo} className={cx("size-9 text-sm", !isHere(s) && "opacity-50")} /><span className="min-w-0 flex-1 truncate">{s.name}</span>
          {hands.includes(s.id) && <Button size="sm" variant="secondary" className={small} title={`Lower ${s.name}’s hand`} onClick={() => liveDo.lower(s.id)}><Hand className="text-warn" aria-hidden /><span className="sr-only">Lower {s.name}’s hand</span></Button>}
          {mics.includes(s.id) && <Button size="sm" variant="quiet" className={small} title={`Mute ${s.name}`} onClick={() => liveDo.mute(s.id)}><Mic aria-hidden /><span className="sr-only">Mute {s.name}</span></Button>}
          {closed.length > 0 && (s.present || r.done > 0) && <span className="num shrink-0 text-sm text-muted">{r.right} of {closed.length} right</span>}</li>; })}</ul></section>)}
      </div>
    </Panel>
  );
}

/** Messages this close together from one person read as one turn, under one name. */
const TURN_MS = 5 * 60_000;
/** What the class is saying. It follows the newest message unless someone has scrolled up to read. */
function Chat({ classId, messages, canTeach, refresh }: { classId: string; messages: Room["messages"]; canTeach: boolean; refresh: () => Promise<unknown> }) {
  const meeting = use(InMeeting), group = meeting ? "meeting" : "class", [text, setText] = useState(""), [waiting, setWaiting] = useState<{ id: number; text: string }[]>([]), list = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), end = useRef(true);
  useEffect(() => {
    // Also runs when the chat comes back on screen, since a hidden box can't be scrolled.
    const l = list.current!, down = new ResizeObserver(() => { if (end.current) l.scrollTop = l.scrollHeight; });
    down.observe(l); down.observe(inner.current!);
    return () => down.disconnect();
  }, []);
  const send = async () => {
    const said = text.trim();
    if (!said) return;
    // It shows straight away, faded until the server has it.
    const id = Date.now() + Math.random();
    setText(""); setWaiting((w) => [...w, { id, text: said }]); end.current = true;
    const r = await sayLive({ id: classId, text: said }).catch(failed);
    if (r.ok) await refresh().catch(() => {}); else { toast.error(r.message); setText((t) => t || said); }
    setWaiting((w) => w.filter((x) => x.id !== id));
  };
  return (
    <section aria-label={meeting ? "Meeting chat" : "Class chat"} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <div ref={list} onScroll={(e) => { const l = e.currentTarget; if (l.clientHeight) end.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }} role="log" aria-label="Messages" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto">
        <div ref={inner} className="flex min-h-full flex-col justify-end px-4 py-4">
          {messages.length || waiting.length ? messages.map((m, i) => {
            const before = messages[i - 1], more = before && before.name === m.name && before.mine === m.mine && before.staff === m.staff && m.at - before.at < TURN_MS;
            return (
              <div key={m.id} className={cx("group relative -mx-2 flex gap-3 rounded-lg px-2 hover:bg-sunken", !m.mine && i === messages.length - 1 && "said", more ? "py-0.5" : "mt-3 py-1 first:mt-0")}>
                {more ? <span className="w-8 shrink-0" /> : <Avatar name={m.name} className="mt-0.5 size-8 text-xs" />}
                <div className="min-w-0 flex-1 pr-9">{!more && <p className="flex items-center gap-2"><span className="truncate font-medium">{m.mine ? "You" : m.name}</span>{m.staff && <Badge tone="brand">Teacher</Badge>}<span className="num text-sm whitespace-nowrap text-muted">{fmtTimeShort(m.at)}</span></p>}
                  <p className="break-words whitespace-pre-wrap"><Words text={m.text} /></p></div>
                {(m.mine || canTeach) && <ActionButton size="sm" variant="quiet" className="absolute! top-0 right-0 min-h-8! px-2! text-muted! transition-opacity focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100" action={async () => { const r = await unsayLive({ id: classId, messageId: m.id }); refresh(); return r; }}><Trash2 aria-hidden /><span className="sr-only">Remove message</span></ActionButton>}
              </div>
            );
          }) : <div className="m-auto max-w-sm text-center"><span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-brand-soft text-brand"><MessageCircle className="size-6" aria-hidden /></span><h2 className="text-lg!">{canTeach ? "Start the discussion" : `Say something to the ${meeting ? "others" : group}`}</h2><p className="mt-1 text-muted">{canTeach ? `${meeting ? "Questions" : "Students’ doubts"} show up here, and everyone sees your replies.` : `Stuck on something? Ask here. ${meeting ? "Everybody" : "Your teacher and the whole class"} can see it.`}</p></div>}
          {waiting.map((m) => <p key={m.id} className="mt-1 pl-11 break-words whitespace-pre-wrap text-muted"><Words text={m.text} /><span className="sr-only"> (sending)</span></p>)}
        </div>
      </div>
      <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); void send(); }}><div className="flex items-end gap-2">
        <textarea className="field max-h-32 resize-none [field-sizing:content]" rows={1} maxLength={1000} aria-label="Your message" placeholder={`Message the ${group}`} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} />
        <Button type="submit" className="px-3!" disabled={!text.trim()}><Send aria-hidden /><span className="sr-only">Send</span></Button>
      </div></form>
    </section>
  );
}

function StartForm({ classId, refresh }: { classId: string; refresh: () => void }) {
  const { pending, run } = useAction();
  return (
    <form
      className="flex max-w-xl flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        const title = String(new FormData(e.currentTarget).get("title"));
        run(() => startLive({ id: classId, title }), refresh);
      }}
    >
      <input name="title" className="field" aria-label="Today's topic" placeholder="Today's topic (optional)" maxLength={120} />
      <Button type="submit" disabled={pending}>Go live</Button>
    </form>
  );
}

/** Bars grow as votes land. Students only see them once the question has closed. */
function Votes({ a }: { a: Activity }) {
  return <ul className="mt-4 space-y-2">{a.options.map((o) => { const n = a.counts?.[o.id] ?? 0, share = a.responses ? Math.round((n / a.responses) * 100) : 0, right = o.id === a.correctAnswer, mine = a.mine?.option === o.id; return (
    <li key={o.id} className={cx("relative flex min-h-12 items-center gap-3 overflow-hidden rounded-lg border px-3 py-2", right ? "border-brand" : "border-line")}><span aria-hidden className={cx("absolute inset-y-0 left-0 transition-[width] duration-500 ease-out", right ? "bg-brand-soft" : "bg-sunken")} style={{ width: `${share}%` }} /><span className="relative font-semibold">{o.id}</span><span className="relative min-w-0 flex-1 break-words">{o.text}</span><span className="relative text-sm whitespace-nowrap text-muted">{[mine && "your answer", right && "correct"].filter(Boolean).join(", ")}</span><span className="num relative w-20 text-right font-medium">{share}% <span className="font-normal text-muted">({n})</span></span></li>); })}</ul>;
}
const Samples = ({ a }: { a: Activity }) => a.samples.length ? <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">{a.samples.map((s, i) => <pre key={i} className="code-block">{`Input\n${s.input || "(none)"}\n\nOutput\n${s.output}`}</pre>)}</div> : null;

function TeacherQuestion({ a, classId, room, refresh }: { a: Activity; classId: string; room: Room; refresh: () => void }) {
  // This screen is often on a projector, so an open question keeps its answer to itself.
  const [peek, setPeek] = useState(false), secret = a.open && !peek, done = new Set(a.answers.map((x) => x.student)), left = room.roster.filter((s) => s.present && !done.has(s.id));
  return (
    <Panel className={cx("p-5", a.open && "border-brand!")}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"><p className="num text-muted"><strong className="text-2xl font-semibold text-ink">{a.responses}</strong> {a.open ? `of ${room.presentCount} answered` : a.responses === 1 ? "answer" : "answers"}{!secret && a.correct !== null && a.responses > 0 && marked(a) ? `, ${percent(a.correct, a.responses)}% correct` : ""}</p>{a.open && <ActionButton size="sm" action={async () => { const r = await closeQuestion({ id: classId, activityId: a.id }); refresh(); return r; }}>Close and show result</ActionButton>}</div>
      {a.open && <div className="mt-3"><Meter value={Math.min(100, percent(a.responses, room.presentCount))} label={`${a.responses} of ${room.presentCount} answered`} /><p className="mt-2 text-sm text-muted">{left.length ? <>Waiting for {left.slice(0, 6).map((s) => s.name.split(" ")[0]).join(", ")}{left.length > 6 && ` and ${left.length - 6} more`}</> : room.presentCount ? "Everyone here has answered" : "Nobody has joined yet"}</p></div>}
      <p className="prose-text mt-4 text-xl font-medium">{a.question}</p>
      {a.type === "mcq" ? secret ? <ul className="mt-4 space-y-2">{a.options.map((o) => <li key={o.id} className="flex min-h-12 items-center gap-3 rounded-lg border border-line px-3 py-2"><span className="font-semibold">{o.id}</span><span className="min-w-0 break-words">{o.text}</span></li>)}</ul> : <Votes a={a} /> : <><Samples a={a} /><div className="mt-5 space-y-2">{a.answers.map((r) => <details key={r.id} className="rounded-lg border border-line"><summary className="flex items-center gap-3 px-4 py-3"><span className="flex-1 font-medium">{r.name}</span><Badge tone={r.pending ? "warn" : r.isCorrect ? "brand" : "danger"}>{r.pending ? "To mark" : `${r.marks} of ${a.marks}`}</Badge></summary><div className="space-y-3 border-t border-line p-4"><pre className="code-block">{r.code}</pre>{r.feedback && <p className="prose-text">{r.feedback}</p>}<Mark classId={classId} id={r.id} max={a.marks} marks={r.marks} refresh={refresh} /></div></details>)}</div></>}
      {a.open && a.type === "mcq" && <Button size="sm" variant="quiet" className="mt-3 -ml-3" onClick={() => setPeek(!peek)}>{peek ? "Hide votes and answer" : "Show votes and answer"}</Button>}
      {!secret && a.explanation && <p className="prose-text mt-4 text-muted">{a.explanation}</p>}
    </Panel>
  );
}
function Mark({ classId, id, max, marks, refresh }: { classId: string; id: string; max: number; marks: number; refresh: () => void }) {
  const { pending, run } = useAction();
  return <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); const m = Number(new FormData(e.currentTarget).get("marks")); run(() => markLiveAnswer({ id: classId, responseId: id, marks: m }), refresh); }}><Field label={`Marks out of ${max}`}><input name="marks" type="number" min={0} max={max} step="0.5" defaultValue={marks} className="field w-28" /></Field><Button type="submit" variant="secondary" disabled={pending}>Save marks</Button></form>;
}

function StudentQuestion({ a, classId, refresh }: { a: Activity; classId: string; refresh: () => void }) {
  const { pending, run } = useAction(); const [code, setCode] = useState(a.mine?.code || a.starterCode);
  // The choice lights up on the tap. If the server refuses it, it goes back to the one it has.
  const [picked, setPicked] = useState<string | null>(null);
  const answer = (d: { option?: string; code?: string }) => { setPicked(d.option ?? null); run(async () => { const r = await answerLive({ id: classId, activityId: a.id, ...d }).catch((e: unknown) => { setPicked(null); throw e; }); if (r.ok) await Promise.resolve(refresh()).catch(() => {}); setPicked(null); return r; }); };
  const status = a.mine ? a.type === "practical" ? a.mine.pending ? "Being marked" : `${a.mine.marks} of ${a.marks} marks` : a.open ? "Answer sent" : a.mine.isCorrect ? "Correct" : "Not correct" : a.open ? `${plural(a.marks, "mark")}` : "Not answered";
  const good = a.mine && (a.type === "practical" ? !a.mine.pending && a.mine.marks > 0 : a.open || a.mine.isCorrect);
  return (
    <Panel className={cx("p-5", a.open && "border-brand!")}>
      <div className="flex items-center justify-between gap-3"><p className="text-muted">{a.open ? "Answer now" : "Closed"}</p><Badge tone={good ? "brand" : a.mine ? (a.mine.pending ? "warn" : "danger") : "neutral"}>{status}</Badge></div>
      <p className={cx("prose-text mt-3 font-medium", a.open ? "text-xl" : "text-lg")}>{a.question}</p>
      {a.type === "mcq" ? a.open ? (
        <><div role="radiogroup" aria-label="Options" className="mt-5 space-y-2.5">{a.options.map((o) => { const on = (picked ?? a.mine?.option) === o.id; return <button key={o.id} role="radio" aria-checked={on} disabled={pending || (a.mine !== null && a.mine.changesLeft === 0)} onClick={() => !on && answer({ option: o.id })} className={cx("flex min-h-14 w-full items-center gap-4 rounded-xl border px-4 py-3 text-left text-lg transition-[background-color,border-color,scale] active:scale-[0.99]", on ? "border-brand bg-brand-soft ring-1 ring-brand" : "border-line-strong enabled:hover:border-brand disabled:text-muted")}><span className={cx("grid size-8 shrink-0 place-items-center rounded-md font-semibold", on ? "bg-brand text-on-brand" : "bg-sunken text-muted")}>{o.id}</span><span className="min-w-0 break-words">{o.text}</span></button>; })}</div>{a.mine && <p className="mt-3 text-sm text-muted">{a.mine.changesLeft ? `You can change your answer ${a.mine.changesLeft === 2 ? "twice" : "once more"}. The result shows when the question closes.` : "Your answer is locked. The result shows when the question closes."}</p>}</>
      ) : <Votes a={a} /> : (
        <><Samples a={a} />{a.open ? <div className="mt-5"><Field label={`Your ${a.language} code`}><CodeInput value={code} onChange={setCode} maxLength={20000} /></Field><Button className="mt-3" disabled={pending || !code.trim()} onClick={() => answer({ code })}>{a.mine ? "Send again" : "Send answer"}</Button></div> : a.mine && <pre className="code-block mt-4">{a.mine.code}</pre>}{a.mine?.feedback && <p className="prose-text mt-4 rounded-lg bg-brand-soft p-4">{a.mine.feedback}</p>}</>
      )}
      {a.explanation && <p className="prose-text mt-4 text-muted">{a.explanation}</p>}
    </Panel>
  );
}

interface Draft { type: "mcq" | "practical"; question: string; options: { id: string; text: string }[]; correctAnswer: string; explanation: string; language: string; starterCode: string; testCases: { input: string; output: string }[]; marks: number }
const blank = (type: Draft["type"] = "mcq", language = "python"): Draft => ({ type, question: "", options: ["A", "B", "C", "D"].map((id) => ({ id, text: "" })), correctAnswer: "", explanation: "", language, starterCode: "", testCases: [{ input: "", output: "" }], marks: type === "mcq" ? 1 : 5 });
function Ask({ classId, hasAi, replacing, refresh, close }: { classId: string; hasAi: boolean; replacing: boolean; refresh: () => void; close: () => void }) {
  const { pending, run } = useAction(); const [d, setD] = useState(blank), [prompt, setPrompt] = useState("");
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p })), mcq = d.type === "mcq";
  const draft = () => run(() => draftWithAi({ type: d.type, prompt, language: d.language }), (r) => { if (r) { set(r as Partial<Draft>); setPrompt(""); } });
  const send = () => { const { options, correctAnswer, language, starterCode, testCases, ...rest } = d; run(() => askQuestion({ id: classId, ...rest, ...(mcq ? { options: options.filter((o) => o.text.trim()), correctAnswer } : { language, starterCode, testCases: testCases.filter((t) => t.output.trim()) }) }), () => { setD(blank(d.type, d.language)); close(); refresh(); }); };
  return (
    <Panel className="p-5"><form className="space-y-5" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <div className="space-y-3"><div className="flex items-center justify-between gap-3"><h2 className="text-lg!">Ask the class</h2><button type="button" onClick={close} className="-mr-2 grid size-10 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink"><X className="size-5" aria-hidden /><span className="sr-only">Close</span></button></div><fieldset className="flex gap-5"><legend className="sr-only">Question type</legend>{(["mcq", "practical"] as const).map((t) => <label key={t} className="flex items-center gap-2 font-medium"><input type="radio" name="asktype" className="size-4.5 accent-brand" checked={d.type === t} onChange={() => set({ type: t, marks: t === "mcq" ? 1 : 5 })} />{t === "mcq" ? "Multiple choice" : "Coding"}</label>)}</fieldset></div>
      {hasAi && <div className="flex flex-col gap-2 rounded-lg bg-sunken p-3 sm:flex-row"><input className="field" aria-label="What should the question be about?" placeholder="Describe a question, e.g. list slicing with negative steps" value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (prompt.trim()) draft(); } }} maxLength={2000} /><Button variant="secondary" disabled={pending || !prompt.trim()} onClick={draft}>Draft with AI</Button></div>}
      <Field label="Question"><textarea className="field" rows={3} required maxLength={4000} value={d.question} onChange={(e) => set({ question: e.target.value })} /></Field>
      {mcq ? <fieldset><legend className="mb-2 font-medium">Options <span className="font-normal text-muted">(select the correct one)</span></legend><div className="grid gap-2">{d.options.map((o, i) => <div key={o.id} className="flex items-center gap-2.5"><input type="radio" name="live-correct" aria-label={`${o.id} is correct`} className="size-5 shrink-0 accent-brand" checked={d.correctAnswer === o.id} onChange={() => set({ correctAnswer: o.id })} /><span className="w-4 font-medium">{o.id}</span><input className="field" aria-label={`Option ${o.id}`} value={o.text} onChange={(e) => set({ options: d.options.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} /></div>)}</div></fieldset>
        : <><Field label="Language"><input className="field max-w-52" required value={d.language} onChange={(e) => set({ language: e.target.value })} /></Field><div><p className="mb-2 font-medium">Test cases</p>{d.testCases.map((t, i) => { const edit = (p: object) => set({ testCases: d.testCases.map((x, j) => (j === i ? { ...x, ...p } : x)) }); return <div key={i} className="mb-2 grid grid-cols-2 gap-2"><textarea rows={1} className="field font-mono text-sm" aria-label={`Input ${i + 1}`} placeholder="Input" value={t.input} onChange={(e) => edit({ input: e.target.value })} /><textarea rows={1} className="field font-mono text-sm" aria-label={`Expected output ${i + 1}`} placeholder="Expected output" value={t.output} onChange={(e) => edit({ output: e.target.value })} /></div>; })}{d.testCases.length < 5 && <Button size="sm" variant="quiet" onClick={() => set({ testCases: [...d.testCases, { input: "", output: "" }] })}>Add test case</Button>}</div></>}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[8rem_1fr]"><Field label="Marks"><input className="field" type="number" min={1} max={50} required value={Number.isNaN(d.marks) ? "" : d.marks} onChange={(e) => set({ marks: e.target.valueAsNumber })} /></Field><Field label="Explanation (optional)"><input className="field" maxLength={2000} value={d.explanation} onChange={(e) => set({ explanation: e.target.value })} /></Field></div>
      <div className="flex flex-wrap items-center gap-4"><Button type="submit" disabled={pending}>Send to class</Button>{replacing && <p className="text-sm text-muted">This closes the question that&rsquo;s open now.</p>}</div>
    </form></Panel>
  );
}
