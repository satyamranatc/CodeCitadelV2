"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { jokeFor, lockedName, NO_CLASS, offerAt, PAUSED, RULE, type Unlock } from "@/lib/unlock";
import { Modal } from "./client";
import Link from "./link";
import { buttonClass, cx } from "./ui";

export function UnlockCard({ unlock: u, tool, onGo }: { unlock: Unlock; tool: string; onGo?: () => void }) {
  const [face, title, text] = u.noClass ? NO_CLASS : jokeFor(u, tool), paused = !u.until;
  return (
    <div className="text-center">
      <p aria-hidden className="mx-auto mb-5 grid size-28 animate-[pop_300ms_ease-out] place-items-center rounded-full bg-brand-soft text-6xl">{face}</p>
      <h2 className="text-2xl!">{title.replace("{tool}", tool)}</h2>
      <p className="mx-auto mt-2 max-w-sm text-muted">{paused && !u.noClass ? PAUSED : text.replace("{tool}", tool)}</p>
      {u.noClass && <Link href="/classes" onClick={onGo} className={cx(buttonClass(), "mt-6 w-full sm:w-auto")}>Join a class</Link>}
      {!paused && <>
        <p className="mx-auto mt-6 max-w-sm rounded-2xl bg-brand-soft px-5 py-4 font-medium text-balance">{offerAt(u.at)}</p>
        <Link href="/community" onClick={onGo} className={cx(buttonClass(), "mt-6 w-full sm:w-auto")}>Post something</Link>
        <p className="mx-auto mt-6 max-w-md text-sm text-balance text-muted">{RULE}</p>
      </>}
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
  if (!u || !tool || u.open || now - u.at > 6 * 3_600_000) return null;
  return <Modal title="Locked for now" open onOpenChange={() => router.push("/dashboard")}><UnlockCard unlock={{ ...u, at: now }} tool={tool} /></Modal>;
}
export const forgetUnlock = () => { try { localStorage.removeItem(KEY); } catch { /* private window */ } };
/** Opens over whatever page the student is on, when they press something locked. */
export function UnlockPopup({ unlock, tool, close }: { unlock: Unlock; tool: string | null; close: () => void }) {
  return <Modal title="Locked for now" open={Boolean(tool)} onOpenChange={(o) => { if (!o) close(); }}>{tool && <UnlockCard unlock={unlock} tool={tool} onGo={close} />}</Modal>;
}
