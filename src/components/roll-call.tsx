"use client";
import { useEffect, useEffectEvent, useId, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Here } from "@/lib/attendance";
import { fmtTimeShort, plural } from "@/lib/format";
import { askAttendance, markMyAttendance, stopAttendance } from "@/server/actions/live";
import type { LiveRoom } from "@/server/live";
import type { RollAsk } from "@/server/roll";
import { Modal, useAction } from "./client";
import { Hand, Lock, X } from "./icons";
import Link from "./link";
import { useOver } from "./live-ask";
import { ping } from "./ping";
import { RoadArt } from "./roadmap-art";
import { Avatar, Badge, Button, cx, LiveDot, Ring } from "./ui";

const WHERE: Record<Here, string> = { offline: "in the classroom", online: "online" };
/** How long the answer stays up before the card goes by itself. */
const DONE_MS = 7000;
/** In the middle, below the bar at the top. Questions and news have their own corners, so nothing lies under it. Put aside, it waits above whatever is at the bottom, where it covers no title. */
const PLACE = "fixed inset-x-3 top-[calc(4.75rem+env(safe-area-inset-top))] z-60 mx-auto sm:top-24";

/** The place on a student's home screen where the button stands. Null on every other page. */
let home: HTMLElement | null = null;
const watchers = new Set<() => void>(), watchHome = (f: () => void) => { watchers.add(f); return () => void watchers.delete(f); };
const setHome = (el: HTMLElement | null) => { home = el; watchers.forEach((f) => f()); };
export const homeHas = () => Boolean(home);
/** Stands on the home screen, empty until a teacher asks. With a class live it looks at once, instead of at the next turn. */
export function RollHome({ live }: { live: boolean }) {
  useEffect(() => { if (live) window.dispatchEvent(new Event("cc-look")); }, [live]);
  return <div ref={setHome} className="empty:hidden" />;
}

/** A raised hand that waits. Once it is answered, a tick draws itself in the same place. */
function Sign({ done }: { done: boolean }) {
  return (
    <span aria-hidden className={cx("relative mx-auto grid size-18 place-items-center rounded-full transition-colors duration-300", done ? "bg-brand text-on-brand" : "bg-brand-soft text-brand-strong")}>
      {done ? <svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.6 4.6L19 7.5" pathLength={1} strokeDasharray={1} className="animate-[ink_420ms_ease-out_120ms_backwards]" /></svg>
        : <><span className="absolute inset-0 animate-ping rounded-full bg-brand-pale opacity-50 [animation-duration:1.8s] [animation-iteration-count:3]" /><Hand className="relative size-9" /></>}
    </span>
  );
}

/**
 * The teacher is taking attendance: one card over whatever a student is looking at, and one tap. Put aside, it waits as a small button,
 * so it is never lost. Once tapped it says so and goes. There is no way back here, because the server has none.
 */
export function RollCall({ asks, refresh, onUp }: { asks: RollAsk[]; /** Looks again after a tap, or when the server said no. */ refresh: () => unknown; /** Whether the card is up, so that nothing else slides in meanwhile. */ onUp?: (up: boolean) => void }) {
  const over = useOver(), place = useSyncExternalStore(watchHome, () => home, () => null), title = useId(), { pending, run } = useAction(), [mine, setMine] = useState<{ name: string; at: number; how: Here } | null>(null), [given, setGiven] = useState<string[]>([]), [aside, setAside] = useState("");
  const open = asks.filter((a) => !given.includes(a.key)), ask = mine ? undefined : open[0], key = ask?.key ?? "", waits = Boolean(key) && aside === key, up = Boolean(mine) || (Boolean(key) && !waits);
  const told = useEffectEvent((on: boolean) => onUp?.(on));
  useEffect(() => { if (key) ping(); }, [key]);
  useEffect(() => { told(up); return () => told(false); }, [up]);
  useEffect(() => { if (!mine) return; const t = setTimeout(() => setMine(null), DONE_MS); return () => clearTimeout(t); }, [mine]);
  if (!over || (!ask && !mine)) return null;
  const mark = (a: RollAsk) => run(async () => { const r = await markMyAttendance({ id: a.classId }); if (!r.ok) void refresh(); return r; }, (d) => { setGiven((l) => [...l, a.key]); if (d) setMine({ name: a.className, ...d }); void refresh(); });
  // On the home screen it stands in the page itself, one line for each class that asks, until it is tapped or the class ends.
  if (waits && place) return createPortal(<ul className="mb-5 space-y-3">{open.map((a) => (
    <li key={a.key} className="flex animate-[pop_200ms_ease-out] flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-brand-pale bg-brand-soft p-4 sm:px-6">
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand"><Hand className="size-6" /></span>
      <p className="min-w-0 flex-1 basis-44 leading-snug"><strong className="block font-semibold break-words">{a.className}</strong>Your teacher is taking attendance.</p>
      <Button disabled={pending} onClick={() => mark(a)} className="min-h-12! max-sm:w-full">{pending ? "Marking you present" : "Mark my attendance"}</Button>
    </li>))}</ul>, place);
  if (waits) return createPortal(<button type="button" onClick={() => setAside("")} className="fixed inset-x-3 bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-60 mx-auto flex min-h-11 w-max cursor-pointer animate-[pop_200ms_ease-out] items-center gap-2 rounded-full bg-brand px-5 font-medium text-on-brand shadow-lg"><Hand className="size-4.5" aria-hidden />Mark my attendance</button>, over);
  return createPortal(
    <section role="dialog" aria-labelledby={title} className={cx(PLACE, "max-w-sm animate-[pop_300ms_cubic-bezier(0.2,0.8,0.2,1)] rounded-3xl border border-line bg-surface px-6 pt-8 pb-5 text-center text-ink shadow-[0_24px_64px_-16px_rgb(15_23_42/0.45)]")}>
      <button type="button" title={mine ? "Close" : "Later"} onClick={() => (mine ? setMine(null) : setAside(key))} className="absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-4.5" aria-hidden /><span className="sr-only">{mine ? "Close" : "Later"}</span></button>
      <Sign done={Boolean(mine)} />
      <h2 id={title} role="status" className="mt-5 text-xl!">{mine ? "You’re marked present" : "Are you in class?"}</h2>
      {mine ? <p className="mt-1 text-muted">{mine.name}, <span className="num">{fmtTimeShort(mine.at)}</span>, {WHERE[mine.how]}</p> : <p className="mt-1 text-muted">Your teacher is taking attendance in <strong className="font-medium break-words text-ink">{ask!.className}</strong>.</p>}
      {!mine && <Button disabled={pending} onClick={() => mark(ask!)} className="mt-6 min-h-13! w-full rounded-2xl! text-lg">{pending ? "Marking you present" : "Mark my attendance"}</Button>}
      <p className={cx("flex items-center justify-center gap-1.5 text-sm text-muted", mine ? "mt-5 rounded-xl bg-sunken py-2.5" : "mt-3")}><Lock className="size-4 shrink-0" aria-hidden />{mine ? "Locked. Only your teacher can change it." : "One tap, and only your teacher can change it."}</p>
    </section>, over);
}

type Student = LiveRoom["roster"][number];
const Names = ({ title, list, end }: { title: string; list: Student[]; end?: (s: Student) => React.ReactNode }) => list.length > 0 && (
  <section><h3 className="mb-1 text-sm! text-muted">{title} (<span className="num">{list.length}</span>)</h3><ul>{list.map((s) => <li key={s.id} className="flex min-h-12 items-center gap-3"><Avatar name={s.name} photo={s.photo} className="size-9 text-sm" /><span className="min-w-0 flex-1 truncate">{s.name}</span>{end?.(s)}</li>)}</ul></section>
);
/** For the teacher, in the bar of a live class: asks everyone who is here, and shows who has answered as they tap. */
export function RollDesk({ classId, room, refresh }: { classId: string; room: LiveRoom; refresh: () => unknown }) {
  const { pending, run } = useAction(), roll = room.roll, open = Boolean(roll?.open), of = room.roster.length;
  const marked = room.roster.filter((s) => s.marked).sort((a, b) => b.marked!.at - a.marked!.at), away = room.roster.filter((s) => s.away), left = room.roster.filter((s) => !s.marked && !s.away), count = `${marked.length} of ${of}`;
  const ask = () => run(() => askAttendance({ id: classId }), () => void refresh()), stop = () => run(() => stopAttendance({ id: classId }), () => void refresh());
  return (
    <Modal title="Attendance" trigger={<Button size="sm" variant="secondary" title={open ? `Asking for attendance, ${count} marked` : "Attendance"} className="max-sm:size-11 max-sm:px-0! data-[open=true]:max-sm:w-auto data-[open=true]:max-sm:px-3!" data-open={open}>{open ? <LiveDot /> : <Hand aria-hidden />}<span className={cx(open ? "num" : "max-sm:sr-only")}>{open ? count : "Attendance"}</span>{open && <span className="sr-only">marked their attendance</span>}</Button>}>
      {!of ? <p className="text-muted">There are no students in this class yet.</p> : !roll ? (
        <div className="text-center"><RoadArt name="bubble" className="mx-auto size-24" />
          <p className="mx-auto mt-3 max-w-[42ch] text-muted">A card comes up for {of === 1 ? "your student" : `all ${of} students`}, in the room and online. One tap marks them present in today&rsquo;s register. After that, only you can change it.</p>
          {room.rollDue && <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3">It starts by itself at <strong className="num font-semibold">{fmtTimeShort(room.rollDue)}</strong>. You can also ask now.</p>}
          <Button className="mt-6 min-h-12! w-full" disabled={pending} onClick={ask}><Hand aria-hidden />Ask for attendance</Button></div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-5"><Ring value={(marked.length / of) * 100} className="size-24 shrink-0"><strong className="block text-2xl font-semibold">{marked.length}</strong><span className="text-sm text-muted">of {of}</span></Ring>
            <div className="min-w-0 flex-1"><p className="font-semibold" role="status">{!left.length ? "Everyone is marked" : open ? "Asking your class now" : roll.byItself ? "Attendance is done" : "You stopped asking"}</p><p className="text-sm text-muted">{open ? (roll.until ? `Since ${fmtTimeShort(roll.at)}. It closes at ${fmtTimeShort(roll.until)}, and whoever didn’t answer is marked absent.` : `Since ${fmtTimeShort(roll.at)}. The card stays up until you stop, or the class ends.`) : left.length ? `${plural(left.length, "student")} didn’t answer${roll.byItself ? " and were marked absent" : ""}.` : "You can close this."}</p>
              {open ? <Button size="sm" variant="secondary" className="mt-3 max-sm:min-h-11!" disabled={pending} onClick={stop}>Stop asking</Button> : left.length > 0 && <Button size="sm" className="mt-3 max-sm:min-h-11!" disabled={pending} onClick={ask}>Ask them again</Button>}</div></div>
          <Names title="Not marked yet" list={left} />
          <Names title="Marked" list={marked} end={(s) => <><Badge tone={s.marked!.how === "online" ? "gold" : "brand"}>{s.marked!.how === "online" ? "Online" : "In the room"}</Badge><span className="num shrink-0 text-sm text-muted">{fmtTimeShort(s.marked!.at)}</span></>} />
          <Names title="Not here, marked by you" list={away} />
          <p className="flex items-start gap-2 border-t border-line pt-4 text-sm text-muted"><Lock className="mt-0.5 size-4 shrink-0" aria-hidden /><span>Students can&rsquo;t change their mark. You can, in <Link href={`/classes/${classId}/attendance`} className="font-medium text-brand-strong hover:underline">today&rsquo;s register</Link>.</span></p>
        </div>
      )}
    </Modal>
  );
}
