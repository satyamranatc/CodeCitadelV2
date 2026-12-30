"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { fmtLength, fmtSize, youtubeTitle } from "@/lib/class-recording";
import { updateSavedNote } from "./class-recorder";
import { Modal } from "./client";
import { Upload } from "./icons";
import { Button, Field } from "./ui";
import { dismissUploadPrompt, type PendingPromptItem, sendWaiting, uploadRecording, useAutoDeleteAfterUpload, usePendingUploadPrompt, watchUploaded } from "./youtube-uploader";

function PromptForm({ item }: { item: PendingPromptItem }) {
  const [title, setTitle] = useState(() => youtubeTitle(item)), tidy = useAutoDeleteAfterUpload();
  const later = () => { dismissUploadPrompt(); toast("Kept on this computer", { description: "Upload it any time from the YouTube page.", duration: 8000 }); };
  const submit = async () => {
    const clean = title.trim().slice(0, 100) || youtubeTitle(item);
    dismissUploadPrompt(); await updateSavedNote(item.id, { title: clean }).catch(() => {});
    void uploadRecording({ ...item, title: clean });
  };
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <p className="num text-muted">{[item.className, fmtLength(item.seconds), item.size > 0 && fmtSize(item.size)].filter(Boolean).join(", ")}. It goes to YouTube as Unlisted and into this class’s Lectures.{tidy && " The file on this computer goes once the video plays."}</p>
      <Field label="Title" hint="Students see it in Lectures."><input className="field" autoFocus maxLength={100} placeholder="SQL joins" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={later}>Later</Button><Button type="submit"><Upload aria-hidden />Upload</Button></div>
    </form>
  );
}

/**
 * Asks for a title as soon as a recorded class is over, for The Architect only. "Later" leaves the recording on this computer. It is on
 * every page of the browser that records, so this is also where unfinished uploads go on after the browser was closed.
 */
export function RecordingTitlePrompt() {
  const item = usePendingUploadPrompt();
  useEffect(() => { const t = setTimeout(() => { void sendWaiting(); watchUploaded(); }, 5000); return () => clearTimeout(t); }, []);
  return <Modal open={Boolean(item)} onOpenChange={(open) => { if (!open) dismissUploadPrompt(); }} title="Your class is recorded">{item ? <PromptForm key={item.id} item={item} /> : null}</Modal>;
}
