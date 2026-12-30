"use client";
import { type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { downloadName, fmtLength, fmtSize, type Saved, toSend, unsure, whyRefused, youtubeTitle } from "@/lib/class-recording";
import { fmtDateTime, plural } from "@/lib/format";
import { allSaved, deleteSaved, finishSaved, lookAfter, onSaved, openSaved, updateSavedNote } from "./class-recorder";
import { CopyButton, Modal } from "./client";
import { Check as Tick, Copy, Download, ExternalLink, Film, MoreHorizontal, Pencil, Trash2, Upload } from "./icons";
import Link from "./link";
import { Badge, Button, buttonClass, Check, cx, Empty, Field, List, Meter, Section } from "./ui";
import { clearRecordingLogs, isBusy, type LogKind, pauseUpload, sendWaiting, setAutoDeleteAfterUpload, uploadAgain, type UploadProgress, uploadRecording, useAskTrouble, useAutoDeleteAfterUpload, useRecordingLogs, useUploads, watchUploaded, type Waits } from "./youtube-uploader";

type Item = Saved & { part: number; size: number };
const WAITS: Record<Waits, string> = {
  turn: "Waiting for its turn. One recording goes up at a time.",
  class: "Waiting until your live class is over, so the class gets all the internet.",
  offline: "No internet. It goes on by itself when the internet is back.",
  again: "The connection broke. It tries again by itself.",
  quota: "YouTube’s limit for today is reached. It goes on by itself, tomorrow at the latest, when CodeCitadel is open.",
};
const LOG: Record<LogKind, [string, "neutral" | "brand" | "danger"]> = { recorded: ["Recorded", "neutral"], uploading: ["Uploading", "neutral"], uploaded: ["On YouTube", "brand"], lecture: ["In Lectures", "brand"], deleted: ["Tidied up", "neutral"], error: ["Problem", "danger"] };
/** Nobody needs the seconds of an hour that is still ahead. */
const fmtLeft = (s: number) => (s < 60 ? "less than a minute left" : s < 5400 ? `about ${plural(Math.round(s / 60), "minute")} left` : `about ${Math.round(s / 3600)} hours left`);

/** The four steps on the way to the students, as one line that fills up. */
const STEPS = ["Recorded", "On YouTube", "In Lectures", "Plays"] as const;
function Way({ at }: { at: number }) {
  return (
    <ol aria-label={`${STEPS[Math.min(at, 4) - 1]}. Step ${at} of 4.`} className="mt-3 grid max-w-md grid-cols-4 gap-1.5">{STEPS.map((s, i) => (
      <li key={s} className="min-w-0"><span className={cx("block h-1.5 rounded-full transition-colors duration-500", i < at ? "bg-brand" : "bg-sunken")} /><span className={cx("mt-1 block text-sm leading-tight", i < at ? "text-ink" : "text-muted")}>{s}</span></li>
    ))}</ol>
  );
}

/** What a recording is waiting for, or what went wrong, in one sentence. */
function status(s: Item, up: UploadProgress | undefined, trouble: string): { text: ReactNode; bad?: boolean } | null {
  if (!s.done) return { text: "This class is still going on. Open it again, and the recording goes on in this same video." };
  if (s.refused) return { bad: true, text: `YouTube didn’t take this video. ${whyRefused(s.refused)} The recording is safe on this computer${s.lectureId ? ", but the lecture in the class doesn’t play until you upload it again" : ""}.` };
  if (up?.state === "error") return { bad: true, text: up.error };
  if (up?.state === "waiting") return { text: WAITS[up.why as Waits] ?? WAITS.again };
  if (up?.state === "starting") return { text: "Starting the upload." };
  if (up?.state === "uploading") return { text: <span className="num">{fmtSize(up.sent)} of {fmtSize(up.total)}{up.left !== undefined && `, ${fmtLeft(up.left)}`}</span> };
  if (up?.state === "publishing") return { text: "Adding it to Lectures." };
  if (up?.state === "cleaning") return { text: "It plays on YouTube, so the file on this computer is being deleted." };
  if (unsure(s)) return { text: `YouTube is still preparing the video. The file stays here until it plays.${trouble && ` ${trouble}`}` };
  if (s.accepted) return s.lectureId ? null : { text: "It plays on YouTube, but it isn’t in Lectures yet." };
  if (up?.state === "paused" || s.uploadUrl) return { text: "Paused. YouTube keeps what has arrived for about a week." };
  return null;
}

function One({ s, up, trouble, connected, showClass }: { s: Item; up: UploadProgress | undefined; trouble: string; connected: boolean; showClass: boolean }) {
  const [busy, setBusy] = useState(false), title = youtubeTitle(s), videoId = s.refused ? "" : (s.videoId ?? up?.videoId ?? ""), lecture = s.refused ? "" : (s.lectureId ?? up?.lectureId ?? ""), link = `https://youtu.be/${videoId}`;
  const working = isBusy(up), moving = working || up?.state === "waiting", say = status(s, up, trouble), at = !s.done ? 1 : s.accepted ? 4 : lecture ? 3 : videoId ? 2 : 1;
  const act = async (f: () => Promise<unknown>, sorry: string) => { setBusy(true); try { await f(); } catch { toast.error(sorry); } setBusy(false); };
  const go = () => void (s.refused ? uploadAgain(s) : uploadRecording(s));
  const copy = () => act(async () => { const url = URL.createObjectURL(await openSaved(s)), a = document.createElement("a"); a.href = url; a.download = downloadName(s); a.click(); setTimeout(() => URL.revokeObjectURL(url), 60_000); }, "That recording didn’t open. The browser may have deleted it.");
  // One button for the next step. Everything else is behind the dots.
  const next = !s.done ? <Button size="sm" disabled={busy} onClick={() => void act(() => finishSaved(s), "That didn’t work. Close other tabs of this class and try again.")}>Finish it now</Button>
    : up?.why === "key" || up?.why === "setup" ? <Link href="/admin/youtube" className={buttonClass("primary", "sm")}>Connect YouTube</Link>
    : up?.why === "reload" ? <Button size="sm" onClick={() => location.reload()}>Refresh</Button>
    : moving ? <Button size="sm" variant="secondary" onClick={() => pauseUpload(s.id)}>{up?.state === "publishing" || up?.state === "cleaning" ? "Stop" : "Pause"}</Button>
    : videoId && !lecture ? <Button size="sm" onClick={go}>Add to Lectures</Button>
    : lecture ? <Link href={`/classes/${s.classId}/lectures`} className={buttonClass("secondary", "sm")}>Open Lectures</Link>
    : connected ? <Button size="sm" onClick={go}><Upload aria-hidden />{s.refused ? "Upload again" : s.uploadUrl || up?.state === "paused" ? "Go on" : up?.state === "error" ? "Try again" : "Upload"}</Button> : null;
  const item = "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left font-medium hover:bg-sunken [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted";
  return (
    <li className="border-b border-line p-4 last:border-b-0 sm:p-5">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <span className={cx("grid size-12 shrink-0 place-items-center rounded-xl", s.accepted ? "bg-brand text-on-brand" : "bg-brand-soft text-brand-strong")}>{s.accepted ? <Tick className="size-6" aria-hidden /> : <Film className="size-5" aria-hidden />}</span>
        <div className="min-w-0 flex-1 basis-48">
          <h3 className="text-base! leading-snug font-semibold break-words">{title}</h3>
          <p className="num mt-0.5 text-sm text-muted">{[showClass && !title.startsWith(s.className) && s.className, fmtDateTime(new Date(s.at)), fmtLength(s.seconds), fmtSize(s.size)].filter(Boolean).join(", ")}</p>
        </div>
        <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-between">
          {next}
          <Modal title="Recording" trigger={<button type="button" aria-label={`More for ${title}`} className="ml-auto grid size-11 cursor-pointer place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><MoreHorizontal className="size-5" aria-hidden /></button>}>{(close) => (
            <div className="-mx-3 -mb-2">
              {!videoId && !moving && s.done && <Rename s={s} className={item} />}
              {videoId && <a href={link} target="_blank" rel="noopener noreferrer" className={item} onClick={close}><ExternalLink aria-hidden />Open on YouTube</a>}
              {videoId && <button type="button" className={item} onClick={() => { void navigator.clipboard.writeText(link).then(() => toast.success("Link copied"), () => toast.error("The link couldn’t be copied.")); close(); }}><Copy aria-hidden />Copy the link</button>}
              <button type="button" className={item} onClick={() => { void copy(); close(); }}><Download aria-hidden />Save a copy as a file</button>
              <Modal title="Delete this recording?" trigger={<button type="button" className={cx(item, "text-danger [&_svg]:text-danger!")}><Trash2 aria-hidden />Delete from this computer</button>}>{(shut) => <>
                <p className="text-muted">{fmtLength(s.seconds)}, {fmtSize(s.size)}. {s.refused ? "YouTube didn’t take the video, so this may be the only copy." : unsure(s) ? "YouTube hasn’t finished with the video yet, so this may be the only copy." : videoId ? "The video on YouTube and the lecture stay." : "It isn’t on YouTube, so this may be the only copy."} It can’t be brought back.</p>
                <div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={shut}>Cancel</Button><Button variant="danger" disabled={busy} onClick={() => void act(async () => { pauseUpload(s.id); await deleteSaved(s); shut(); close(); }, "That didn’t work. Close other tabs of this class and try again.")}>Delete</Button></div>
              </>}</Modal>
            </div>
          )}</Modal>
        </div>
      </div>
      {s.done && <Way at={at} />}
      {up && (up.state === "uploading" || (up.state === "waiting" && up.sent > 0 && !videoId)) && <div className="mt-3"><Meter value={up.percent} label={`${up.percent} percent uploaded`} /></div>}
      {say && <p role={say.bad ? "alert" : "status"} className={cx("mt-2.5 text-sm", say.bad ? "rounded-xl bg-danger-soft px-3.5 py-2.5 text-danger" : "text-muted")}>{say.text}</p>}
    </li>
  );
}
function Rename({ s, className }: { s: Item; className: string }) {
  const [text, setText] = useState(youtubeTitle(s));
  return (
    <Modal title="Title" trigger={<button type="button" className={className}><Pencil aria-hidden />Change the title</button>}>{(close) => (
      <form onSubmit={(e) => { e.preventDefault(); void updateSavedNote(s.id, { title: text.trim().slice(0, 100) || undefined }).then(close, () => toast.error("The title couldn’t be saved. Try again.")); }}>
        <Field label="Title on YouTube and in Lectures"><input className="field" autoFocus maxLength={100} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={close}>Cancel</Button><Button type="submit">Save</Button></div>
      </form>
    )}</Modal>
  );
}

/**
 * The recordings on this computer and how far each has come on its way to the students. With `classId` those of one class, on its Live
 * class tab. Without it all of them, on the YouTube page, which also explains itself when there are none.
 */
export function SavedRecordings({ classId, className, youtubeConnected = false }: { classId?: string; className?: string; youtubeConnected?: boolean }) {
  const { data, mutate } = useSWR(["recordings-here", classId ?? "all"], (): Promise<Item[]> => allSaved(classId).catch(() => []));
  const { data: space } = useSWR("recordings-space", () => navigator.storage?.estimate?.().then(({ quota = 0, usage = 0 }) => quota - usage, () => 0), { refreshInterval: 60_000 });
  const uploads = useUploads(), all = useRecordingLogs(), tidy = useAutoDeleteAfterUpload(), trouble = useAskTrouble();
  useEffect(() => onSaved(() => void mutate()), [mutate]);
  // Whatever was left behind by a closed browser goes on: unfinished files, uploads, and the wait for YouTube's last word.
  useEffect(() => { void lookAfter(); void sendWaiting(); watchUploaded(); }, []);
  const logs = classId ? all.filter((l) => l.classId === classId) : all;
  if (!data) return null;
  if (!data.length && !logs.length) return classId ? null : <Section title="Recordings" className={className}><Empty title="No recordings on this computer">Share your screen in a live class, and it is recorded by itself. When the class ends, you give it a title, and it goes to YouTube and into Lectures.</Empty></Section>;
  const left = data.filter(toSend).length;
  return (
    <div className={cx("space-y-8", className)}>
      {(data.length > 0 || !classId) && <Section title="Recordings" end={data.length > 0 && <span className="num text-sm text-muted">{plural(data.length, "file")}, {fmtSize(data.reduce<number>((n, s) => n + s.size, 0))}</span>}>
        {data.length > 0 ? <List>{data.map((s) => <One key={s.id} s={s} up={uploads[s.id]} trouble={trouble} connected={youtubeConnected} showClass={!classId} />)}</List> : <Empty title="All done">Every recording is on YouTube, and nothing is left on this computer.</Empty>}
        {!youtubeConnected && classId && data.length > 0 && <p className="mt-3 text-sm text-muted">YouTube isn’t connected. <Link href="/admin/youtube" className="font-medium text-brand-strong underline underline-offset-4">Connect your channel</Link>, and recordings can go there.</p>}
        <div className="mt-4 space-y-2">
          <Check label="Delete the file here once its video plays on YouTube" checked={tidy} onChange={(e) => setAutoDeleteAfterUpload(e.target.checked)} />
          <p className="text-sm text-muted">{[left > 0 && "Uploads go on by themselves while CodeCitadel is open in this browser.", "Recordings stay on this computer until then.", space ? `There is room for ${fmtSize(space)} more.` : ""].filter(Boolean).join(" ")}</p>
        </div>
      </Section>}
      {logs.length > 0 && <details className="group rounded-2xl border border-line bg-surface">
        <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-4 font-semibold sm:px-5">What happened<span className="num text-sm font-normal text-muted">{plural(logs.length, "note")}</span></summary>
        <ul className="border-t border-line">{logs.slice(0, 30).map((l) => (
          <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-3 last:border-b-0 sm:px-5"><Badge tone={LOG[l.kind][1]}>{LOG[l.kind][0]}</Badge><span className="min-w-0 flex-1 basis-52 font-medium break-words">{l.title}</span>{l.videoId && <CopyButton text={`https://youtu.be/${l.videoId}`} label="Copy link" />}<p className="num w-full text-sm text-muted">{l.detail}, {fmtDateTime(new Date(l.at))}</p></li>
        ))}</ul>
        <div className="border-t border-line p-2 text-right"><Button size="sm" variant="quiet" onClick={() => clearRecordingLogs(classId)}>Clear these notes</Button></div>
      </details>}
    </div>
  );
}
