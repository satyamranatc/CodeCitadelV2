"use client";
import { Trash2 } from "./icons";
import { useState } from "react";
import { fmtDateTime, plural } from "@/lib/format";
import { addComment, deleteAnnouncement, deleteComment, postAnnouncement } from "@/server/actions/classes";
import { ActionButton, useAction } from "./client";
import { Avatar, Button, Panel } from "./ui";

export interface CommentView { id: string; author: string; photo?: string; text: string; at: string; canDelete: boolean }

export function Composer({ classId, name, photo }: { classId: string; name: string; photo?: string }) {
  const { pending, run } = useAction(); const [text, setText] = useState(""), [open, setOpen] = useState(false);
  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex gap-3"><Avatar name={name} photo={photo} className="mt-0.5 size-10 text-sm max-sm:hidden" /><textarea aria-label="Announcement" className="field" rows={open ? 4 : 1} placeholder="Announce something to the class" value={text} onFocus={() => setOpen(true)} onChange={(e) => setText(e.target.value)} maxLength={4000} /></div>
      {open && <div className="mt-3 flex justify-end gap-2"><Button variant="secondary" onClick={() => { setOpen(false); setText(""); }}>Cancel</Button><Button disabled={pending || !text.trim()} onClick={() => run(() => postAnnouncement({ id: classId, message: text }), () => { setText(""); setOpen(false); })}>Post</Button></div>}
    </Panel>
  );
}
export function Comments({ classId, parent, items, canComment, privateFor, label = "Add a class comment" }: { classId: string; parent: string; items: CommentView[]; canComment: boolean; privateFor?: string; label?: string }) {
  const { pending, run } = useAction(); const [text, setText] = useState(""), [all, setAll] = useState(false);
  const shown = all ? items : items.slice(-2);
  return (
    <div className="space-y-4">
      {items.length > shown.length && <button className="text-sm font-medium text-brand-strong underline underline-offset-4" onClick={() => setAll(true)}>Show all {plural(items.length, "comment")}</button>}
      {shown.map((c) => (
        <div key={c.id} className="group flex gap-3"><Avatar name={c.author} photo={c.photo} className="size-8 text-xs" /><div className="min-w-0 flex-1"><p className="text-sm"><span className="font-medium">{c.author}</span> <span className="text-muted">{fmtDateTime(c.at)}</span></p><p className="prose-text">{c.text}</p></div>
          {c.canDelete && <button aria-label="Delete comment" disabled={pending} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-danger" onClick={() => run(() => deleteComment({ id: classId, commentId: c.id }))}><Trash2 className="size-4" /></button>}</div>
      ))}
      {canComment && <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(() => addComment({ id: classId, parent, text, privateFor }), () => setText("")); }}><input className="field" aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} /><Button type="submit" variant="secondary" disabled={pending || !text.trim()}>Send</Button></form>}
    </div>
  );
}
export const DeletePost = ({ classId, id }: { classId: string; id: string }) =>
  <ActionButton variant="quiet" size="sm" action={() => deleteAnnouncement({ id: classId, announcementId: id })} confirm={{ title: "Delete this announcement?", body: "Its comments are deleted too. This can't be undone.", cta: "Delete" }}><Trash2 /><span className="sr-only">Delete announcement</span></ActionButton>;
