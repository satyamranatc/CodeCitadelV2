"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { downloadName, fmtLength, fmtSize, type Saved } from "@/lib/class-recording";
import { fmtDateTime } from "@/lib/format";
import { deleteSaved, onSaved, openSaved, savedOf } from "./class-recorder";
import { CopyButton, Modal } from "./client";
import { ExternalLink, Film, Upload } from "./icons";
import Link from "./link";
import { Badge, Button, buttonClass, List, Meter, Row, Section } from "./ui";
import { pauseUpload, uploadRecording, useUploads } from "./youtube-uploader";

/** The recordings of one class that are on this computer, in this browser. Architect can upload each to YouTube as Unlisted directly from the browser. */
export function SavedRecordings({
  classId,
  className,
  youtubeConnected = false,
}: {
  classId: string;
  className?: string;
  youtubeConnected?: boolean;
}) {
  const { data = [], mutate } = useSWR(["recordings-here", classId], () => savedOf(classId).catch(() => []));
  const uploads = useUploads();
  const [busy, setBusy] = useState(false);

  useEffect(() => onSaved(() => void mutate()), [mutate]);
  if (!data.length) return null;

  const save = async (s: Saved & { part: number }) => {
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

  return (
    <Section title="Recordings on this computer" className={className}>
      <p className="-mt-1 mb-3 text-muted">
        Only you have these, in this browser.{" "}
        {youtubeConnected
          ? "Finished recordings upload directly to your YouTube channel as Unlisted — keep the tab open while an upload runs, or resume it here anytime."
          : <>Save a copy or <Link href="/admin/youtube" className="font-medium text-brand-strong underline underline-offset-4">connect YouTube</Link> to upload them as Unlisted.</>}
      </p>
      <List>
        {data.map((s) => {
          const up = uploads[s.id];
          const videoId = s.videoId ?? up?.videoId;
          const active = up?.state === "starting" || up?.state === "uploading";
          const resumable = !videoId && !active && Boolean(s.uploadUrl || up?.state === "paused" || up?.state === "error");
          const ytUrl = videoId ? `https://youtu.be/${videoId}` : "";

          return (
            <Row
              key={s.id}
              lead={
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">
                  <Film className="size-5" aria-hidden />
                </span>
              }
              title={
                <span className="flex flex-wrap items-center gap-2">
                  <span>{`${fmtDateTime(new Date(s.at))}${s.part > 1 ? `, part ${s.part}` : ""}`}</span>
                  {videoId && <Badge tone="brand">Unlisted on YouTube</Badge>}
                  {active && <Badge tone="warn">{up.state === "starting" ? "Starting upload..." : `Uploading ${up.percent}%`}</Badge>}
                  {!videoId && !active && up?.state === "error" && <Badge tone="danger">Upload paused</Badge>}
                </span>
              }
              sub={
                <span className="block space-y-1.5">
                  <span className="block">
                    {[
                      fmtLength(s.seconds),
                      fmtSize(s.size),
                      !s.done && "the page closed before the end",
                      active && up.total > 0 && `${fmtSize(up.sent)} of ${fmtSize(up.total)}`,
                      !videoId && !active && up?.error,
                    ].filter(Boolean).join(" · ")}
                  </span>
                  {active && <Meter value={up.percent} label={`Uploading ${up.percent}%`} />}
                </span>
              }
              end={
                <span className="flex flex-wrap items-center justify-end gap-1.5">
                  {videoId ? (
                    <>
                      <a href={ytUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                        <ExternalLink className="size-3.5" aria-hidden />
                        YouTube
                      </a>
                      <CopyButton text={ytUrl} label="Copy link" />
                    </>
                  ) : active ? (
                    <Button size="sm" variant="secondary" onClick={() => pauseUpload(s.id)}>Pause</Button>
                  ) : youtubeConnected ? (
                    <Button size="sm" onClick={() => void uploadRecording(s)}>
                      <Upload className="size-3.5" aria-hidden />
                      {resumable ? "Resume upload" : "Upload to YouTube"}
                    </Button>
                  ) : null}

                  <Button size="sm" variant="secondary" onClick={() => void save(s)}>Save a copy</Button>

                  <Modal
                    title="Delete this recording?"
                    trigger={<Button size="sm" variant="quiet">Delete</Button>}
                  >
                    {(close) => (
                      <>
                        <p className="text-muted">
                          It is deleted from this browser for good. {videoId ? "The Unlisted video on YouTube stays untouched." : "A copy you saved before stays where it is."}
                        </p>
                        <div className="mt-6 flex justify-end gap-2">
                          <Button variant="secondary" onClick={close}>Cancel</Button>
                          <Button variant="danger" disabled={busy} onClick={() => void drop(s, close)}>Delete recording</Button>
                        </div>
                      </>
                    )}
                  </Modal>
                </span>
              }
            />
          );
        })}
      </List>
    </Section>
  );
}
