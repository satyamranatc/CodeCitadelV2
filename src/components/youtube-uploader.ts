"use client";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import {
  baseVideoMime,
  downloadName,
  fmtLength,
  fmtSize,
  parseUploadedRange,
  youtubeTitle,
  type Saved,
} from "@/lib/class-recording";
import { publishRecordedLecture } from "@/server/actions/youtube";
import { deleteSaved, openSaved, updateSavedNote } from "./class-recorder";

/**
 * Direct browser-to-YouTube resumable uploader + Lecture publisher + Auto-delete + Activity Logs (Architect only).
 * - Video bytes go straight from OPFS in the browser to Google's upload URI (zero backend load).
 * - Uses 8 MiB chunks (multiple of 256 KiB as required by YouTube Data API v3).
 * - Persists `uploadUrl` in the OPFS sidecar `.json` so interrupted uploads or closed tabs resume from the exact byte offset.
 * - After YouTube confirms the Unlisted video, automatically publishes it to that class's Lectures tab and (when enabled) deletes the large local file.
 */

const CHUNK_BYTES = 8 * 1024 * 1024;
const MAX_RETRIES = 4;
const LOGS_KEY = "cc_recording_logs_v1";
const AUTO_DELETE_KEY = "cc_auto_delete_after_upload";
const MAX_LOGS = 60;

export type UploadStage = "starting" | "uploading" | "publishing" | "cleaning" | "paused" | "done" | "error";

export interface UploadProgress {
  id: string;
  classId: string;
  title: string;
  state: UploadStage;
  sent: number;
  total: number;
  percent: number;
  videoId?: string;
  lectureId?: string;
  deletedLocal?: boolean;
  error?: string;
}

export type LogKind = "recorded" | "uploading" | "uploaded" | "lecture" | "deleted" | "error";

export interface RecordingLogEntry {
  id: string;
  recordingId: string;
  at: number;
  classId: string;
  className: string;
  title: string;
  fileName: string;
  size: number;
  seconds: number;
  kind: LogKind;
  detail: string;
  videoId?: string;
  lectureId?: string;
}

export type PendingPromptItem = Saved & { part: number; size: number };

let stateMap: Record<string, UploadProgress> = {};
let logsCache: RecordingLogEntry[] | null = null;
let autoDeleteCache: boolean | null = null;
let pendingPrompt: PendingPromptItem | null = null;
const listeners = new Set<() => void>();
const controllers = new Map<string, AbortController>();

export function queueUploadPrompt(item: PendingPromptItem) {
  pendingPrompt = item;
  notify();
}
export function dismissUploadPrompt() {
  if (!pendingPrompt) return;
  pendingPrompt = null;
  notify();
}

const notify = () => {
  for (const fn of [...listeners]) fn();
};

const readLogs = (): RecordingLogEntry[] => {
  if (typeof window === "undefined") return [];
  if (logsCache) return logsCache;
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    logsCache = Array.isArray(parsed) ? (parsed as RecordingLogEntry[]).slice(0, MAX_LOGS) : [];
  } catch {
    logsCache = [];
  }
  return logsCache;
};

export function addRecordingLog(entry: Omit<RecordingLogEntry, "id" | "at">) {
  if (typeof window === "undefined") return;
  const full: RecordingLogEntry = { ...entry, id: crypto.randomUUID(), at: Date.now() };
  const next = [full, ...readLogs()].slice(0, MAX_LOGS);
  logsCache = next;
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
  notify();
}

export function clearRecordingLogs(classId?: string) {
  if (typeof window === "undefined") return;
  const next = classId ? readLogs().filter((l) => l.classId !== classId) : [];
  logsCache = next;
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  notify();
}

export function recordSavedEvent(s: Saved & { part: number; size?: number }) {
  addRecordingLog({
    recordingId: s.id,
    classId: s.classId,
    className: s.className,
    title: youtubeTitle(s),
    fileName: downloadName(s),
    size: s.size ?? 0,
    seconds: s.seconds,
    kind: "recorded",
    detail: `Saved locally (${fmtLength(s.seconds)}${s.size ? `, ${fmtSize(s.size)}` : ""})`,
  });
}

export function getAutoDeleteAfterUpload(): boolean {
  if (typeof window === "undefined") return true;
  if (autoDeleteCache !== null) return autoDeleteCache;
  try {
    const v = localStorage.getItem(AUTO_DELETE_KEY);
    autoDeleteCache = v === null ? true : v === "1";
  } catch {
    autoDeleteCache = true;
  }
  return autoDeleteCache;
}

export function setAutoDeleteAfterUpload(on: boolean) {
  autoDeleteCache = on;
  try {
    localStorage.setItem(AUTO_DELETE_KEY, on ? "1" : "0");
  } catch {
    // ignore
  }
  notify();
}

const setProgress = (id: string, next: UploadProgress | null) => {
  const copy = { ...stateMap };
  if (next) copy[id] = next;
  else delete copy[id];
  stateMap = copy;
  updateUnloadGuard();
  notify();
};

const warnClose = (e: BeforeUnloadEvent) => e.preventDefault();
let guardOn = false;
function updateUnloadGuard() {
  if (typeof window === "undefined") return;
  const active = Object.values(stateMap).some(
    (u) => u.state === "starting" || u.state === "uploading" || u.state === "publishing" || u.state === "cleaning",
  );
  if (active && !guardOn) {
    window.addEventListener("beforeunload", warnClose);
    guardOn = true;
  } else if (!active && guardOn) {
    window.removeEventListener("beforeunload", warnClose);
    guardOn = false;
  }
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const EMPTY_MAP: Record<string, UploadProgress> = {};
const EMPTY_LOGS: RecordingLogEntry[] = [];
export const useUploads = () => useSyncExternalStore(subscribe, () => stateMap, () => EMPTY_MAP);
export const useRecordingLogs = () => useSyncExternalStore(subscribe, readLogs, () => EMPTY_LOGS);
export const useAutoDeleteAfterUpload = () => useSyncExternalStore(subscribe, getAutoDeleteAfterUpload, () => true);
export const usePendingUploadPrompt = () => useSyncExternalStore(subscribe, () => pendingPrompt, () => null);

export function pauseUpload(id: string) {
  controllers.get(id)?.abort();
  controllers.delete(id);
  const cur = stateMap[id];
  if (cur && (cur.state === "starting" || cur.state === "uploading")) {
    setProgress(id, { ...cur, state: "paused" });
  }
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    }, { once: true });
  });

async function probeOffset(uploadUrl: string, total: number, signal: AbortSignal): Promise<{ offset: number; videoId?: string; expired?: boolean }> {
  const r = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Range": `bytes */${total}` },
    signal,
  });
  if (r.status === 200 || r.status === 201) {
    const data = (await r.json().catch(() => ({}))) as { id?: string };
    return { offset: total, videoId: data.id };
  }
  if (r.status === 308) {
    return { offset: parseUploadedRange(r.headers.get("range")) };
  }
  if (r.status === 404 || r.status === 410) {
    return { offset: 0, expired: true };
  }
  throw new Error(`YouTube resume check failed (${r.status}).`);
}

async function requestSession(
  s: Saved & { part: number },
  title: string,
  size: number,
  mimeType: "video/mp4" | "video/webm",
  signal: AbortSignal,
): Promise<{ uploadUrl?: string; error?: string; notConnected?: boolean }> {
  const r = await fetch("/api/integrations/youtube/upload", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      classId: s.classId,
      title,
      size,
      mimeType,
    }),
    signal,
  });
  const data = (await r.json().catch(() => ({}))) as { uploadUrl?: string; error?: string; trouble?: string };
  if (!r.ok || !data.uploadUrl) {
    return {
      error: data.error ?? "Could not start YouTube upload.",
      notConnected: r.status === 409 || r.status === 503 || data.trouble === "channel",
    };
  }
  return { uploadUrl: data.uploadUrl };
}

/**
 * Step 4 + Auto-delete finish step:
 * Publishes an uploaded YouTube video into the class's Lectures tab, and if auto-delete is enabled,
 * safely frees the local OPFS video file once confirmed on both YouTube and Lectures.
 */
export async function finalizeUploadedRecording(
  saved: Saved & { part: number },
  videoId: string,
  total: number,
  title: string,
): Promise<{ lectureId?: string; deletedLocal: boolean }> {
  const fileName = downloadName(saved);
  setProgress(saved.id, {
    id: saved.id,
    classId: saved.classId,
    title,
    state: "publishing",
    sent: total,
    total,
    percent: 100,
    videoId,
  });

  const pub = await publishRecordedLecture({
    classId: saved.classId,
    videoId,
    title,
    recordedAt: saved.at,
    seconds: saved.seconds,
  }).catch(() => ({ ok: false as const, message: "Could not add to Lectures automatically." }));

  let lectureId = saved.lectureId;
  let deletedLocal = false;

  if (pub.ok && pub.data?.lectureId) {
    lectureId = pub.data.lectureId;
    await updateSavedNote(saved.id, { videoId, lectureId, uploadUrl: undefined }).catch(() => {});
    addRecordingLog({
      recordingId: saved.id,
      classId: saved.classId,
      className: saved.className,
      title,
      fileName,
      size: total,
      seconds: saved.seconds,
      kind: "lecture",
      detail: `Added to ${saved.className} → Lectures`,
      videoId,
      lectureId,
    });

    if (getAutoDeleteAfterUpload()) {
      setProgress(saved.id, {
        id: saved.id,
        classId: saved.classId,
        title,
        state: "cleaning",
        sent: total,
        total,
        percent: 100,
        videoId,
        lectureId,
      });
      try {
        await deleteSaved(saved);
        deletedLocal = true;
        addRecordingLog({
          recordingId: saved.id,
          classId: saved.classId,
          className: saved.className,
          title,
          fileName,
          size: total,
          seconds: saved.seconds,
          kind: "deleted",
          detail: `Auto-deleted local file (freed ${fmtSize(total)})`,
          videoId,
          lectureId,
        });
      } catch {
        // Keep file if locked by another tab
      }
    }

    setProgress(saved.id, {
      id: saved.id,
      classId: saved.classId,
      title,
      state: "done",
      sent: total,
      total,
      percent: 100,
      videoId,
      lectureId,
      deletedLocal,
    });

    toast.success(`Published "${title}" to ${saved.className} Lectures!`, {
      description: deletedLocal
        ? `Unlisted on YouTube · Local file (${fmtSize(total)}) auto-deleted.`
        : "Unlisted on YouTube · Link added to the class Lectures tab.",
      duration: 12_000,
    });
  } else {
    const errMsg = !pub.ok ? pub.message : "Could not publish to Lectures.";
    addRecordingLog({
      recordingId: saved.id,
      classId: saved.classId,
      className: saved.className,
      title,
      fileName,
      size: total,
      seconds: saved.seconds,
      kind: "error",
      detail: `Uploaded to YouTube, but failed to add to Lectures: ${errMsg}`,
      videoId,
    });
    setProgress(saved.id, {
      id: saved.id,
      classId: saved.classId,
      title,
      state: "done",
      sent: total,
      total,
      percent: 100,
      videoId,
      error: errMsg,
    });
    toast.warning("Uploaded to YouTube, but couldn't auto-add to Lectures", { description: errMsg });
  }

  return { lectureId, deletedLocal };
}

/**
 * Uploads one saved recording from OPFS directly to YouTube as Unlisted,
 * publishes it into that class's Lectures tab, and auto-deletes the local file when enabled.
 */
export async function uploadRecording(
  saved: Saved & { part: number; size?: number },
  options: { silentIfDisconnected?: boolean } = {},
): Promise<string | null> {
  const title = youtubeTitle(saved);
  const fileName = downloadName(saved);

  // If already uploaded to YouTube, just finish publishing to Lectures
  if (saved.videoId) {
    if (!saved.lectureId) {
      await finalizeUploadedRecording(saved, saved.videoId, saved.size ?? 0, title);
    }
    return saved.videoId;
  }
  if (controllers.has(saved.id)) return null;

  const ac = new AbortController();
  controllers.set(saved.id, ac);

  const run = async (): Promise<string | null> => {
    let file: File;
    try {
      file = await openSaved(saved);
    } catch {
      if (!options.silentIfDisconnected) toast.error("Recording file is no longer in this browser.");
      return null;
    }

    const total = file.size;
    if (total < 10_000) return null;
    const mimeType = baseVideoMime(saved.type);

    setProgress(saved.id, { id: saved.id, classId: saved.classId, title, state: "starting", sent: 0, total, percent: 0 });

    let uploadUrl = saved.uploadUrl;
    let offset = 0;

    try {
      if (uploadUrl) {
        const probe = await probeOffset(uploadUrl, total, ac.signal).catch(() => ({ offset: 0, expired: true as const }));
        if ("videoId" in probe && probe.videoId) {
          await updateSavedNote(saved.id, { videoId: probe.videoId, uploadUrl: undefined });
          addRecordingLog({
            recordingId: saved.id,
            classId: saved.classId,
            className: saved.className,
            title,
            fileName,
            size: total,
            seconds: saved.seconds,
            kind: "uploaded",
            detail: `Uploaded as Unlisted (youtu.be/${probe.videoId})`,
            videoId: probe.videoId,
          });
          await finalizeUploadedRecording(saved, probe.videoId, total, title);
          return probe.videoId;
        }
        if (probe.expired) {
          uploadUrl = undefined;
          await updateSavedNote(saved.id, { uploadUrl: undefined });
        } else {
          offset = probe.offset;
        }
      }

      if (!uploadUrl) {
        const started = await requestSession(saved, title, total, mimeType, ac.signal);
        if (!started.uploadUrl) {
          if (options.silentIfDisconnected && started.notConnected) {
            setProgress(saved.id, null);
            return null;
          }
          const msg = started.error ?? "Could not start YouTube upload.";
          setProgress(saved.id, { id: saved.id, classId: saved.classId, title, state: "error", sent: 0, total, percent: 0, error: msg });
          addRecordingLog({
            recordingId: saved.id,
            classId: saved.classId,
            className: saved.className,
            title,
            fileName,
            size: total,
            seconds: saved.seconds,
            kind: "error",
            detail: msg,
          });
          toast.error(msg);
          return null;
        }
        uploadUrl = started.uploadUrl;
        await updateSavedNote(saved.id, { uploadUrl });
        addRecordingLog({
          recordingId: saved.id,
          classId: saved.classId,
          className: saved.className,
          title,
          fileName,
          size: total,
          seconds: saved.seconds,
          kind: "uploading",
          detail: `Started Unlisted upload (${fmtSize(total)})`,
        });
      }

      setProgress(saved.id, {
        id: saved.id,
        classId: saved.classId,
        title,
        state: "uploading",
        sent: offset,
        total,
        percent: Math.min(99, Math.round((offset / total) * 100)),
      });

      let retries = 0;
      while (offset < total) {
        const end = Math.min(offset + CHUNK_BYTES, total);
        const chunk = file.slice(offset, end);

        try {
          const r = await fetch(uploadUrl, {
            method: "PUT",
            headers: {
              "Content-Type": mimeType,
              "Content-Range": `bytes ${offset}-${end - 1}/${total}`,
            },
            body: chunk,
            signal: ac.signal,
          });

          if (r.status === 200 || r.status === 201) {
            const data = (await r.json().catch(() => ({}))) as { id?: string };
            const videoId = data.id;
            if (!videoId) throw new Error("YouTube finished the upload without returning a video ID.");
            await updateSavedNote(saved.id, { videoId, uploadUrl: undefined });
            addRecordingLog({
              recordingId: saved.id,
              classId: saved.classId,
              className: saved.className,
              title,
              fileName,
              size: total,
              seconds: saved.seconds,
              kind: "uploaded",
              detail: `Uploaded as Unlisted (youtu.be/${videoId})`,
              videoId,
            });
            await finalizeUploadedRecording(saved, videoId, total, title);
            return videoId;
          }

          if (r.status === 308) {
            retries = 0;
            const confirmed = parseUploadedRange(r.headers.get("range"));
            offset = confirmed > offset ? confirmed : end;
            setProgress(saved.id, {
              id: saved.id,
              classId: saved.classId,
              title,
              state: "uploading",
              sent: offset,
              total,
              percent: Math.min(99, Math.round((offset / total) * 100)),
            });
            continue;
          }

          if (r.status === 404 || r.status === 410) {
            await updateSavedNote(saved.id, { uploadUrl: undefined });
            throw new Error("The YouTube upload session expired. Click Upload to start a fresh one.");
          }

          if (r.status >= 500 || r.status === 429) {
            throw new Error(`RETRY:${r.status}`);
          }

          throw new Error(`YouTube rejected the upload (HTTP ${r.status}).`);
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") {
            setProgress(saved.id, {
              id: saved.id,
              classId: saved.classId,
              title,
              state: "paused",
              sent: offset,
              total,
              percent: Math.min(99, Math.round((offset / total) * 100)),
            });
            return null;
          }
          const transient = err instanceof TypeError || (err instanceof Error && err.message.startsWith("RETRY:"));
          if (transient && retries < MAX_RETRIES) {
            retries += 1;
            await sleep(1000 * 2 ** retries, ac.signal);
            const probe = await probeOffset(uploadUrl, total, ac.signal).catch(() => null);
            if (probe?.videoId) {
              await updateSavedNote(saved.id, { videoId: probe.videoId, uploadUrl: undefined });
              addRecordingLog({
                recordingId: saved.id,
                classId: saved.classId,
                className: saved.className,
                title,
                fileName,
                size: total,
                seconds: saved.seconds,
                kind: "uploaded",
                detail: `Uploaded as Unlisted (youtu.be/${probe.videoId})`,
                videoId: probe.videoId,
              });
              await finalizeUploadedRecording(saved, probe.videoId, total, title);
              return probe.videoId;
            }
            if (probe && !probe.expired) offset = probe.offset;
            continue;
          }
          throw err;
        }
      }

      return null;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return null;
      const msg = err instanceof Error ? err.message.replace(/^RETRY:/, "YouTube server error ") : "Upload interrupted.";
      setProgress(saved.id, {
        id: saved.id,
        classId: saved.classId,
        title,
        state: "error",
        sent: offset,
        total,
        percent: Math.min(99, Math.round((offset / total) * 100)),
        error: msg,
      });
      addRecordingLog({
        recordingId: saved.id,
        classId: saved.classId,
        className: saved.className,
        title,
        fileName,
        size: total,
        seconds: saved.seconds,
        kind: "error",
        detail: msg,
      });
      toast.error("YouTube upload paused", { description: `${msg} You can resume from the Live class tab.`, duration: 12_000 });
      return null;
    } finally {
      controllers.delete(saved.id);
    }
  };

  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(`youtube-upload:${saved.id}`, { ifAvailable: true }, async (lock) => {
      if (!lock) {
        controllers.delete(saved.id);
        return null;
      }
      return run();
    });
  }
  return run();
}
