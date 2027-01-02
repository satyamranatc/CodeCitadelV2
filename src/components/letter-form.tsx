"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ANSWER_TEXT, HELP, HELP_FROM, HELP_IDS, isOpen, LETTER_KIND_IDS, LETTER_KINDS, LETTER_TEXT, LETTER_TITLE, LETTER_TOPIC_IDS, LETTER_TOPICS, type Help, type LetterKind, type LetterState, type LetterTopic } from "@/lib/letters";
import { newKey } from "@/lib/new-key";
import { helpMeWrite, sawAnswer, sendLetter, takeBack, writeBack } from "@/server/actions/letters";
import { Chips } from "./chips";
import { ActionButton, failed, useAction } from "./client";
import { Lock, Sparkle } from "./icons";
import { LETTER_ICON } from "./letters";
import { Button, buttonClass, cx, Field, LinkButton, Panel } from "./ui";

interface Draft { title: string; text: string }
const ASKS: Record<LetterKind, { title: string; text: string }> = {
  complaint: { title: "The fan in Lab 2 does not work", text: "What happened, where and since when? What would make it right?" },
  suggestion: { title: "Open the lab on Sunday mornings", text: "What is your idea, and who would it help?" },
  feedback: { title: "The Python classes are very clear", text: "What do you like, or what could be better?" },
};

/** Writes to The Architect and management. The AI only changes the words in front of the student, and only when they press a button. */
export function LetterForm({ kind: start, ai }: { kind: LetterKind; ai: boolean }) {
  const { pending, run } = useAction(), router = useRouter(), [kind, setKind] = useState<LetterKind>(start), [topic, setTopic] = useState<LetterTopic | "">(""), [title, setTitle] = useState(""), [text, setText] = useState("");
  const [busy, setBusy] = useState<Help | null>(null), [mine, setMine] = useState<Draft | null>(null), [say, setSay] = useState<{ text: string; bad?: boolean } | null>(null), key = useRef("");
  /** What the AI answered on this page. Asking the same thing twice costs nothing the second time. */
  const known = useRef(new Map<string, Draft>()), enough = text.trim().length >= HELP_FROM, hints = ASKS[kind];
  const idOf = (help: Help, d: Draft) => JSON.stringify([help, d.title.trim(), d.text.trim()]);

  async function ask(help: Help) {
    const now: Draft = { title, text }, id = idOf(help, now), had = known.current.get(id);
    const show = (d: Draft) => {
      const next = { title: d.title || title, text: d.text };
      if (next.title === title.trim() && next.text === text.trim()) return setSay({ text: help === "short" ? "It is short and clear already." : "Nothing to change. It reads well." });
      setMine((m) => m ?? now); setTitle(next.title); setText(next.text); setSay({ text: "Here it is, written better. Read it before you send it." });
      // Its own answer needs no second look by the same button.
      known.current.set(idOf(help, next), next);
    };
    if (had) return show(had);
    setBusy(help); setSay({ text: "Reading your words" });
    const r = await helpMeWrite({ help, kind, topic, title, text }).catch(failed);
    setBusy(null);
    if (!r.ok || !("data" in r) || !r.data) return setSay({ text: r.message ?? "That didn’t work. Your own words are still here.", bad: true });
    known.current.set(id, r.data); show(r.data);
  }
  const touch = () => { if (say) setSay(null); };
  function submit() {
    key.current ||= newKey();
    run(() => sendLetter({ id: key.current, kind, topic, title, text }), (d) => router.push(`/suggestions/${d!.id}`));
  }
  const missing = !topic ? "Choose what it is about." : !title.trim() ? "Give it a title." : !text.trim() ? "Write what happened." : "";
  return (
    <form className="max-w-2xl space-y-7" onSubmit={(e) => { e.preventDefault(); if (missing) setSay({ text: missing, bad: true }); else submit(); }}>
      <Chips label="What is it?" value={kind} onChange={setKind} items={LETTER_KIND_IDS.map((k) => { const Icon = LETTER_ICON[k]; return [k, <><Icon aria-hidden />{LETTER_KINDS[k]}</>] as const; })} />
      <Chips label="What is it about?" value={topic} onChange={(t) => { setTopic(t); touch(); }} items={LETTER_TOPIC_IDS.map((t) => [t, LETTER_TOPICS[t]] as const)} hint={topic === "safety" ? "The office is told at once. If somebody is in danger now, call the office or 112 first." : undefined} />
      <Field label="Title"><input className="field" value={title} maxLength={LETTER_TITLE} readOnly={busy !== null} placeholder={hints.title} onChange={(e) => { setTitle(e.target.value); touch(); }} /></Field>
      <div>
        <Field label="Tell us more"><textarea className={cx("field min-h-44 transition-opacity", busy && "opacity-60")} rows={7} value={text} maxLength={LETTER_TEXT} readOnly={busy !== null} placeholder={hints.text} onChange={(e) => { setText(e.target.value); touch(); }} /></Field>
        {ai && <div className="mt-3 rounded-2xl bg-sunken p-3 sm:p-4">
          <p className="mb-2.5 flex items-start gap-2 text-sm text-muted"><Sparkle aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />Rough words are fine, in English, Hindi or Hinglish. The AI can help you write them better.</p>
          <div className="flex flex-wrap gap-2">{HELP_IDS.map((h) => <button key={h} type="button" disabled={!enough || busy !== null || pending} onClick={() => void ask(h)} className={buttonClass("secondary", "sm", "pointer-coarse:min-h-11")}>{busy === h ? "Writing" : HELP[h]}</button>)}</div>
        </div>}
        <div aria-live="polite" className="mt-2.5 flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1">{say && <p className={cx(say.bad ? "text-danger" : "text-muted")}>{say.text}</p>}{mine && !busy && <button type="button" onClick={() => { setTitle(mine.title); setText(mine.text); setMine(null); setSay({ text: "Your own words are back." }); }} className="tap font-medium text-brand-strong hover:underline">Use my words again</button>}</div>
      </div>
      <p className="flex items-start gap-3 border-t border-line pt-5 text-muted"><Lock aria-hidden className="mt-0.5 size-5 shrink-0" /><span>Only The Architect and management can read this, with your name on it. Your teachers and classmates can’t.</span></p>
      <div className="flex flex-wrap justify-end gap-2"><LinkButton variant="quiet" href="/suggestions">Cancel</LinkButton><Button type="submit" disabled={pending || busy !== null}>{pending ? "Sending" : "Send to the office"}</Button></div>
    </form>
  );
}

/** Below an open letter: the student can say more, and take it back while nobody has read it. */
export function LetterReply({ id, state }: { id: string; state: LetterState }) {
  const { pending, run } = useAction(), [text, setText] = useState(""), done = !isOpen(state);
  return (
    <Panel className="p-5 sm:p-7">
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) run(() => writeBack({ id, text }), () => setText("")); }}>
        <Field label={done ? "Is it not solved after all?" : "Add something"} hint={done ? "Write to us and it opens again." : undefined}><textarea className="field" rows={3} value={text} maxLength={ANSWER_TEXT} onChange={(e) => setText(e.target.value)} /></Field>
        <div className="mt-3 flex flex-wrap justify-end gap-2">{state === "sent" && <ActionButton variant="quiet" action={() => takeBack({ id })} goTo="/suggestions" confirm={{ title: "Take it back?", body: "Nobody has read it yet. It is deleted, and you can write a new one any time.", cta: "Take it back" }}>Take it back</ActionButton>}<Button type="submit" variant="secondary" disabled={pending || !text.trim()}>{done ? "Open it again" : "Send"}</Button></div>
      </form>
    </Panel>
  );
}
/** The student is reading the answer now, so the number in the menu goes. */
export function SawAnswer({ id }: { id: string }) { useEffect(() => { void sawAnswer({ id }).catch(() => {}); }, [id]); return null; }
