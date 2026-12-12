"use client";
import { useActionState } from "react";
import { Button, Field, Panel } from "@/components/ui";
import { requestCallback } from "@/server/actions/office";

export function CallbackForm() {
  const [state, action, pending] = useActionState(requestCallback, null);
  if (state?.ok) return <Panel className="p-6" role="status"><h2>We have your number</h2><p className="mt-1 text-muted">Someone from The Prime Step will call you. You can close this page.</p></Panel>;
  return (
    <form action={action} className="space-y-5">
      <Field label="Your name"><input className="field" name="name" autoComplete="name" required maxLength={100} /></Field>
      <Field label="Phone number"><input className="field" name="contactNumber" type="tel" autoComplete="tel" required /></Field>
      <Field label="Class or college"><input className="field" name="classOrSchool" required maxLength={150} /></Field>
      <Field label="What would you like to learn? (optional)"><textarea className="field" name="message" rows={3} maxLength={500} /></Field>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {state && !state.ok && <p role="alert" className="text-danger">{state.message}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Sending" : "Ask for a call"}</Button>
    </form>
  );
}
