"use client";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import type { Result } from "@/lib/action";
import type { PlanDayView, PlanView, RecordingView, WatchRow } from "@/lib/app-api";
import { fmtDay } from "@/lib/format";
import { PIECE, WATCHED } from "@/lib/recording";
import { addRecording, recordingReport, removeRecording } from "@/server/actions/plan";
import { Modal, useAction } from "./client";
import { Check, Play, Plus } from "./icons";
import { Avatar, Badge, Button, cx, Field, Meter } from "./ui";

const TUBE = "https://www.youtube-nocookie.com", EVERY_MS = 20_000, MOST = 60;
interface Tools { classId: string; pending: boolean; plan: PlanView; change: (call: () => Promise<Result<PlanView>>, then?: () => void) => void }

/**
 * YouTube's player in our own frame. It says by message where it is, and only the parts that really played are sent on, so
 * jumping to the end doesn't count. No script of YouTube's runs on our page.
 */
export function Player({ classId, recording: v, title, track }: { classId: string; recording: RecordingView; title: string; track: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null), [from] = useState(v.percent >= WATCHED ? 0 : v.place);
  const at = useRef({ time: 0, length: 0, playing: false, pieces: new Set<number>() });
  const send = useEffectEvent(() => {
    const s = at.current; if (!track || !s.length || !s.pieces.size) return;
    const pieces = [...s.pieces].slice(0, MOST); for (const p of pieces) s.pieces.delete(p);
    const back = () => { for (const p of pieces) s.pieces.add(p); };
    void fetch(`/api/classes/${classId}/watched`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recording: v.id, pieces, length: s.length, place: s.time }) }).then((r) => { if (r.status === 429 || r.status >= 500) back(); }, back);
  });
  useEffect(() => {
    const el = frame.current; if (!el) return;
    let heard = false, tries = 0;
    const ask = setInterval(() => { if (heard || ++tries > 60) clearInterval(ask); else el.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "recording", channel: "widget" }), TUBE); }, 500);
    const hear = (e: MessageEvent) => {
      if (e.origin !== TUBE || e.source !== el.contentWindow || typeof e.data !== "string") return;
      let d: { info?: { currentTime?: number; duration?: number; playerState?: number } | null }; try { d = JSON.parse(e.data); } catch { return; }
      heard = true; const i = d.info, s = at.current; if (!i || typeof i !== "object") return;
      if (typeof i.duration === "number" && i.duration > 0) s.length = i.duration;
      if (typeof i.playerState === "number") { const was = s.playing; s.playing = i.playerState === 1; if (was && !s.playing && i.playerState !== 3) send(); }
      if (typeof i.currentTime === "number") { const step = i.currentTime - s.time; if (s.playing && step > 0 && step < 5) s.pieces.add(Math.floor(i.currentTime / PIECE)); s.time = i.currentTime; }
    };
    const timer = setInterval(() => send(), EVERY_MS), leave = () => { if (document.visibilityState === "hidden") send(); }, go = () => send();
    window.addEventListener("message", hear); window.addEventListener("pagehide", go); document.addEventListener("visibilitychange", leave);
    return () => { clearInterval(ask); clearInterval(timer); window.removeEventListener("message", hear); window.removeEventListener("pagehide", go); document.removeEventListener("visibilitychange", leave); go(); };
  }, []);
  return <div className="aspect-video overflow-hidden rounded-xl bg-black"><iframe ref={frame} title={title} src={`${TUBE}/embed/${v.video}?enablejsapi=1&autoplay=1&rel=0&playsinline=1&iv_load_policy=3${from > 5 ? `&start=${Math.floor(from)}` : ""}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="size-full border-0" /></div>;
}

/** The recordings of one class: a student watches, its teacher sees who has. */
export function Recordings({ day: d, ...t }: Tools & { day: PlanDayView }) {
  const { plan } = t, [open, setOpen] = useState("");
  if (!d.videos.length) return null;
  return (
    <div className="max-w-2xl space-y-3">
      {plan.isStudent && d.missed && d.videos.some((v) => v.percent < WATCHED) && <p className="rounded-xl bg-gold-soft px-4 py-3 text-gold">You were absent for this class. Watch the recording to catch up.</p>}
      {d.videos.map((v) => { const on = open === v.id, full = v.percent >= WATCHED; return (
        <div key={v.id} className="overflow-hidden rounded-2xl border border-line">
          {on && <Player classId={t.classId} recording={v} title={`${d.title}, ${v.name}`} track={plan.isStudent} />}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 sm:px-4">
            {!on && <button type="button" onClick={() => setOpen(v.id)} aria-label={`Play ${v.name}`} className="-m-1 shrink-0 rounded-full text-brand transition-[scale,filter] hover:brightness-95 active:scale-95"><Play filled className="size-14" /></button>}
            <div className="min-w-0 flex-1 basis-40"><p className="font-medium break-words">{v.name}</p>
              <p className="num text-sm text-muted">{plan.isStudent ? (full ? "Watched" : v.percent ? `${v.percent}% watched` : v.place ? "Started" : "Not watched yet") : `${v.watched} of ${plan.classSize} watched${v.opened > v.watched ? `, ${v.opened - v.watched} part of it` : ""}`}</p>
              {plan.isStudent && v.percent > 0 && !full && <div className="mt-2 max-w-56"><Meter value={v.percent} label={`${v.percent}% watched`} /></div>}
            </div>
            {plan.isStudent ? full && <Check filled className="size-6 shrink-0 text-brand" aria-label="Watched" /> : <div className="-mr-2 flex"><Report {...t} recording={v} title={d.title} /><Modal title="Remove this recording?" trigger={<Button size="sm" variant="quiet">Remove</Button>}>{(close) => <><p className="text-muted">It leaves this class, and the record of who watched it is deleted. The video stays on your YouTube.</p><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={t.pending} onClick={() => t.change(() => removeRecording({ id: t.classId, day: d.id, recording: v.id }), close)}>Remove recording</Button></div></>}</Modal></div>}
          </div>
        </div>); })}
    </div>
  );
}

export function AddRecording({ day, classId, change, pending, trigger }: Tools & { day: PlanDayView; trigger?: ReactNode }) {
  return (
    <Modal title="Add the recording" trigger={trigger ?? <Button size="sm" variant="quiet"><Plus />Add recording</Button>}>{(close) => (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); change(() => addRecording({ id: classId, day: day.id, link: String(f.get("link")), name: String(f.get("name")) }), close); }}>
        <p className="text-muted">For &ldquo;{day.title}&rdquo;{day.at && `, ${fmtDay(day.at)}`}. Students get a notification on their phone.</p>
        <Field label="YouTube link" hint="Upload the video as Unlisted. A Private video won't play here."><input name="link" required autoFocus inputMode="url" autoComplete="off" maxLength={500} placeholder="https://youtu.be/" className="field" /></Field>
        <Field label="Name (optional)" hint="Useful when one class has two videos."><input name="name" maxLength={80} placeholder="Part 1" className="field" /></Field>
        <Button type="submit" disabled={pending}>{pending ? "Adding" : "Add recording"}</Button>
      </form>)}</Modal>
  );
}

function Report({ classId, recording, title }: Tools & { recording: RecordingView; title: string }) {
  const { pending, run } = useAction(), [open, setOpen] = useState(false), [rows, setRows] = useState<WatchRow[] | null>(null);
  const show = (o: boolean) => { setOpen(o); if (o) run(() => recordingReport({ id: classId, recording: recording.id }), (r) => setRows(r ?? [])); };
  const done = rows?.filter((r) => r.percent >= WATCHED).length ?? 0;
  return (
    <Modal title="Who watched" open={open} onOpenChange={show} trigger={<Button size="sm" variant="quiet">Who watched</Button>}>
      <p className="text-muted">{title}{rows && rows.length > 0 && <span className="num">. {done} of {rows.length} watched it.</span>}</p>
      {rows ? rows.length ? <ul className="mt-4 divide-y divide-line">{rows.map((r) => <li key={r.id} className="flex items-center gap-3 py-3"><Avatar name={r.name} photo={r.photo} />
        <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-x-2"><span className="font-medium break-words">{r.name}</span>{r.absent && <Badge tone={r.percent < WATCHED ? "gold" : "neutral"}>Was absent</Badge>}</p>{r.at && <p className="text-sm text-muted">Last watched {fmtDay(r.at)}</p>}</div>
        <span className={cx("num shrink-0 text-right font-medium", r.percent >= WATCHED ? "text-brand-strong" : !r.opened && "text-muted")}>{r.percent >= WATCHED ? "Watched" : r.opened ? `${r.percent}%` : "Not opened"}</span></li>)}</ul> : <p className="mt-4 text-muted">No students have joined yet.</p>
        : <p className="mt-4 text-muted">{pending ? "Loading" : "That didn't load. Close this and try again."}</p>}
      <p className="mt-4 border-t border-line pt-3 text-sm text-muted">Counts what was really played here. Watching on YouTube itself isn&apos;t counted.</p>
    </Modal>
  );
}
