"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { forgetCallNumber, saveCallNumber } from "@/server/actions/calls";
import { useAction } from "./client";
import { Button, buttonClass, Panel } from "./ui";

/** The switch for phone calls when a class is off. `number` is what we have, or nothing. `bot` opens the Telegram bot, which asks for the number there. Empty without a bot. */
export function CallNumber({ number, bot }: { number: string; bot: string }) {
  const { pending, run } = useAction(), router = useRouter(), [text, setText] = useState(""), [typing, setTyping] = useState(!bot), [went, setWent] = useState(false);
  // They shared it over there, so the card is read again when they come back.
  useEffect(() => { if (!went || number) return; const back = () => router.refresh(); addEventListener("focus", back); return () => removeEventListener("focus", back); }, [went, number, router]);
  return (
    <Panel id="calls" className="mt-5 flex scroll-mt-24 flex-wrap items-center justify-between gap-4 p-5 sm:p-7">
      <div className="max-w-[46ch]"><h2 className="text-lg!">Calls when class is off</h2><p className="mt-1 text-muted">{number ? `On for ${number.slice(0, 5)} ${number.slice(5)}. When your class is off for the day, a recorded call tells you.` : `Get a short recorded call when your class is off for the day, between 10 AM and 9 PM. ${bot ? "Press the button, then Start and Share my number in Telegram. " : ""}We use your number for nothing else. A number on the Do Not Disturb list can't be called.`}</p></div>
      {number ? <Button variant="secondary" disabled={pending} onClick={() => run(forgetCallNumber)}>Turn off</Button>
        : typing ? <form className="flex w-full gap-2 sm:w-auto" onSubmit={(e) => { e.preventDefault(); run(() => saveCallNumber({ number: text })); }}><input autoFocus={Boolean(bot)} className="field sm:w-48" type="tel" inputMode="tel" autoComplete="tel-national" aria-label="Your mobile number" placeholder="Mobile number" value={text} onChange={(e) => setText(e.target.value)} maxLength={20} required /><Button type="submit" disabled={pending || !text.trim()}>Turn on</Button></form>
        : <div className="flex flex-wrap items-center gap-2"><a href={bot} target="_blank" rel="noopener noreferrer" onClick={() => setWent(true)} className={buttonClass("primary")}>Use my Telegram number</a><Button variant="quiet" onClick={() => setTyping(true)}>Type it instead</Button></div>}
    </Panel>
  );
}
