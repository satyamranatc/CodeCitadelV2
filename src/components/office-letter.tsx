"use client";
import { useEffect, useState } from "react";
import { ANSWER_TEXT, isOpen, NOTE_TEXT, type LetterState } from "@/lib/letters";
import { answerLetter, deleteLetter, openLetter, saveNote } from "@/server/actions/letters";
import { ActionButton, Modal, useAction } from "./client";
import { Check, Trash2 } from "./icons";
import { Button, Field, Panel } from "./ui";

/** Opening it tells the student that somebody has read it. */
export function OpenedLetter({ id }: { id: string }) { useEffect(() => { void openLetter({ id }).catch(() => {}); }, [id]); return null; }

export function OfficeAnswer({ id, name }: { id: string; name: string }) {
  const { pending, run } = useAction(), [text, setText] = useState("");
  return (
    <Panel className="p-5 sm:p-7">
      <form onSubmit={(e) => { e.preventDefault(); run(() => answerLetter({ id, text, to: "" }), () => setText("")); }}>
        <Field label={`Answer ${name}`}><textarea className="field" rows={4} value={text} maxLength={ANSWER_TEXT} placeholder="What you found out, or what happens next" onChange={(e) => setText(e.target.value)} /></Field>
        <div className="mt-3 flex justify-end"><Button type="submit" disabled={pending || !text.trim()}>{pending ? "Sending" : "Send answer"}</Button></div>
      </form>
    </Panel>
  );
}

/** Done means telling the student how it ended. For solved the words are optional, for closed they are not. */
function Finish({ id, to, label, title, about, cta, needed }: { id: string; to: "solved" | "closed"; label: string; title: string; about: string; cta: string; needed?: boolean }) {
  const { pending, run } = useAction(), [text, setText] = useState("");
  return (
    <Modal title={title} trigger={<Button variant={to === "solved" ? "secondary" : "quiet"} className="w-full">{to === "solved" && <Check aria-hidden />}{label}</Button>}>{(close) => (
      <form onSubmit={(e) => { e.preventDefault(); run(() => answerLetter({ id, text, to }), () => { setText(""); close(); }); }}>
        <Field label={about}><textarea className="field" rows={4} value={text} maxLength={ANSWER_TEXT} required={needed} onChange={(e) => setText(e.target.value)} /></Field>
        <div className="mt-5 flex justify-end gap-2"><Button variant="quiet" onClick={close}>Cancel</Button><Button type="submit" disabled={pending || (needed && !text.trim())}>{cta}</Button></div>
      </form>
    )}</Modal>
  );
}
export function OfficeSteps({ id, state, architect }: { id: string; state: LetterState; architect: boolean }) {
  return (
    <div className="space-y-2">
      {isOpen(state) ? <>
        <Finish id={id} to="solved" label="Mark as solved" title="Mark it as solved" about="What was done? (optional)" cta="Mark as solved" />
        {state !== "working" && <ActionButton variant="secondary" className="w-full" action={() => answerLetter({ id, text: "", to: "working" })}>We are working on it</ActionButton>}
        <Finish id={id} to="closed" label="Close without solving" title="Close it without solving" about="Tell the student why" cta="Close it" needed />
      </> : <ActionButton variant="secondary" className="w-full" action={() => answerLetter({ id, text: "", to: "working" })}>Open it again</ActionButton>}
      {architect && <ActionButton variant="quiet" className="w-full" goTo="/desk/inbox" action={() => deleteLetter({ id })} confirm={{ title: "Delete it for good?", body: "The student can’t see it any more either, and it leaves the numbers on the overview. This can’t be undone. Closing it keeps it.", cta: "Delete" }}><Trash2 aria-hidden />Delete</ActionButton>}
    </div>
  );
}
export function OfficeNote({ id, note }: { id: string; note: string }) {
  const { pending, run } = useAction(), [text, setText] = useState(note);
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => saveNote({ id, note: text })); }}>
      <Field label="Office note" hint="Only the office reads this."><textarea className="field" rows={3} value={text} maxLength={NOTE_TEXT} placeholder="Called the electrician on Monday" onChange={(e) => setText(e.target.value)} /></Field>
      {text.trim() !== note && <div className="mt-2 flex justify-end"><Button type="submit" size="sm" variant="secondary" disabled={pending}>Save note</Button></div>}
    </form>
  );
}
