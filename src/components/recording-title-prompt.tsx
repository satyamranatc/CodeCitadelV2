"use client";
import { useState } from "react";
import { toast } from "sonner";
import { fmtLength, fmtSize, youtubeTitle } from "@/lib/class-recording";
import { updateSavedNote } from "./class-recorder";
import { Modal } from "./client";
import { Film, Upload } from "./icons";
import { Badge, Button, Field } from "./ui";
import {
  dismissUploadPrompt,
  uploadRecording,
  useAutoDeleteAfterUpload,
  usePendingUploadPrompt,
  type PendingPromptItem,
} from "./youtube-uploader";

function PromptForm({ item }: { item: PendingPromptItem }) {
  const [title, setTitle] = useState(() => youtubeTitle(item));
  const autoDelete = useAutoDeleteAfterUpload();

  const cancel = () => {
    dismissUploadPrompt();
    toast.info("Recording kept locally on this computer", {
      description: "You can upload or delete it anytime from the Live class tab or YouTube page.",
      duration: 8000,
    });
  };

  const submit = async () => {
    const clean = title.trim().slice(0, 100) || youtubeTitle(item);
    dismissUploadPrompt();
    await updateSavedNote(item.id, { title: clean }).catch(() => {});
    void uploadRecording({ ...item, title: clean });
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-sunken/60 p-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">
          <Film className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-ink">{item.className}</p>
            <Badge tone="brand">Unlisted</Badge>
          </div>
          <p className="num text-xs text-muted">
            {fmtLength(item.seconds)}
            {item.size > 0 ? ` · ${fmtSize(item.size)}` : ""}
            {" · Auto-adds to class Lectures"}
            {autoDelete ? " · Auto-deletes local file" : ""}
          </p>
        </div>
      </div>

      <Field
        label="YouTube & Lecture title"
        hint="Used for both the Unlisted YouTube video and the lecture entry in this class."
      >
        <input
          className="field"
          autoFocus
          required
          maxLength={100}
          placeholder="e.g. SQL Joins & Window Functions"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={cancel}>
          Cancel (keep locally)
        </Button>
        <Button type="submit">
          <Upload className="size-4" aria-hidden />
          Upload &amp; add to Lectures
        </Button>
      </div>
    </form>
  );
}

/**
 * Pops up automatically whenever a live class recording finishes (Architect only),
 * asking for the YouTube video title. Pressing Cancel leaves the recording saved locally;
 * confirming uploads it as Unlisted and publishes it into that class's Lectures tab automatically.
 */
export function RecordingTitlePrompt() {
  const item = usePendingUploadPrompt();
  return (
    <Modal
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) dismissUploadPrompt();
      }}
      title="Upload recording to YouTube?"
    >
      {item ? <PromptForm key={item.id} item={item} /> : null}
    </Modal>
  );
}
