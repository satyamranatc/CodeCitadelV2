"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { joinLive } from "@/server/actions/live";
import { AethriaMascot } from "./aethria-mascot";
import { useAction } from "./client";
import { ChevronLeft, Maximize, Minimize, Video } from "./icons";
import { ping } from "./ping";
import { Button, LinkButton, LiveDot } from "./ui";

const WarmUp = dynamic(() => import("./warm-up").then((m) => m.WarmUp), { ssr: false, loading: () => <div className="min-h-80 rounded-3xl border border-line bg-surface" /> });
const Scene = dynamic(() => import("./waiting-scene"), { ssr: false, loading: () => <div className="size-full bg-brand-soft" /> });
const never = () => () => {};
/** Put away in this tab, it stays away: past classes are on the page under it. */
const SHUT = "live-wait-shut", wasShut = (id: string) => { try { return sessionStorage.getItem(SHUT) === id; } catch { return false; } };
const keepShut = (id: string) => { try { if (id) sessionStorage.setItem(SHUT, id); else sessionStorage.removeItem(SHUT); } catch { /* Then it only opens again next time. */ } };

const onFull = (tell: () => void) => { document.addEventListener("fullscreenchange", tell); return () => document.removeEventListener("fullscreenchange", tell); };
interface Props { classId: string; teacherName: string; schedule: string; subject: string; /** When today's class starts, if it is still to come or on now. */ begins: number | null; /** The teacher has started. */ live: boolean }
/** Over the whole window. The attendance card and the class's news still come up on top of it. */
function Whole({ classId, teacherName, schedule, subject, begins, live, close }: Props & { close: () => void }) {
  const box = useRef<HTMLDivElement>(null), full = useSyncExternalStore(onFull, () => Boolean(document.fullscreenElement), () => false), router = useRouter(), { pending, run } = useAction(), can = typeof document !== "undefined" && document.fullscreenEnabled;
  useEffect(() => {
    const el = box.current, main = document.querySelectorAll<HTMLElement>("body > *:not([data-waiting])"), hidden = [...main].filter((x) => el && !x.contains(el) && x.querySelector("#main")), old = document.body.style.overflow;
    // The page under it can't be scrolled or reached with the keyboard.
    document.body.style.overflow = "hidden"; hidden.forEach((x) => { x.inert = true; }); el?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = old; hidden.forEach((x) => { x.inert = false; }); };
  }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.fullscreenElement && !document.querySelector("dialog[open], [role=dialog]")) close(); }; document.addEventListener("keydown", key); return () => document.removeEventListener("keydown", key); }, [close]);
  // Heard in another tab too, where they may be reading the news.
  useEffect(() => { if (!live) return; ping(); const old = document.title; document.title = "Your class is live"; return () => { document.title = old; }; }, [live]);
  const flip = () => void (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen())?.catch(() => {});
  const quiet = "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-4 font-medium transition-colors hover:text-brand-strong [&_svg]:size-4.5";
  return createPortal(
    <div ref={box} data-waiting role="region" aria-label="Waiting room" tabIndex={-1} className="fixed inset-0 z-50 animate-[fade_300ms_ease-out] outline-none motion-reduce:animate-none">
      <Scene title={live ? `${teacherName} is here` : `${teacherName} will be here soon`} text={live ? "The class has started. Join when you’re ready." : "Sit back. When the class starts, the button to join comes up here."} subject={subject} begins={live ? null : begins} schedule={live ? "" : schedule}
        foot={live && <><p className="min-w-0 flex-1 basis-64 leading-snug"><strong className="block font-semibold">The class is live</strong><span className="text-sm text-muted">Joining marks you online. In the classroom? Just look around.</span></p>
          <span className="flex flex-wrap gap-2 max-sm:w-full"><LinkButton href={`/live/${classId}`} variant="secondary" className="min-h-12! max-sm:flex-1">Look around</LinkButton><Button disabled={pending} onClick={() => run(() => joinLive({ id: classId }), () => router.replace(`/live/${classId}`))} className="min-h-12! max-sm:flex-1 sm:px-7!"><Video aria-hidden />{pending ? "Joining" : "Join class"}</Button></span></>}
        bar={<><button type="button" onClick={close} className={quiet}><ChevronLeft aria-hidden />Class page</button>{can && <button type="button" onClick={flip} className={quiet}>{full ? <Minimize aria-hidden /> : <Maximize aria-hidden />}{full ? "Exit full screen" : "Full screen"}</button>}</>} />
    </div>, document.body);
}

/** A student who came early. When the teacher starts, the button to join comes up. Nobody is taken in by themselves. */
export function WaitingRoom(p: Props) {
  const mounted = useSyncExternalStore(never, () => true, () => false), [shut, setShut] = useState<boolean | null>(null), open = mounted && !(shut ?? wasShut(p.classId)), router = useRouter();
  // With the waiting room put away, the class's own page has the button.
  useEffect(() => { if (p.live && mounted && !open) router.replace(`/live/${p.classId}`); }, [p.live, p.classId, mounted, open, router]);
  const set = (to: boolean) => { setShut(to); keepShut(to ? p.classId : ""); };
  return (
    <div className="space-y-4">
      <section className="flex items-center gap-5 overflow-hidden rounded-3xl border border-line bg-linear-to-br from-brand-soft to-surface p-5 sm:gap-8 sm:p-8">
        <AethriaMascot quiet className="size-24 shrink-0 sm:size-32" />
        <div className="min-w-0"><p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-sm font-medium text-brand-strong shadow-sm"><LiveDot />You’re in the waiting room</p>
          <h2 className="mt-3 text-2xl">You’re early. Nice!</h2>
          <p className="mt-1 max-w-[52ch] text-muted">Keep this page open. When {p.teacherName} starts, you can join from here.</p>
          {p.schedule && <p className="mt-2 text-sm font-medium">{p.schedule}</p>}
          <Button variant="secondary" className="mt-4" onClick={() => set(false)}><Maximize aria-hidden />Open the waiting room</Button></div>
      </section>
      {!open && <WarmUp subject={p.subject} />}
      {open && <Whole {...p} close={() => set(true)} />}
    </div>
  );
}
