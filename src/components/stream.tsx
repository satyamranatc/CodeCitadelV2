"use client";
import { Trash2 } from "./icons";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { fmtDateTime, plural } from "@/lib/format";
import { addName, callsAethria, namedIn, type Mention } from "@/lib/mentions";
import { addComment, deleteAnnouncement, deleteComment } from "@/server/actions/classes";
import { asked } from "./aethria-call";
import { ActionButton, useAction } from "./client";
import { RichInline } from "./community";
import { MentionBox } from "./mention-box";
import { AethriaBadge } from "./role-badge";
import { Avatar, Button } from "./ui";

export interface CommentView { id: string; author: string; photo?: string; /** Aethria wrote it. */ ai?: true; text: string; mentions?: Mention[]; at: string; canDelete: boolean }

export function Comments({ classId, parent, items, canComment, privateFor, label = "Add a class comment" }: { classId: string; parent: string; items: CommentView[]; canComment: boolean; privateFor?: string; label?: string }) {
  const { pending, run } = useAction(), router = useRouter(); const [text, setText] = useState(""), [all, setAll] = useState(false), names = useRef<Mention[]>([]);
  const send = () => run(() => addComment({ id: classId, parent, text, privateFor, mentions: namedIn(text, names.current) }), () => { setText(""); if (callsAethria(text)) void asked({ where: "class", id: classId, then: () => router.refresh() }); });
  const shown = all ? items : items.slice(-2);
  return (
    <div className="space-y-4">
      {items.length > shown.length && <button className="text-sm font-medium text-brand-strong underline underline-offset-4" onClick={() => setAll(true)}>Show all {plural(items.length, "comment")}</button>}
      {shown.map((c) => (
        <div key={c.id} className="group flex gap-3"><Avatar name={c.author} photo={c.photo} className="size-8 text-xs" /><div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-x-2 text-sm"><span className="font-medium">{c.author}</span>{c.ai && <AethriaBadge size="sm" />}<span className="text-muted">{fmtDateTime(c.at)}</span></p><p className="prose-text"><RichInline text={c.text} mentions={c.mentions} /></p></div>
          {c.canDelete && <button aria-label="Delete comment" disabled={pending} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-danger" onClick={() => run(() => deleteComment({ id: classId, commentId: c.id }))}><Trash2 className="size-4" /></button>}</div>
      ))}
      {canComment && <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}><MentionBox onName={(m) => { names.current = addName(names.current, m); }} inClass={classId} rows={1} className="field max-h-48 resize-none [field-sizing:content]" aria-label={label} placeholder={label} value={text} onText={setText} maxLength={2000} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !pending && text.trim() && matchMedia("(pointer: fine)").matches) { e.preventDefault(); send(); } }} /><Button type="submit" variant="secondary" disabled={pending || !text.trim()}>Send</Button></form>}
    </div>
  );
}
export const DeletePost = ({ classId, id }: { classId: string; id: string }) =>
  <ActionButton variant="quiet" size="sm" action={() => deleteAnnouncement({ id: classId, announcementId: id })} confirm={{ title: "Delete this announcement?", body: "Its comments are deleted too. This can't be undone.", cta: "Delete" }}><Trash2 /><span className="sr-only">Delete announcement</span></ActionButton>;
