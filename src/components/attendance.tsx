"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { grouped, isAttended, MARKS, SESSION_KINDS, slotProblem, WEEKDAYS, type Mark, type SessionKind, type Slot } from "@/lib/attendance";
import { fmtTimeShort, plural } from "@/lib/format";
import { clearAttendance, markNoClass, saveAttendance, saveTimings, setAutoRoll } from "@/server/actions/attendance";
import { ActionButton, Modal, useAction } from "./client";
import { Check, Clock, X } from "./icons";
import { Avatar, Button, cx, Panel } from "./ui";

type Group = { days: number[]; start: string; end: string };
const blank = (): Group => ({ days: [], start: "18:00", end: "19:30" });
/** Days that share a time are picked together, since most batches meet at one time on several days. */
export function TimingsForm({ id, slots }: { id: string; slots: Slot[] }) {
  const { pending, run } = useAction(), [groups, setGroups] = useState<Group[]>(() => (slots.length ? grouped(slots) : [blank()]));
  const set = (i: number, g: Partial<Group>) => setGroups((l) => l.map((x, j) => (i === j ? { ...x, ...g } : x)));
  const all = groups.flatMap((g) => g.days.map((day) => ({ day, start: g.start, end: g.end }))), wrong = groups.some((g) => g.days.length && (!g.start || !g.end)) ? "Choose a start and an end time." : slotProblem(all);
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => saveTimings({ id, slots: all })); }}>
      {groups.map((g, i) => (
        <fieldset key={i} className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <legend className="sr-only">Timing {i + 1}</legend>
          <div className="grid grid-cols-7 gap-1.5">{WEEKDAYS.map((w) => { const on = g.days.includes(w.n); return <button key={w.n} type="button" aria-pressed={on} aria-label={w.name} onClick={() => set(i, { days: on ? g.days.filter((d) => d !== w.n) : [...g.days, w.n] })} className={cx("min-h-11 rounded-lg text-sm font-medium transition-[background-color,color,scale] active:scale-95", on ? "bg-brand text-on-brand" : "bg-sunken text-muted hover:text-ink")}>{w.short}</button>; })}</div>
          <div className="mt-4 flex items-end gap-3">
            <label className="min-w-0 flex-1"><span className="mb-1.5 block font-medium">Starts</span><input type="time" required value={g.start} onChange={(e) => set(i, { start: e.target.value })} className="field" /></label>
            <label className="min-w-0 flex-1"><span className="mb-1.5 block font-medium">Ends</span><input type="time" required value={g.end} onChange={(e) => set(i, { end: e.target.value })} className="field" /></label>
            {groups.length > 1 && <button type="button" aria-label={`Remove timing ${i + 1}`} onClick={() => setGroups((l) => l.filter((_, j) => j !== i))} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-danger"><X className="size-5" /></button>}
          </div>
        </fieldset>
      ))}
      {wrong && <p role="alert" className="text-danger">{wrong}</p>}
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={pending || Boolean(wrong)}>Save timings</Button>{groups.length < 4 && <Button variant="quiet" onClick={() => setGroups((l) => [...l, blank()])}>Add a different time</Button>}</div>
    </form>
  );
}

/** Whether attendance takes itself. Saved the moment it is changed. */
export function AutoRollSwitch({ id, on: saved }: { id: string; on: boolean }) {
  const { pending, run } = useAction(), [on, setOn] = useState(saved);
  return (
    <button type="button" role="switch" aria-checked={on} disabled={pending} onClick={() => { const next = !on; setOn(next); run(async () => { const r = await setAutoRoll({ id, on: next }); if (!r.ok) setOn(!next); return r; }); }} className="mt-5 flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left sm:p-5">
      <span className="min-w-0 flex-1"><strong className="block font-semibold">Attendance takes itself</strong><span className="mt-0.5 block text-sm text-muted">Ten minutes after the class starts, each student gets a card and taps once, in the room or online. Ten minutes later it closes, and whoever didn&rsquo;t answer is marked absent. You can change every mark.</span></span>
      <span aria-hidden className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200", on ? "bg-brand" : "bg-line-strong")}><span className={cx("absolute top-1 left-1 size-5 rounded-full bg-white shadow-sm transition-transform duration-200", on && "translate-x-5")} /></span>
    </button>
  );
}

/** What attendance does by itself today, above the register. While the card is up the page looks again now and then, so the names fill in as they tap. */
export function AutoRollNote({ auto }: { auto: { state: "waiting" | "open"; at: number; marked: number; of: number } }) {
  const router = useRouter(), open = auto.state === "open", at = fmtTimeShort(auto.at);
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, open ? 15_000 : 60_000); return () => clearInterval(t); }, [router, open]);
  return (
    <div role="status" className="mb-4 flex items-start gap-3 rounded-2xl border border-brand-pale bg-brand-soft p-4 sm:px-5">
      {open ? <span className="mt-2 text-brand-strong"><span aria-hidden className="block size-2 animate-[pulse-dot_1.6s_infinite] rounded-full bg-current" /></span> : <Clock className="mt-0.5 size-5 shrink-0 text-brand-strong" aria-hidden />}
      <p className="min-w-0 flex-1 leading-snug"><strong className="num block font-semibold">{open ? `Open now: ${auto.marked} of ${auto.of} here` : `Attendance starts by itself at ${at}`}</strong><span className="text-sm">{open ? `Your students are marking themselves. It closes at ${at}, and whoever didn’t answer is marked absent.` : "Students in the room and online mark themselves with one tap. You don’t have to do anything."}</span></p>
    </div>
  );
}

const ON: Record<Mark, string> = {
  offline: "bg-brand text-on-brand",
  online: "bg-[#0369a1] text-white",
  absent: "bg-danger text-bg",
  off: "bg-ink text-bg",
  present: "bg-brand text-on-brand",
  late: "bg-warn text-bg",
};
export interface RegisterStudent { id: string; name: string; photo?: string; roll: string; mark: Mark | null }
/** Everyone starts as Offline, so a teacher only taps Online, Absent, or Off for the exceptions. */
export function RegisterForm({ id, day, when, students, taken, held, kind: initialKind = "class", note }: { id: string; day: string; when: string; students: RegisterStudent[]; taken: boolean; held: boolean; kind?: SessionKind; note: string }) {
  const router = useRouter(), { pending, run } = useAction();
  const [kind, setKind] = useState<SessionKind>(initialKind);
  const saved = Object.fromEntries(students.map((s) => [s.id, s.mark === "present" ? "offline" : s.mark])) as Record<string, Mark | null>;
  // Somebody who had no mark yet may tap while this is open, so an empty place is filled from what is saved by now.
  const [own, setMarks] = useState(saved), marks: Record<string, Mark | null> = Object.fromEntries(students.map((s) => [s.id, own[s.id] ?? saved[s.id] ?? null])), [dirty, setDirty] = useState(!taken);
  const set = (next: Record<string, Mark | null>) => { setMarks(next); setDirty(true); };
  const changeKind = (next: SessionKind) => { setKind(next); setDirty(true); };
  const count = (m: Mark) => students.filter((s) => marks[s.id] === m).length;
  const hereCount = students.filter((s) => marks[s.id] && isAttended(marks[s.id]!)).length;
  const given = students.flatMap((s) => (marks[s.id] ? [{ student: s.id, mark: marks[s.id]! }] : [])), open = students.length - given.length;
  if (taken && !held) return (
    <Panel className="p-5 sm:p-6"><p className="text-lg font-semibold">No class {when}</p><p className="mt-1 text-muted">{note ? `${note}. ` : ""}This day doesn&rsquo;t count in anyone&rsquo;s attendance.</p><ActionButton className="mt-4" variant="secondary" action={clearAttendance.bind(null, { id, day })}>Take attendance instead</ActionButton></Panel>
  );
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Session type" className="inline-flex gap-1 rounded-xl bg-sunken p-1">
          {SESSION_KINDS.map((k) => {
            const on = kind === k.id;
            return (
              <button key={k.id} type="button" role="tab" aria-selected={on} onClick={() => changeKind(k.id)} className={cx("min-h-9 cursor-pointer rounded-lg px-4 text-sm font-medium transition-colors", on ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>
                {k.label}
              </button>
            );
          })}
        </div>
        <span className="text-sm text-muted">Recording attendance for <strong className="font-medium text-ink">{kind === "test" ? "Test" : "Class"}</strong></span>
      </div>
      <Panel className="overflow-hidden"><ul>{students.map((s) => (
        <li key={s.id} className="flex flex-wrap items-center gap-3 border-t border-line px-3 py-2.5 first:border-0 sm:flex-nowrap sm:px-5">
          <Avatar name={s.name} photo={s.photo} className="size-10 text-sm max-sm:hidden" />
          <span className="min-w-0 flex-1 leading-snug"><span className="block truncate font-medium">{s.name}</span><span className="block truncate text-sm text-muted">{s.roll || (marks[s.id] ? "" : "Not marked")}</span></span>
          <span role="radiogroup" aria-label={s.name} className="flex shrink-0 gap-1 rounded-xl bg-sunken p-1">{MARKS.map((m) => { const on = marks[s.id] === m.id; return <button key={m.id} type="button" role="radio" aria-checked={on} onClick={() => set({ ...marks, [s.id]: m.id })} className={cx("min-h-10 cursor-pointer rounded-lg px-2.5 text-sm font-medium transition-[background-color,color,scale] duration-150 active:scale-95 sm:px-3.5", on ? ON[m.id] : "text-muted hover:text-ink")}>{m.label}</button>; })}</span>
        </li>
      ))}</ul></Panel>
      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-surface p-3 shadow-lg sm:pl-5 lg:bottom-4">
        <p className="num min-w-0 flex-1 leading-snug" aria-live="polite"><span className="font-semibold">{hereCount} of {students.length} here ({kind === "test" ? "Test" : "Class"})</span><span className="block text-sm text-muted">{[count("offline") && `${count("offline")} offline`, count("online") && `${count("online")} online`, count("absent") && `${count("absent")} absent`, count("off") && `${count("off")} off`, open && `${open} not marked`].filter(Boolean).join(", ") || "Nobody is absent"}</span></p>
        {dirty ? <Button disabled={pending || !given.length} onClick={() => run(() => saveAttendance({ id, day, kind, marks: given }), () => { setDirty(false); router.refresh(); })}>{pending ? "Saving" : taken ? "Save changes" : "Save attendance"}</Button> : <span className="inline-flex min-h-11 items-center gap-2 px-3 font-medium text-brand-strong"><Check filled className="size-5" />Saved</span>}
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {(count("online") + count("absent") + count("off") + open > 0) && <Button variant="quiet" size="sm" onClick={() => set(Object.fromEntries(students.map((s) => [s.id, "offline"])))}>Mark everyone Offline</Button>}
        <NoClass id={id} day={day} taken={taken} />
        {taken && <ActionButton variant="quiet" size="sm" action={clearAttendance.bind(null, { id, day })} confirm={{ title: "Remove this day's attendance?", body: `The marks of ${plural(given.length, "student")} for this day are deleted.`, cta: "Remove" }}>Remove this day</ActionButton>}
      </div>
    </div>
  );
}
function NoClass({ id, day, taken }: { id: string; day: string; taken: boolean }) {
  const { pending, run } = useAction(), router = useRouter(), [note, setNote] = useState("");
  return (
    <Modal title="No class on this day?" trigger={<Button variant="quiet" size="sm">There was no class</Button>}>{(close) => (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => markNoClass({ id, day, note }), () => { close(); router.refresh(); }); }}>
        <p className="text-muted">It won&rsquo;t count in anyone&rsquo;s attendance.{taken && " The marks already saved for this day are removed."}</p>
        <label className="block"><span className="mb-1.5 block font-medium">Reason (optional)</span><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="Holiday" className="field" /></label>
        <Button type="submit" disabled={pending}>Mark as no class</Button>
      </form>
    )}</Modal>
  );
}
/** Jump to any day. */
export function DayPicker({ base, day, min, max }: { base: string; day: string; min: string; max: string }) {
  const router = useRouter();
  return <input type="date" aria-label="Go to a date" value={day} min={min} max={max} onChange={(e) => { const v = e.target.value; if (v && v >= min && v <= max) router.push(`${base}?day=${v}`, { scroll: false }); }} className="field w-auto!" />;
}
