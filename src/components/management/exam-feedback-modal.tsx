"use client";
import { useState } from "react";
import { Modal, useAction } from "@/components/client";
import { MessageCircle } from "@/components/icons";
import { Button, Check, cx, Field } from "@/components/ui";
import { plural } from "@/lib/format";
import { sendExamFeedback } from "@/server/actions/management-ops";

type Audience = "all" | "submitted" | "passed" | "failed" | "not_taken";
const READY: { name: string; audience: Audience; text: string }[] = [
  { name: "For everyone", audience: "all", text: "Thank you for taking this exam. Please look at your result, go through the questions you missed, and ask your teacher if a topic is still unclear." },
  { name: "Well done", audience: "passed", text: "Well done, you passed this exam! Keep practising a little every day, and aim even higher in the next one." },
  { name: "Let’s try again", audience: "failed", text: "This exam was not easy, so please don’t lose heart. Go through the topics you missed in your notes, practise a few similar questions, and talk to your teacher this week. We will help you do better next time." },
  { name: "You missed it", audience: "not_taken", text: "You missed this exam. Please tell your teacher or the management if something went wrong, and try to be there on time for the next one." },
];

/** A message from management to the students of one exam, each with their own marks if wanted. Opens once the exam is over. */
export function ExamFeedbackButton({ examId, examTitle, isClosed, counts }: { examId: string; examTitle: string; isClosed: boolean; counts: { all: number; submitted: number; passed: number; failed: number; notTaken: number } }) {
  const [open, setOpen] = useState(false), [audience, setAudience] = useState<Audience>("all"), [message, setMessage] = useState(""), [includeScore, setIncludeScore] = useState(true), [alsoEmail, setAlsoEmail] = useState(true), { pending, run } = useAction();
  const people = ([["all", "Everyone", counts.all], ["submitted", "Handed in", counts.submitted], ["passed", "Passed", counts.passed], ["failed", "Did not pass", counts.failed], ["not_taken", "Did not take it", counts.notTaken]] as const).filter(([id, , n]) => n > 0 || id === "all"), n = people.find(([id]) => id === audience)?.[2] ?? 0;
  if (!isClosed || counts.all === 0) return null;
  return (
    <Modal open={open} onOpenChange={setOpen} title="Message the students" trigger={<Button variant="secondary"><MessageCircle />Message students</Button>}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => sendExamFeedback({ examId, audience, message, includeScore, alsoEmail }), () => { setMessage(""); setOpen(false); }); }}>
        <p className="-mt-3 text-muted">About {examTitle}. Each student finds it on the exam’s page, where it stays, and in Messages for 6 hours.</p>
        <fieldset><legend className="mb-1.5 font-medium">Who gets it?</legend><div className="flex flex-wrap gap-2">{people.map(([id, name, count]) => <button key={id} type="button" aria-pressed={id === audience} onClick={() => setAudience(id)} className={cx("inline-flex min-h-11 items-center rounded-xl border px-3.5 font-medium transition-colors", id === audience ? "border-brand bg-brand-soft text-brand-strong" : "border-line-strong hover:bg-sunken")}>{name}<span className="num ml-1.5 text-sm">{count}</span></button>)}</div></fieldset>
        <div>
          <Field label="Message"><textarea rows={5} required minLength={5} maxLength={850} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="What went well, and what should they do next?" className="field" /></Field>
          <div className="mt-1 -ml-3 flex flex-wrap">{READY.filter((r) => people.some(([id]) => id === r.audience)).map((r) => <Button key={r.name} variant="quiet" onClick={() => { setAudience(r.audience); setMessage(r.text); }}>{r.name}</Button>)}</div>
        </div>
        <div className="space-y-3">
          <Check label="Add each student’s own marks" hint="Everyone sees only their own." checked={includeScore} onChange={(e) => setIncludeScore(e.target.checked)} />
          <Check label="Send it by email too" hint="For students who don’t have the app on their phone." checked={alsoEmail} onChange={(e) => setAlsoEmail(e.target.checked)} />
        </div>
        <div className="flex justify-end gap-2 max-sm:*:flex-1"><Button variant="secondary" disabled={pending} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={pending || n === 0 || message.trim().length < 5}>{pending ? "Sending" : `Send to ${plural(n, "student")}`}</Button></div>
      </form>
    </Modal>
  );
}
