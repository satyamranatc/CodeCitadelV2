"use client";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import {
  baseVideoMime,
  fmtSize,
  parseUploadedRange,
  youtubeTitle,
  type Saved,
} from "@/lib/class-recording";
import { openSaved, updateSavedNote } from "./class-recorder";

/**
 * Direct browser-to-YouTube resumable uploader (Architect only).
 * - Video bytes go straight from OPFS in the browser to Google's upload URI (zero backend load).
 * - Uses 8 MiB chunks (multiple of 256 KiB as required by YouTube Data API v3).
 * - Persists `uploadUrl` in the OPFS sidecar `.json` so interrupted uploads or closed tabs resume from the exact byte offset.
 */

/** 8 MiB — a multiple of 256 KiB; balances fast throughput with crisp progress updates & quick retries. */
const CHUNK_BYTES = 8 * 1024 * 1024;
const MAX_RETRIES = 4;

export interface UploadProgress {
  id: string;
  state: "starting" | "uploading" | "paused" | "done" | "error";
  sent: number;
  total: number;
  percent: number;
  videoId?: string;
  error?: string;
}

let stateMap: Record<string, UploadProgress> = {};
const listeners = new Set<() => void>();
const controllers = new Map<string, AbortController>();

const notify = () => {
  for (const fn of [...listeners]) fn();
};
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
  const active = Object.values(stateMap).some((u) => u.state === "starting" || u.state === "uploading");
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
export const useUploads = () => useSyncExternalStore(subscribe, () => stateMap, () => EMPTY_MAP);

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
  size: number,
  mimeType: "video/mp4" | "video/webm",
  signal: AbortSignal,
): Promise<{ uploadUrl?: string; error?: string; notConnected?: boolean }> {
  const r = await fetch("/api/integrations/youtube/upload", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      classId: s.classId,
      title: youtubeTitle(s),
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
 * Uploads one saved recording from OPFS directly to YouTube as Unlisted.
 * Safe to call multiple times or from multiple tabs — guarded by `navigator.locks`.
 */
export async function uploadRecording(
  saved: Saved & { part: number },
  options: { silentIfDisconnected?: boolean } = {},
): Promise<string | null> {
  if (saved.videoId) return saved.videoId;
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

    setProgress(saved.id, { id: saved.id, state: "starting", sent: 0, total, percent: 0 });

    let uploadUrl = saved.uploadUrl;
    let offset = 0;

    try {
      // 1. If we already have a resumable session URI, probe Google for the exact byte offset
      if (uploadUrl) {
        const probe = await probeOffset(uploadUrl, total, ac.signal).catch(() => ({ offset: 0, expired: true as const }));
        if ("videoId" in probe && probe.videoId) {
          await updateSavedNote(saved.id, { videoId: probe.videoId, uploadUrl: undefined });
          setProgress(saved.id, { id: saved.id, state: "done", sent: total, total, percent: 100, videoId: probe.videoId });
          toast.success("Recording uploaded to YouTube (Unlisted).");
          return probe.videoId;
        }
        if (probe.expired) {
          uploadUrl = undefined;
          await updateSavedNote(saved.id, { uploadUrl: undefined });
        } else {
          offset = probe.offset;
        }
      }

      // 2. Otherwise start a fresh resumable session via our Architect-only server endpoint
      if (!uploadUrl) {
        const started = await requestSession(saved, total, mimeType, ac.signal);
        if (!started.uploadUrl) {
          if (options.silentIfDisconnected && started.notConnected) {
            setProgress(saved.id, null);
            return null;
          }
          const msg = started.error ?? "Could not start YouTube upload.";
          setProgress(saved.id, { id: saved.id, state: "error", sent: 0, total, percent: 0, error: msg });
          toast.error(msg);
          return null;
        }
        uploadUrl = started.uploadUrl;
        await updateSavedNote(saved.id, { uploadUrl });
      }

      // 3. Stream chunks straight to YouTube with retry & resume on network blips
      setProgress(saved.id, {
        id: saved.id,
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
            setProgress(saved.id, { id: saved.id, state: "done", sent: total, total, percent: 100, videoId });
            toast.success("Class recording uploaded to YouTube as Unlisted!", {
              description: `${fmtSize(total)} uploaded cleanly. Find the link on the Live class tab.`,
              duration: 12_000,
            });
            return videoId;
          }

          if (r.status === 308) {
            retries = 0;
            const confirmed = parseUploadedRange(r.headers.get("range"));
            offset = confirmed > offset ? confirmed : end;
            setProgress(saved.id, {
              id: saved.id,
              state: "uploading",
              sent: offset,
              total,
              percent: Math.min(99, Math.round((offset / total) * 100)),
            });
            continue;
          }

          if (r.status === 404 || r.status === 410) {
            // Session expired mid-upload; clear so user can restart cleanly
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
              state: "paused",
              sent: offset,
              total,
              percent: Math.min(99, Math.round((offset / total) * 100)),
            });
            return null;
          }
          const transient =
            err instanceof TypeError ||
            (err instanceof Error && err.message.startsWith("RETRY:"));
          if (transient && retries < MAX_RETRIES) {
            retries += 1;
            await sleep(1000 * 2 ** retries, ac.signal);
            // Re-probe exact offset before retrying so no bytes are lost or duplicated
            const probe = await probeOffset(uploadUrl, total, ac.signal).catch(() => null);
            if (probe?.videoId) {
              await updateSavedNote(saved.id, { videoId: probe.videoId, uploadUrl: undefined });
              setProgress(saved.id, { id: saved.id, state: "done", sent: total, total, percent: 100, videoId: probe.videoId });
              toast.success("Class recording uploaded to YouTube as Unlisted!");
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
        state: "error",
        sent: offset,
        total,
        percent: Math.min(99, Math.round((offset / total) * 100)),
        error: msg,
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
