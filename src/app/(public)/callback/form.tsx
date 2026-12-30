"use client";
import { useActionState } from "react";
import { Button, Field, Panel } from "@/components/ui";
import { requestCallback } from "@/server/actions/office";

/** Asks for a call. `hiring` is the same form for a company that is looking for people. */
export function CallbackForm({ hiring = false }: { hiring?: boolean }) {
  const [state, action, pending] = useActionState(requestCallback, null);
  if (state?.ok) return <Panel className="p-6" role="status"><h2>We have your number</h2><p className="mt-1 text-muted">Someone from The Prime Step will call you. You can close this page.</p></Panel>;
  return (
    <form action={action} className={hiring ? "space-y-5 rounded-3xl border border-line bg-surface p-5 sm:p-7" : "space-y-5"}>
      {hiring && <input type="hidden" name="kind" value="company" />}
      {hiring && <Field label="Company"><input className="field" name="classOrSchool" autoComplete="organization" required maxLength={150} /></Field>}
      <Field label="Your name"><input className="field" name="name" autoComplete="name" required maxLength={100} /></Field>
      <Field label="Phone number"><input className="field" name="contactNumber" type="tel" autoComplete="tel" required /></Field>
      {hiring ? <><Field label="Email (optional)"><input className="field" name="email" type="email" autoComplete="email" maxLength={200} /></Field><div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_7rem]"><Field label="Who are you looking for?"><input className="field" name="roles" required maxLength={200} placeholder="Python developer" /></Field><Field label="How many?"><input className="field" name="openings" type="number" min={1} max={5000} /></Field></div></> : <Field label="Class or college"><input className="field" name="classOrSchool" required maxLength={150} /></Field>}
      <Field label={hiring ? "Anything else we should know? (optional)" : "What would you like to learn? (optional)"}><textarea className="field" name="message" rows={3} maxLength={500} /></Field>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {state && !state.ok && <p role="alert" className="text-danger">{state.message}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Sending" : "Ask for a call"}</Button>
    </form>
  );
}
