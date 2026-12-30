"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ASKS } from "@/lib/aethria-acts";
import { wayFor } from "@/lib/aethria-shape";
import { AethriaMascot } from "./aethria-mascot";
import type { Room, Seen } from "./aethria-room";
import { setSound, soundOn, watchSound } from "./chime";
import { ArrowLeft, ArrowRight, RefreshCw, Volume, VolumeOff, X } from "./icons";
import Link from "./link";
import { Button, cx } from "./ui";
import { useAwake } from "./use-phone";

const FIRST: Seen = { way: "studio", phase: "stage", line: "", tall: "", away: 0, lost: false };
const HINTS = ["Drag Aethria to carry it.", "Pinch to make it bigger or smaller.", "Twist two fingers to turn it.", "Tap the floor, and it walks there."];
type Able = ReturnType<typeof wayFor>;
/** What a device can do here is asked once. A phone that has AR is still asked again when the button is pressed. */
async function ableTo(): Promise<Able> {
  const xr = await navigator.xr?.isSessionSupported("immersive-ar").catch(() => false);
  return wayFor({ xr: Boolean(xr), camera: Boolean(navigator.mediaDevices?.getUserMedia), phone: matchMedia("(pointer: coarse)").matches });
}
const WORDS: Record<Able, string> = {
  xr: "Open your camera, and it comes up through the floor and looks around. No app needed.",
  camera: "Open your camera, and it comes up through the floor and looks around. No app needed.",
  studio: "On a phone, Aethria steps out of the page and into your room. Here you can already play with it.",
};
const PILL = "pointer-events-auto rounded-full border border-line bg-surface/90 text-ink shadow-sm transition-[background-color,scale] duration-150 hover:bg-surface active:scale-95";
const ROUND = `${PILL} grid size-12 place-items-center [&_svg]:size-5`;

/** Aethria in your room: a stage on the page, and from there into the real one through the phone's camera. */
export function AethriaAr({ qr }: { qr: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), video = useRef<HTMLVideoElement>(null), overlay = useRef<HTMLDivElement>(null), pad = useRef<HTMLDivElement>(null), bubble = useRef<HTMLParagraphElement>(null), room = useRef<Room | null>(null);
  const [seen, setSeen] = useState(FIRST), [anew, setAnew] = useState(0), [can, setCan] = useState<Able | null>(null), [ready, setReady] = useState(false), [flat, setFlat] = useState(false), [opening, setOpening] = useState(false), [note, setNote] = useState(""), [hint, setHint] = useState(-1);
  const sound = useSyncExternalStore(watchSound, soundOn, () => true), away = seen.way !== "studio", here = seen.phase === "here";

  useEffect(() => {
    let over = false, made: Room | null = null; void ableTo().then((w) => { if (!over) setCan(w); });
    // three.js is large, so the words come first and Aethria follows.
    import("./aethria-room").then(({ openRoom }) => {
      if (over) return;
      made = room.current = openRoom({ canvas: canvas.current!, video: video.current!, overlay: overlay.current!, pad: pad.current!, bubble: bubble.current!, gentle: matchMedia("(prefers-reduced-motion: reduce)").matches, tell: setSeen, onLost: () => setFlat(true), onBack: () => { setReady(false); setAnew((n) => n + 1); } }); setReady(true); setFlat(false);
    }).catch((e) => { console.error("[aethria]", e); if (!over) setFlat(true); });
    return () => { over = true; made?.dispose(); room.current = null; };
    // A phone may throw the drawing away while another app is open. Then the room is made once more.
  }, [anew]);
  useAwake(away);
  // The first time it stands in a room, a few words on what fingers can do.
  useEffect(() => { if (!here) return; let n = -1; const timer = setInterval(() => { n += 1; setHint(n < HINTS.length ? n : -1); if (n >= HINTS.length) clearInterval(timer); }, 4200); return () => { clearInterval(timer); setHint(-1); }; }, [here]);

  async function open() {
    const r = room.current; if (!r || !can || opening) return; setNote(""); setOpening(true);
    try { if (can === "xr") await r.enterXR(); else await r.enterCamera(); }
    catch (e) {
      const no = (e as DOMException).name;
      if (can === "xr") { if (no !== "NotAllowedError") setCan("camera"); setNote(no === "NotAllowedError" ? "AR wasn’t allowed. Tap again and choose Allow." : "AR didn’t start on this phone. You can still meet Aethria through the camera."); }
      else setNote(no === "NotSupportedError" ? "This browser can’t open a camera. Open this page in Safari or Chrome." : no === "NotAllowedError" ? "The camera is blocked. Allow it for this site in your browser’s settings, then try again." : "We couldn’t open the camera. Close other apps that use it, then try again.");
    } finally { setOpening(false); }
  }
  const tell = seen.lost ? "Hold on. Move your phone slowly, so it finds its place again." : seen.phase === "search" ? (seen.way === "xr" ? "Point your phone at the floor and move it slowly." : "Point your phone at the floor, a few steps away.") : seen.phase === "aim" ? "Tap to let Aethria in." : seen.tall || (seen.line ? "" : HINTS[hint] ?? "");

  return (
    <main data-aethria-room className="fixed inset-0 overflow-hidden overscroll-none bg-bg select-none">
      <video ref={video} playsInline muted aria-hidden className={cx("absolute inset-0 size-full object-cover transition-opacity duration-700", seen.way === "camera" ? "opacity-100" : "opacity-0")} />
      <canvas ref={canvas} aria-hidden className={cx("absolute inset-0 size-full transition-opacity duration-700", ready && !flat ? "opacity-100" : "opacity-0")} />
      <div ref={overlay} className="absolute inset-0">
        <div ref={pad} data-pad className="absolute inset-0 touch-none" />
        {/* The room writes in this one itself, so that it can be measured and stay readable while it fades. */}
        <p ref={bubble} role="status" className="pointer-events-none absolute top-0 left-0 w-max max-w-[min(17rem,80vw)] rounded-2xl border border-line bg-surface px-4 py-2.5 text-center text-ink opacity-0 shadow-sm transition-opacity duration-200" />

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-[max(1rem,env(safe-area-inset-left))] pt-[calc(1rem+env(safe-area-inset-top))]">
          {away ? <button type="button" aria-label="Leave the room" onClick={() => room.current?.leave()} className={ROUND}><X /></button> : <Link href="/" aria-label="Back to CodeCitadel" className={ROUND}><ArrowLeft /></Link>}
          <div className="flex gap-2">
            {away && here && <button type="button" onClick={() => room.current?.again()} className={cx(PILL, "inline-flex min-h-12 items-center gap-2 px-4 font-medium [&_svg]:size-5")}><RefreshCw />New spot</button>}
            <button type="button" aria-label="Sounds" aria-pressed={sound} onClick={() => setSound(!sound)} className={ROUND}>{sound ? <Volume /> : <VolumeOff />}</button>
          </div>
        </div>

        {seen.away !== 0 && <button type="button" onClick={() => room.current?.comeHere()} className={cx(PILL, "absolute top-1/2 inline-flex min-h-12 -translate-y-1/2 items-center gap-2 px-4 font-medium [&_svg]:size-5", seen.away < 0 ? "left-[max(1rem,env(safe-area-inset-left))]" : "right-[max(1rem,env(safe-area-inset-right))]")}>{seen.away < 0 && <ArrowLeft />}Call Aethria{seen.away > 0 && <ArrowRight />}</button>}

        {away && <div className="pointer-events-none absolute inset-x-0 bottom-0 grid justify-items-center gap-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {seen.phase === "search" && !seen.lost && <svg viewBox="0 0 120 96" aria-hidden className="ar-scan w-32"><path d="M60 58 112 76 60 94 8 76Z" fill="var(--brand-soft)" fillOpacity="0.85" stroke="var(--brand)" strokeWidth="2.5" strokeLinejoin="round" /><g className="ar-phone"><rect x="45" y="8" width="30" height="54" rx="6" fill="var(--surface)" stroke="var(--brand)" strokeWidth="2.5" /><path d="M56 14h8" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" /></g></svg>}
          {tell && <p key={tell} role="status" className="mx-4 animate-[pop_200ms_ease-out] rounded-full border border-line bg-surface/90 px-5 py-2.5 text-center font-medium text-ink shadow-sm">{tell}</p>}
          {here && <Asks room={room} />}
        </div>}

        {!away && <section className="pointer-events-none absolute inset-x-0 bottom-0 max-h-full animate-[pop_400ms_ease-out] px-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] lg:inset-y-0 lg:right-auto lg:flex lg:w-[52%] lg:items-center lg:px-0 lg:pb-0 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] short:inset-y-0 short:right-auto short:flex short:w-1/2 short:items-center short:pt-16 short:pb-2 short:pl-[max(1.25rem,env(safe-area-inset-left))]">
          <div className="mx-auto max-w-md text-center lg:mx-0 lg:max-w-xl lg:text-left short:mx-0 short:text-left">
            {flat && <div className="pointer-events-auto mb-4 flex justify-center lg:justify-start short:hidden"><AethriaMascot stage className="w-40" /></div>}
            <h1 className="text-[2.1rem] leading-[1.06] tracking-[-0.025em] sm:text-5xl lg:text-[4rem] short:text-[1.75rem]!">Aethria wants to see your room</h1>
            <p className="mt-3 text-lg text-muted sm:text-xl lg:mt-6 lg:max-w-[42ch] short:mt-2 short:text-base">{flat ? "This browser can’t show 3D, so here is Aethria as we draw it. Tap it. For the real thing, open this page in Chrome on your phone." : WORDS[can ?? "studio"]}</p>
            {note && <p role="alert" className="pointer-events-auto mt-4 rounded-xl bg-warn-soft px-4 py-3 text-warn">{note}</p>}
            {can && can !== "studio" && !flat && <><Button onClick={open} disabled={!ready || opening} className="pointer-events-auto mt-6 min-h-14! w-full px-8! text-lg lg:w-auto short:mt-3 short:min-h-12!">{opening ? "Opening the camera" : "Let Aethria in"}</Button>
              {can === "camera" && <p className="mt-3 text-sm text-muted">This phone can’t measure a room, so Aethria stays in place while you turn, but not while you walk. An Android phone with AR in Chrome does both.</p>}</>}
            {can === "studio" && <>
              {!flat && <div className="mt-6 lg:-ml-4"><Asks room={room} /></div>}
              <div className="mt-8 hidden items-center gap-5 lg:flex"><div role="img" aria-label="QR code that opens this page on your phone" className="size-28 shrink-0 rounded-xl border border-line bg-white p-2.5" dangerouslySetInnerHTML={{ __html: qr }} /><p className="max-w-[26ch] text-lg text-muted"><strong className="block font-semibold text-ink">Bring it into your room</strong>Scan this with your phone. On Android, use Chrome.</p></div>
            </>}
          </div>
        </section>}
      </div>
    </main>
  );
}

/** Things to ask for. They slide sideways when they don't fit. */
const Asks = ({ room }: { room: React.RefObject<Room | null> }) => (
  <ul aria-label="Ask Aethria to" className="pointer-events-auto flex max-w-full gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">{ASKS.map(([act, name]) => <li key={act}><button type="button" onClick={() => room.current?.ask(act)} className={cx(PILL, "min-h-12 px-5 font-medium whitespace-nowrap")}>{name}</button></li>)}</ul>
);
