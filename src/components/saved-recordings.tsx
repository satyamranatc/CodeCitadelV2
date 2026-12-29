"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { downloadName, endingOf, fmtLength, fmtSize, youtubeTitle, type Saved } from "@/lib/class-recording";
import { fmtDateTime } from "@/lib/format";
import { allSaved, deleteSaved, onSaved, openSaved, updateSavedNote } from "./class-recorder";
import { CopyButton, Modal } from "./client";
import { Check, ExternalLink, Film, Trash2, Upload } from "./icons";
import Link from "./link";
import { Badge, Button, buttonClass, cx, List, Meter, Panel, Section } from "./ui";
import {
  clearRecordingLogs,
  pauseUpload,
  setAutoDeleteAfterUpload,
  uploadRecording,
  useAutoDeleteAfterUpload,
  useRecordingLogs,
  useUploads,
  type LogKind,
  type UploadProgress,
} from "./youtube-uploader";

const LOG_STYLE: Record<LogKind, { label: string; tone: "neutral" | "brand" | "warn" | "danger" }> = {
  recorded: { label: "Recorded", tone: "neutral" },
  uploading: { label: "Uploading", tone: "warn" },
  uploaded: { label: "YouTube", tone: "brand" },
  lecture: { label: "Lectures", tone: "brand" },
  deleted: { label: "Auto-deleted", tone: "neutral" },
  error: { label: "Issue", tone: "danger" },
};

function PipelineSteps({
  uploaded,
  inLectures,
  up,
  autoDelete,
}: {
  uploaded: boolean;
  inLectures: boolean;
  up?: UploadProgress;
  autoDelete: boolean;
}) {
  const uploading = up?.state === "starting" || up?.state === "uploading";
  const publishing = up?.state === "publishing";
  const cleaning = up?.state === "cleaning";
  const step = (done: boolean, active: boolean, label: string) => (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        done
          ? "bg-brand-soft text-brand-strong"
          : active
            ? "bg-gold-soft text-gold"
            : "bg-sunken text-muted",
      )}
    >
      {done && <Check className="size-3" aria-hidden />}
      {label}
    </span>
  );

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {step(true, false, "1. Recorded")}
      {step(uploaded, uploading, uploading ? `2. YouTube ${up.percent}%` : "2. YouTube (Unlisted)")}
      {step(inLectures, publishing, publishing ? "3. Adding to Lectures…" : "3. Class Lectures")}
      {autoDelete && step(Boolean(up?.deletedLocal), cleaning, cleaning ? "4. Cleaning file…" : "4. Auto-delete")}
    </div>
  );
}

/**
 * Local recording files, editable YouTube/Lecture titles, auto-delete toggle, live upload pipeline,
 * and persistent activity logs. Pass `classId` on a class's Live tab, or omit it on `/admin/youtube` to view all classes.
 */
export function SavedRecordings({
  classId,
  className,
  youtubeConnected = false,
}: {
  classId?: string;
  className?: string;
  youtubeConnected?: boolean;
}) {
  const { data = [], mutate } = useSWR(["recordings-here", classId ?? "all"], () => allSaved(classId).catch(() => []));
  const uploads = useUploads();
  const allLogs = useRecordingLogs();
  const autoDelete = useAutoDeleteAfterUpload();
  const [busy, setBusy] = useState(false);
  const [draftTitles, setDraftTitles] = useState<Record<string, string>>({});

  useEffect(() => onSaved(() => void mutate()), [mutate]);

  const logs = classId ? allLogs.filter((l) => l.classId === classId) : allLogs;
  if (!data.length && !logs.length) return null;

  const totalBytes = data.reduce((sum, s) => sum + s.size, 0);

  const saveCopy = async (s: Saved & { part: number }) => {
    try {
      const url = URL.createObjectURL(await openSaved(s)), a = document.createElement("a");
      a.href = url; a.download = downloadName(s); a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      toast.error("That recording didn’t open. It may have been deleted by the browser.");
      void mutate();
    }
  };

  const drop = async (s: Saved, close: () => void) => {
    setBusy(true);
    pauseUpload(s.id);
    try { await deleteSaved(s); close(); }
    catch { toast.error("That didn’t work. Close other tabs of this class and try again."); }
    setBusy(false);
    void mutate();
  };

  const commitTitle = async (s: Saved & { part: number }) => {
    const raw = (draftTitles[s.id] ?? "").trim();
    if (!raw || raw === youtubeTitle(s)) return;
    await updateSavedNote(s.id, { title: raw.slice(0, 100) });
    toast.success("Title saved for YouTube & Lectures");
  };

  const startUpload = async (s: Saved & { part: number; size: number }) => {
    const pending = draftTitles[s.id]?.trim();
    const target = pending && pending !== s.title ? { ...s, title: pending.slice(0, 100) } : s;
    if (pending && pending !== s.title) {
      await updateSavedNote(s.id, { title: pending.slice(0, 100) }).catch(() => {});
    }
    await uploadRecording(target);
    void mutate();
  };

  return (
    <div className={cx("space-y-6", className)}>
      <Section title={classId ? "Recordings & YouTube Upload" : "Local Recording Files & Upload Pipeline"}>
        {/* Top Control Bar: Local storage summary + Auto-delete toggle */}
        <Panel className="mb-4 flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ink">
                {data.length ? `${data.length} local ${data.length === 1 ? "file" : "files"} (${fmtSize(totalBytes)})` : "No local files waiting"}
              </span>
              {youtubeConnected ? (
                <Badge tone="brand">YouTube Connected</Badge>
              ) : (
                <Link href="/admin/youtube" className="text-xs font-medium text-brand-strong underline underline-offset-4">
                  Connect YouTube
                </Link>
              )}
            </div>
            <p className="text-xs text-muted">
              Recordings run locally in this browser (zero server load), upload straight to YouTube as Unlisted, and post to each class&rsquo;s Lectures tab.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-sunken/60 px-3.5 py-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={autoDelete}
              onChange={(e) => {
                setAutoDeleteAfterUpload(e.target.checked);
                toast.success(
                  e.target.checked
                    ? "Auto-delete ON: local files will be cleared after YouTube & Lectures confirm."
                    : "Auto-delete OFF: local files will stay on this computer until you delete them.",
                );
              }}
              className="size-4 accent-brand"
            />
            <span>Auto-delete local file after upload</span>
          </label>
        </Panel>

        {/* Local Files List */}
        {data.length > 0 && (
          <div className="space-y-3">
            {data.map((s) => {
              const up = uploads[s.id];
              const videoId = s.videoId ?? up?.videoId;
              const lectureId = s.lectureId ?? up?.lectureId;
              const active =
                up?.state === "starting" || up?.state === "uploading" || up?.state === "publishing" || up?.state === "cleaning";
              const resumable = !videoId && !active && Boolean(s.uploadUrl || up?.state === "paused" || up?.state === "error");
              const ytUrl = videoId ? `https://youtu.be/${videoId}` : "";
              const titleVal = draftTitles[s.id] ?? youtubeTitle(s);
              const fileName = downloadName(s);

              return (
                <Panel key={s.id} className="p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">
                        <Film className="size-5" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        {/* Editable Title for YouTube & Lectures */}
                        {!videoId && !active ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              aria-label="YouTube & Lecture title"
                              maxLength={100}
                              value={titleVal}
                              onChange={(e) => setDraftTitles((prev) => ({ ...prev, [s.id]: e.target.value }))}
                              onBlur={() => void commitTitle(s)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void commitTitle(s);
                                }
                              }}
                              className="field min-h-9! max-w-md py-1 text-sm font-semibold"
                            />
                            {!classId && <Badge>{s.className}</Badge>}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-ink">{titleVal}</p>
                            {!classId && <Badge>{s.className}</Badge>}
                          </div>
                        )}

                        <p className="text-xs text-muted">
                          <span className="font-mono text-ink/80">{fileName}</span>
                          {" · "}
                          {fmtLength(s.seconds)} · {fmtSize(s.size)} · {endingOf(s.type).toUpperCase()}
                          {" · "}
                          {fmtDateTime(new Date(s.at))}
                          {!s.done ? " · closed early" : ""}
                        </p>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {videoId ? (
                        <>
                          {!lectureId && (
                            <Button size="sm" onClick={() => void startUpload(s)}>
                              Add to Lectures
                            </Button>
                          )}
                          <a href={ytUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                            <ExternalLink className="size-3.5" aria-hidden />
                            YouTube
                          </a>
                          <CopyButton text={ytUrl} label="Copy link" />
                          <Link href={`/classes/${s.classId}/lectures`} className={buttonClass("quiet", "sm")}>
                            Lectures
                          </Link>
                        </>
                      ) : active ? (
                        <Button size="sm" variant="secondary" onClick={() => pauseUpload(s.id)}>Pause</Button>
                      ) : youtubeConnected ? (
                        <Button size="sm" onClick={() => void startUpload(s)}>
                          <Upload className="size-3.5" aria-hidden />
                          {resumable ? "Resume upload" : "Upload to YouTube"}
                        </Button>
                      ) : null}

                      <Button size="sm" variant="secondary" onClick={() => void saveCopy(s)}>Save copy</Button>

                      <Modal
                        title="Delete this local recording?"
                        trigger={<Button size="sm" variant="quiet" aria-label="Delete recording"><Trash2 className="size-4" aria-hidden /></Button>}
                      >
                        {(close) => (
                          <>
                            <p className="text-muted">
                              Deletes <strong className="text-ink">{fileName}</strong> ({fmtSize(s.size)}) from this browser.{" "}
                              {videoId ? "The Unlisted video on YouTube and Lectures stay untouched." : "A copy you saved before stays where it is."}
                            </p>
                            <div className="mt-6 flex justify-end gap-2">
                              <Button variant="secondary" onClick={close}>Cancel</Button>
                              <Button variant="danger" disabled={busy} onClick={() => void drop(s, close)}>Delete file</Button>
                            </div>
                          </>
                        )}
                      </Modal>
                    </div>
                  </div>

                  {/* 4-Step Pipeline Status & Live Progress Bar */}
                  <div className="space-y-2 border-t border-line pt-3">
                    <PipelineSteps uploaded={Boolean(videoId)} inLectures={Boolean(lectureId)} up={up} autoDelete={autoDelete} />
                    {active && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-muted">
                          <span>
                            {up.state === "starting"
                              ? "Opening YouTube resumable session…"
                              : up.state === "publishing"
                                ? "Adding Unlisted link to class Lectures…"
                                : up.state === "cleaning"
                                  ? "Auto-deleting local file…"
                                  : `Uploading directly to YouTube: ${fmtSize(up.sent)} of ${fmtSize(up.total)}`}
                          </span>
                          <span className="num font-semibold text-brand-strong">{up.percent}%</span>
                        </div>
                        <Meter value={up.percent} label={`Uploading ${up.percent}%`} />
                      </div>
                    )}
                    {!active && up?.error && (
                      <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-medium text-danger">{up.error}</p>
                    )}
                  </div>
                </Panel>
              );
            })}
          </div>
        )}
      </Section>

      {/* Persistent Activity & Upload Logs */}
      {logs.length > 0 && (
        <Section title="Recording & Upload Logs">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs text-muted">
              Tracks every recording, YouTube Unlisted upload, Lectures entry, and auto-deleted local file in this browser.
            </p>
            <Button size="sm" variant="quiet" onClick={() => clearRecordingLogs(classId)}>
              Clear logs
            </Button>
          </div>
          <List>
            {logs.slice(0, 20).map((log) => {
              const meta = LOG_STYLE[log.kind];
              const ytUrl = log.videoId ? `https://youtu.be/${log.videoId}` : "";
              return (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span className="font-medium text-ink">{log.title}</span>
                      {!classId && <span className="text-xs text-muted">· {log.className}</span>}
                    </div>
                    <p className="text-xs text-muted">
                      {log.detail} · <span className="font-mono">{log.fileName}</span> · {fmtDateTime(new Date(log.at))}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {ytUrl && (
                      <a href={ytUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                        <ExternalLink className="size-3.5" aria-hidden />
                        YouTube
                      </a>
                    )}
                    {log.lectureId && (
                      <Link href={`/classes/${log.classId}/lectures`} className={buttonClass("quiet", "sm")}>
                        Open Lectures
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </List>
        </Section>
      )}
    </div>
  );
}
