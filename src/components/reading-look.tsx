"use client";
import { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { FONTS, GAPS, LOOK_KEY, lookFrom, nextSize, NORMAL, PARTS, SIZES, type Look } from "@/lib/reading-look";
import { useFocus } from "./focus";
import { Maximize, X } from "./icons";
import { cx } from "./ui";
import { setDark, useDark } from "./use-dark";

const EVENT = "reading-look", root = () => document.documentElement;
const watch = (f: () => void) => { window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); };
/** Read from the page itself, so it also works in a private window that stores nothing. */
const now = () => JSON.stringify(Object.fromEntries(PARTS.map((p) => [p, root().getAttribute(`data-look-${p}`) ?? ""]))), plain = JSON.stringify(NORMAL);
function wear(next: Partial<Look>) {
  const all = { ...lookFrom(now()), ...next };
  for (const p of PARTS) if (all[p]) root().setAttribute(`data-look-${p}`, all[p]); else root().removeAttribute(`data-look-${p}`);
  try { if (JSON.stringify(all) === plain) localStorage.removeItem(LOOK_KEY); else localStorage.setItem(LOOK_KEY, JSON.stringify(all)); } catch { /* A private window forgets it. */ }
  window.dispatchEvent(new Event(EVENT));
}

function Pick({ label, name, value, items, onPick, className, stack, row }: { /** The sample stands over its name. */ stack?: boolean; /** The label stands beside the choices. */ row?: boolean; label: string; name: string; value: string; items: { value: string; label: string; show?: ReactNode; style?: CSSProperties }[]; onPick: (v: string) => void; className: string }) {
  return (
    <fieldset className={cx(row && "flex items-center gap-3")}><legend className={cx("text-sm font-medium text-muted", row ? "float-left w-20 shrink-0" : "mb-1.5")}>{label}</legend>
      <div className={cx("grid flex-1 gap-2", className)}>{items.map((x) => (
        <label key={x.value} className="cursor-pointer"><input type="radio" name={name} value={x.value} checked={x.value === value} onChange={() => onPick(x.value)} className="peer sr-only" />
          <span style={x.style} className={cx("flex h-full min-h-11 items-center justify-center rounded-xl border-2 border-line text-center leading-tight", stack ? "flex-col gap-0.5 px-1 py-2 text-xs" : "px-3", " font-medium transition-colors peer-checked:border-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand hover:border-line-strong peer-checked:hover:border-brand")}>{x.show}{x.label}</span></label>))}</div>
    </fieldset>
  );
}
/** Three pages to read on. Night is the dark theme of the whole site, so the moon at the top and this always agree. */
const PAGES = [{ value: "day", label: "Day", style: { background: "#ffffff", color: "#0f172a" } }, { value: "paper", label: "Paper", style: { background: "#fbf4e6", color: "#3b2f20" } }, { value: "night", label: "Night", style: { background: "#000000", color: "#ffffff" } }];

/** "Aa": the font, the size and the page a chapter is read on. A small copy of the button follows the reader down the page. */
export function ReadingLook({ className }: { className?: string }) {
  const look = lookFrom(useSyncExternalStore(watch, now, () => plain)), dark = useDark(), [full, turn] = useFocus(), [near, setNear] = useState(false);
  const percent = SIZES.find((s) => s[0] === look.size)![1], page = dark ? "night" : look.page || "day", changed = PARTS.some((p) => look[p]);
  useEffect(() => {
    let last = window.scrollY;
    // On a phone it would lie over the words, so there it only comes when the reader turns back up.
    const roll = () => { const y = window.scrollY; if (Math.abs(y - last) < 6) return; setNear(y > 320 && (y < last || matchMedia("(min-width: 1024px)").matches)); last = y; };
    window.addEventListener("scroll", roll, { passive: true }); return () => window.removeEventListener("scroll", roll);
  }, []);
  const step = (by: 1 | -1, name: string, size: string) => { const to = nextSize(look.size, by); return <button type="button" aria-label={name} disabled={to === look.size} onClick={() => wear({ size: to })} className={cx("grid min-h-11 flex-1 place-items-center rounded-xl border-2 border-line font-semibold transition-colors enabled:hover:border-line-strong disabled:opacity-40", size)}>A</button>; };
  return (
    <>
      <button type="button" popoverTarget="reading-look" aria-label="Reading settings" title="Reading settings" className={cx("grid h-11 min-w-11 place-items-center rounded-lg border border-line-strong bg-surface text-lg font-semibold transition-colors hover:bg-sunken", className)}>Aa</button>
      <button type="button" popoverTarget="reading-look" aria-label="Reading settings" title="Reading settings" inert={!near} className={cx("fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 grid size-12 place-items-center rounded-full border border-line bg-surface text-lg font-semibold shadow-[0_8px_28px_-10px_rgb(15_23_42/0.45)] transition-[opacity,translate,border-color] duration-200 hover:border-brand sm:right-6 print:hidden", !near && "translate-y-3 opacity-0")}>Aa</button>
      <div id="reading-look" popover="auto" className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[72dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-base text-ink shadow-[0_24px_70px_-20px_rgb(15_23_42/0.5)] open:animate-[pop_180ms_ease-out] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-h-[calc(100dvh-3rem)] sm:w-92 sm:rounded-3xl">
        <div className="flex items-center justify-between"><p className="text-xl font-semibold">Reading settings</p><button type="button" popoverTarget="reading-look" popoverTargetAction="hide" aria-label="Close" className="-mr-2 grid size-11 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink"><X aria-hidden className="size-5" /></button></div>
        <div className="mt-2 space-y-4">
          <Pick label="Page" name="look-page" value={page} items={PAGES} className="grid-cols-3" onPick={(v) => { setDark(v === "night"); if (v !== "night") wear({ page: v === "paper" ? "paper" : "" }); }} />
          <Pick label="Font" name="look-font" value={look.font} items={FONTS.map(([value, label]) => ({ value, label, show: <span aria-hidden data-look-sample={value || "plain"} className="text-2xl leading-none">Aa</span> }))} stack className="grid-cols-4" onPick={(font) => wear({ font })} />
          <div role="group" aria-label="Text size" className="flex items-center gap-3"><p aria-hidden className="w-20 shrink-0 text-sm font-medium text-muted">Text size</p><div className="flex flex-1 items-center gap-2">{step(-1, "Smaller text", "text-base")}<span aria-live="polite" className="num w-12 text-center font-medium">{percent}%</span>{step(1, "Bigger text", "text-2xl")}</div></div>
          <Pick row label="Line space" name="look-gap" value={look.gap} items={GAPS.map(([value, label]) => ({ value, label }))} className="grid-cols-2" onPick={(gap) => wear({ gap })} />
          <button type="button" role="switch" aria-checked={full} onClick={() => { turn(!full); document.getElementById("reading-look")?.hidePopover(); }} className="flex w-full items-center gap-3 rounded-xl bg-sunken px-4 py-2.5 text-left"><Maximize aria-hidden className="size-5 shrink-0 text-brand-strong" /><span className="min-w-0 flex-1"><span className="block font-medium">Reading mode</span><span className="block text-sm text-muted">Only the chapter, on the whole screen</span></span>
            <span aria-hidden className={cx("relative h-6 w-10 shrink-0 rounded-full transition-colors", full ? "bg-brand" : "bg-line-strong")}><span className={cx("absolute top-1 left-1 size-4 rounded-full bg-white transition-transform", full && "translate-x-4")} /></span></button>
        </div>
        <div className="mt-2 flex min-h-11 items-center justify-between gap-3 text-sm text-muted"><p>Kept on this device, for every chapter.</p>{changed && <button type="button" onClick={() => wear(NORMAL)} className="min-h-11 shrink-0 rounded-lg px-2 font-medium text-brand-strong hover:underline">Back to normal</button>}</div>
      </div>
    </>
  );
}
