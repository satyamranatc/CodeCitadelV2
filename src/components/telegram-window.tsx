"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { AethriaMascot } from "./aethria-mascot";
import { Modal } from "./client";
import { askServer } from "./telegram-ask";
import { Button, buttonClass } from "./ui";

/** How often it asks whether Start was pressed, and for how long at a stretch. Coming back to the page starts it again. */
const EVERY_MS = 4000, FOR_MS = 5 * 60_000;
const STEPS = ["Press Connect Telegram.", "In the chat that opens, press Start.", "Come back here. This closes for good once you’re connected."];

export default function TelegramWindow({ url, qr, onClose }: { url: string; qr: string; onClose: (connected: boolean) => void }) {
  const [connected, setConnected] = useState(false), [share, setShare] = useState(false), [went, setWent] = useState(false), path = usePathname(), router = useRouter();
  const cue = useMemo(() => ({ n: Number(connected), mood: connected ? "hop" as const : "talk" as const, ms: 2400, line: "" }), [connected]);
  const check = useEffectEvent(async () => { if (document.hidden) return; const now = await askServer(); if (now?.connected) { setShare(Boolean(now.share)); setConnected(true); } });
  useEffect(() => {
    if (connected) return;
    let until = Date.now() + FOR_MS;
    const back = () => { until = Date.now() + FOR_MS; void check(); }, t = setInterval(() => { if (Date.now() < until) void check(); }, EVERY_MS);
    addEventListener("focus", back); document.addEventListener("visibilitychange", back);
    return () => { clearInterval(t); removeEventListener("focus", back); document.removeEventListener("visibilitychange", back); };
  }, [connected]);
  // The card in Settings still says "Connect" until the page is read again.
  const close = () => { onClose(connected); if (connected && path === "/settings") router.refresh(); };
  return (
    <Modal title={connected ? "Telegram is connected" : "Urgent: connect your Telegram"} open onOpenChange={(o) => { if (!o) close(); }}>
      <div className="flex items-start gap-4">
        <div aria-hidden inert className="-mt-1 shrink-0"><AethriaMascot quiet gentle cue={cue} className="size-20" /></div>
        <p role="status" className="min-w-0 flex-1 text-pretty text-muted">{connected ? "Thank you! When a class moves or is cancelled, you’ll hear about it on Telegram." + (share ? " One more step: tap Share my number there, and we also ring you when your class is off for the day." : "") : "When a class moves or is cancelled, we tell you on Telegram. You haven’t connected it yet, so you can miss that message."}</p>
      </div>
      {connected ? <Button className="mt-6 w-full sm:w-auto" onClick={close}>Done</Button> : <>
        <div className="mt-6 flex items-center gap-6">
          <ol className="min-w-0 flex-1 space-y-3">{STEPS.map((s, i) => <li key={s} className="flex items-start gap-3"><span aria-hidden className="num grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong">{i + 1}</span><span className="pt-0.5 leading-snug">{s}</span></li>)}</ol>
          {qr && <figure className="w-36 shrink-0 max-sm:hidden"><div role="img" aria-label="QR code to connect Telegram with your phone" className="aspect-square overflow-hidden rounded-xl border border-line bg-white p-1.5 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} /><figcaption className="mt-2 text-center text-sm text-muted">Or scan it with your phone</figcaption></figure>}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a href={url} target="_blank" rel="noopener noreferrer" onClick={() => setWent(true)} className={buttonClass("primary")}>{went ? "Open Telegram again" : "Connect Telegram"}</a>
          <Button variant="quiet" onClick={close}>Remind me soon</Button>
        </div>
        <p className="mt-4 text-sm text-muted">{went ? "Waiting for you to press Start in Telegram." : "It’s free. No Telegram yet? Install it first."}</p>
      </>}
    </Modal>
  );
}
