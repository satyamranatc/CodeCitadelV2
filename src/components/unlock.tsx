"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { GOAL, JOKES, lockedName, type Unlock } from "@/lib/unlock";
import { Modal } from "./client";
import { Check } from "./icons";
import Link from "./link";
import { buttonClass, cx } from "./ui";

/** The message changes through the week, and stays the same on one screen. */
const jokeFor = (u: Unlock, tool: string) => JOKES[(Math.floor(u.next / 86_400_000) + tool.length + u.done) % JOKES.length]!;
export function UnlockCard({ unlock: u, tool, onGo }: { unlock: Unlock; tool: string; onGo?: () => void }) {
  const [face, title, text] = jokeFor(u, tool);
  return (
    <div className="text-center">
      <p aria-hidden className="mx-auto mb-5 grid size-28 animate-[pop_300ms_ease-out] place-items-center rounded-full bg-brand-soft text-6xl">{face}</p>
      <h2 className="text-2xl!">{title.replace("{tool}", tool)}</h2>
      <p className="mx-auto mt-2 max-w-sm text-muted">{u.paused ? "A teacher has paused your posting. Talk to them, and once you can post again this opens too." : text.replace("{tool}", tool)}</p>
      <ol aria-label={`${u.done} of ${GOAL} posts this week`} className="mx-auto mt-6 flex max-w-xs justify-center gap-3">{Array.from({ length: GOAL }, (_, i) => <li key={i} aria-hidden className={cx("num grid size-10 place-items-center rounded-full border-2 font-semibold", i < u.done ? "border-brand bg-brand text-on-brand" : "border-line text-muted")}>{i < u.done ? <Check className="size-5" /> : i + 1}</li>)}</ol>
      <p className="mt-3 text-sm text-muted">Three posts a week keep it all open: by Tuesday, by Thursday and by Sunday. Posting ahead counts.</p>
      {!u.paused && <Link href="/community" onClick={onGo} className={cx(buttonClass(), "mt-6 w-full sm:w-auto")}>Post something</Link>}
      <p className="mt-4 text-sm text-muted">Your classes, live class and exams are always open.</p>
    </div>
  );
}

const KEY = "cc-unlock";
/** Notes and practice pages are public and built ahead of time, so this browser remembers for them. */
export function RememberUnlock({ unlock }: { unlock: Unlock | null }) {
  useEffect(() => { try { if (unlock && !unlock.open) localStorage.setItem(KEY, JSON.stringify(unlock)); else localStorage.removeItem(KEY); } catch { /* private window */ } }, [unlock]);
  return null;
}
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const listen = (f: () => void) => { window.addEventListener("storage", f); return () => window.removeEventListener("storage", f); };
export function PublicLock({ path }: { path: string }) {
  const router = useRouter(), raw = useSyncExternalStore(listen, read, () => null), [now] = useState(() => Date.now()), tool = lockedName(path);
  const u = raw ? (JSON.parse(raw) as Unlock) : null;
  if (!u || !tool || u.next < now) return null;
  return <Modal title="Locked for now" open onOpenChange={() => router.push("/dashboard")}><UnlockCard unlock={u} tool={tool} /></Modal>;
}
export const forgetUnlock = () => { try { localStorage.removeItem(KEY); } catch { /* private window */ } };
/** Opens over whatever page the student is on, when they press something locked. */
export function UnlockPopup({ unlock, tool, close }: { unlock: Unlock; tool: string | null; close: () => void }) {
  return <Modal title="Locked for now" open={Boolean(tool)} onOpenChange={(o) => { if (!o) close(); }}>{tool && <UnlockCard unlock={unlock} tool={tool} onGo={close} />}</Modal>;
}
