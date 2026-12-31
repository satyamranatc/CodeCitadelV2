"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { NAME_MOST } from "@/lib/meeting";
import { joinMeeting, startMeeting } from "@/server/actions/meetings";
import { Buddy } from "./buddy";
import { CopyButton, useAction } from "./client";
import { Video } from "./icons";
import { ping } from "./ping";
import { Button, Field, LiveDot, Panel } from "./ui";

/** How often somebody who waits asks whether it has begun. */
const ASK_MS = 4000;
const look = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as { there: boolean; live: boolean }; };

/**
 * The door of a meeting. Whoever runs it starts it here or goes in. Everybody else says their name once and joins, or waits:
 * the meeting then opens by itself, also when this tab is behind others.
 */
export function MeetingDoor({ code, id, url, host, live: begun, runs, me, guest }: { code: string; id: string; url: string; host: string; live: boolean; runs: boolean; /** The name of somebody who is signed in. */ me: string; /** The name this browser came with last time. */ guest: string }) {
  const router = useRouter(), { pending, run } = useAction(), [name, setName] = useState(guest), [waiting, setWaiting] = useState(false), going = useRef(false);
  const { data } = useSWR(`/api/meet/${code}`, look, { refreshInterval: ASK_MS, refreshWhenHidden: true, fallbackData: { there: true, live: begun }, onErrorRetry: (_err, _key, _config, again, o) => void setTimeout(() => void again(o), ASK_MS) }), live = data.live;
  const enter = () => { going.current = true; router.push(`/live/${id}`); };
  const join = () => run(async () => { const r = await joinMeeting({ code, name }); if (!r.ok) setWaiting(false); return r; }, (d) => { if (d?.live) enter(); else setWaiting(true); });
  const came = useRef(join); useEffect(() => { came.current = join; });
  // It has begun. The name goes in now, and only then the page opens.
  useEffect(() => { if (!waiting || !live || going.current) return; ping(); came.current(); }, [waiting, live]);

  if (!data.there) return <p role="status" className="mt-8 rounded-2xl bg-warn-soft px-5 py-4 text-warn">This meeting was just taken away. Ask {host} for a new link.</p>;
  if (runs) return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-2"><Button disabled={pending} onClick={() => (live ? enter() : run(() => startMeeting({ id }), enter))}><Video aria-hidden />{pending ? "Starting" : live ? "Go in" : "Start the meeting"}</Button><CopyButton text={url} label="Copy link" className="min-h-11!" /></div>
      <p className="mt-4 text-sm text-muted">{live ? "It is live now." : "You run this meeting. Whoever has the link can wait here, and comes in when you start."}</p>
    </div>
  );
  if (waiting) return (
    <Panel className="mt-8 p-6 text-center" role="status">
      <Buddy mood="good" className="mx-auto size-20" />
      <h2 className="mt-3 text-xl">{live ? "It has started" : `You’re all set${name || me ? `, ${(name || me).split(" ")[0]}` : ""}`}</h2>
      <p className="mt-1 text-muted">{live ? "Taking you in." : `The meeting opens here by itself when ${host} starts it. Keep this page open.`}</p>
      {!live && !me && <Button variant="quiet" size="sm" className="mt-3" onClick={() => setWaiting(false)}>Change my name</Button>}
    </Panel>
  );
  return (
    <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); join(); }}>
      {live && <p className="inline-flex items-center gap-2 font-medium text-danger"><LiveDot />Live now</p>}
      {me ? <p>You join as <strong className="font-semibold">{me}</strong>.</p> : <Field label="Your name" hint="Everybody in the meeting sees it. You need no account."><input className="field" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={NAME_MOST} autoComplete="name" autoFocus placeholder="Neeta Sharma" /></Field>}
      <Button type="submit" disabled={pending}><Video aria-hidden />{pending ? "One moment" : live ? "Join now" : "Join"}</Button>
    </form>
  );
}
