"use client";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { askLater, mayAsk, newsState, stillHere, turnOff, turnOn, watchNews, type NewsState } from "@/lib/browser-push";
import { useAction } from "./client";
import { Bell } from "./icons";
import { Button, Panel } from "./ui";

const WHAT = "class news, homework, exams, results, messages and Community";
const WORDS: Record<Exclude<NewsState, "no">, string> = {
  wait: `Hear about ${WHAT} in this browser, even when CodeCitadel is closed.`,
  off: `Hear about ${WHAT} in this browser, even when CodeCitadel is closed. At a shared computer they stop when you sign out.`,
  on: `On in this browser. You hear about ${WHAT}, even when CodeCitadel is closed.`,
  blocked: "This browser is set to block them. Press the icon beside the address at the top, allow notifications, then come back to this page.",
  home: "On an iPhone or iPad, first put CodeCitadel on your Home Screen: press Share, then Add to Home Screen. Open it from there and come back to Settings.",
};
/** The switch in Settings. It belongs to this browser, not to the account. */
export function BrowserNews({ user, pushKey }: { user: string; pushKey: string }) {
  const state = useSyncExternalStore(watchNews, () => newsState(user), () => "wait" as const), { pending, run } = useAction();
  if (state === "no") return null;
  return (
    <Panel id="notifications" className="mt-5 flex scroll-mt-24 flex-wrap items-center justify-between gap-4 p-5 sm:p-7">
      <div className="max-w-[46ch]"><h2 className="text-lg!">Browser notifications</h2><p className="mt-1 text-muted">{WORDS[state]}</p></div>
      {state === "on" ? <Button variant="secondary" disabled={pending} onClick={() => run(turnOff)}>Turn off</Button> : (state === "off" || state === "wait") && <Button disabled={pending || state === "wait"} onClick={() => run(() => turnOn(user, pushKey))}>{pending ? "Turning on" : "Turn on"}</Button>}
    </Panel>
  );
}

function Ask({ user, pushKey, close }: { user: string; pushKey: string; close: () => void }) {
  const { pending, run } = useAction();
  return (
    <div className="flex w-full gap-3.5 rounded-2xl border border-line bg-surface p-4 text-ink shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)] sm:w-92">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-strong"><Bell filled className="size-5.5" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Get news in this browser</p>
        <p className="mt-0.5 text-[0.9375rem] leading-snug text-muted">Class news, results and messages can reach you even when CodeCitadel is closed.</p>
        <div className="mt-3 flex gap-2"><Button disabled={pending} onClick={() => run(async () => { const r = await turnOn(user, pushKey); close(); return r; })}>{pending ? "Turning on" : "Turn on"}</Button><Button variant="quiet" onClick={close}>Not now</Button></div>
      </div>
    </div>
  );
}
/** Where a question may slide in: the pages people arrive at, never one they are working in. */
const ARRIVE = new Set(["/dashboard", "/community", "/classes"]);
/** Keeps this browser's notifications alive, and offers them once to someone who hasn't answered yet. */
export function BrowserNewsAsk({ user, pushKey }: { user: string; pushKey: string }) {
  const may = ARRIVE.has(usePathname());
  useEffect(() => { void stillHere(user, pushKey); }, [user, pushKey]);
  useEffect(() => {
    if (!may) return;
    const t = setTimeout(async () => {
      // It waits its turn: news that has just slid in comes first, and the next page asks again.
      if (!mayAsk(user) || document.querySelector(".news-card")) return;
      const { toast } = await import("sonner"), id = "browser-news";
      toast.custom(() => <Ask user={user} pushKey={pushKey} close={() => toast.dismiss(id)} />, { id, duration: Infinity, position: "top-right", unstyled: true, className: "news-card", style: { background: "none", border: 0 }, onDismiss: askLater });
    }, 6000);
    return () => clearTimeout(t);
  }, [may, user, pushKey]);
  return null;
}
