"use client";
import { useState } from "react";
import { forgetCallNumber, saveCallNumber } from "@/server/actions/calls";
import { useAction } from "./client";
import { Button, Panel } from "./ui";

/** The switch for phone calls about class timings. `number` is what they saved, or nothing. */
export function CallNumber({ number }: { number: string }) {
  const { pending, run } = useAction(), [text, setText] = useState("");
  return (
    <Panel id="calls" className="mt-5 flex scroll-mt-24 flex-wrap items-center justify-between gap-4 p-5 sm:p-7">
      <div className="max-w-[46ch]"><h2 className="text-lg!">Calls about class timings</h2><p className="mt-1 text-muted">{number ? `On for ${number.slice(0, 5)} ${number.slice(5)}. When your class timing changes, a recorded call tells you to check CodeCitadel.` : "Get a short recorded call when your class timing changes, between 10 AM and 9 PM. We use your number for nothing else."}</p></div>
      {number ? <Button variant="secondary" disabled={pending} onClick={() => run(forgetCallNumber)}>Turn off</Button>
        : <form className="flex w-full gap-2 sm:w-auto" onSubmit={(e) => { e.preventDefault(); run(() => saveCallNumber({ number: text })); }}><input className="field sm:w-48" type="tel" inputMode="tel" autoComplete="tel-national" aria-label="Your mobile number" placeholder="Mobile number" value={text} onChange={(e) => setText(e.target.value)} maxLength={20} required /><Button type="submit" disabled={pending || !text.trim()}>Turn on</Button></form>}
    </Panel>
  );
}
