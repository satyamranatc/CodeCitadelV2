"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BOARD, HELD, KEYS, label, plain, SHORTCUT, type Shortcut } from "@/lib/path/keys";
import type { Os } from "@/lib/path/pics";
import { ArrowLeft, ArrowRight, Check, Volume } from "../icons";
import { cx } from "../ui";
import { OsPick, Pick, useOs } from "./os";

/** What the browser calls a key, and what it is called here. */
const CODE: Record<string, string> = { Backquote: "`", Minus: "-", Equal: "=", Backspace: "backspace", Tab: "tab", BracketLeft: "[", BracketRight: "]", Backslash: "\\", CapsLock: "caps", Semicolon: ";", Quote: "'", Enter: "enter", ShiftLeft: "shift", ShiftRight: "rshift", Comma: ",", Period: ".", Slash: "/", Space: "space", ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Escape: "esc", PrintScreen: "prtsc", Delete: "del" };
const keyOf = (code: string, os: Os) => CODE[code] ?? (/^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : /^Digit\d$/.test(code) ? code.slice(5) : /^F\d+$/.test(code) ? code.toLowerCase() : ({ ControlLeft: "ctrl", ControlRight: os === "win" ? "rctrl" : "ctrl", AltLeft: os === "win" ? "alt" : "opt", AltRight: os === "win" ? "ralt" : "ropt", MetaLeft: os === "win" ? "win" : "cmd", MetaRight: os === "win" ? "win" : "rcmd" } as Record<string, string>)[code]);

let ear: AudioContext | null = null;
/** The short click of a key, made here, so there is no sound file to load. */
function click() {
  ear ??= new AudioContext(); const c = ear, t = c.currentTime, n = c.createBufferSource(), b = c.createBuffer(1, 900, c.sampleRate), d = b.getChannelData(0), f = c.createBiquadFilter(), g = c.createGain();
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  n.buffer = b; f.type = "bandpass"; f.frequency.value = 1900 + Math.random() * 500; g.gain.setValueAtTime(0.5, t); n.connect(f).connect(g).connect(c.destination); n.start();
}

/** The keyboard of a laptop. `lit` are the keys to press, and `down` those that are pressed now. On a phone it is only a picture, because the keys are too small for a finger. */
function Board({ os, lit, down, onKey }: { os: Os; lit: string[]; down: Set<string>; onKey: (k: string) => void }) {
  return (
    <div className="@container rounded-[clamp(0.6rem,2cqw,1.25rem)] bg-[#d9dce5] p-[1.2%] shadow-[0_18px_40px_-24px_rgb(15_23_42/0.6)] dark:bg-[#1b1c23] max-sm:pointer-events-none" aria-hidden>
      <div className="grid gap-[clamp(2px,0.6cqw,6px)]">{BOARD[os].map((row, r) => <div key={r} className="flex gap-[clamp(2px,0.6cqw,6px)]">{row.map(([k, wide = 1]) => {
        const on = lit.includes(k), pressed = down.has(k), name = label(k, os), [sign, word] = name.split(" ");
        return <button key={k} type="button" tabIndex={-1} onClick={() => onKey(k)} style={{ flex: `${wide} 1 0` }} className={cx("flex min-w-0 items-center justify-center overflow-hidden rounded-[clamp(3px,0.9cqw,9px)] font-medium whitespace-nowrap transition-[transform,background-color,box-shadow] duration-100", r ? "h-[clamp(1.05rem,6.6cqw,3.1rem)]" : "h-[clamp(0.8rem,4.4cqw,2.1rem)]", name.length > 2 ? "text-[clamp(5px,1.45cqw,11.5px)]" : "text-[clamp(7px,2cqw,15px)]",
          pressed ? "translate-y-px shadow-none" : "shadow-[0_2px_0_rgb(15_23_42/0.16)] dark:shadow-[0_2px_0_rgb(0_0_0/0.6)]", on ? "bg-brand text-on-brand" : pressed ? "bg-brand-pale text-ink" : "bg-white text-[#3b4354] dark:bg-[#2c2d37] dark:text-[#d5d7e0]", on && !pressed && "ring-[clamp(2px,0.5cqw,4px)] ring-brand/25")}>{word ? <span>{sign}<span className="max-sm:hidden"> {word}</span></span> : name}</button>;
      })}</div>)}</div>
    </div>
  );
}
/** The keys of a shortcut, large enough to read across a room. */
export const Caps = ({ keys, os, small }: { keys: string[]; os: Os; small?: boolean }) => <span className={cx("inline-flex flex-wrap items-center", small ? "gap-1" : "gap-1.5 sm:gap-2")}>{keys.map((k, i) => <span key={k} className="inline-flex items-center gap-[inherit]">{i > 0 && <span className="text-muted">+</span>}<kbd className={cx("inline-grid place-items-center rounded-lg border border-b-[3px] border-line-strong/50 bg-surface font-medium", small ? "min-h-7 min-w-7 px-1.5 text-sm" : "min-h-11 min-w-11 px-3 text-lg")}>{label(k, os)}</kbd></span>)}</span>;

/** One shortcut with its keyboard. The keys can be tapped here or pressed for real, except for those that would close this page. */
function Trainer({ s, os, done, onDone }: { s: Shortcut; os: Os; done: boolean; onDone: () => void }) {
  const want = s[os] ?? [], [down, setDown] = useState(new Set<string>()), [loud, setLoud] = useState(false), off = useRef<ReturnType<typeof setTimeout>>(undefined);
  const right = (held: Set<string>) => want.length > 0 && held.size === want.length && want.every((k) => [...held].some((h) => plain(h) === k));
  const add = (k: string, was: Set<string>) => { const now = new Set(was); now.add(k); if (loud) click(); if (right(now)) onDone(); return now; };
  /** With a finger or a mouse, the keys that are held stay down until another one is pressed. */
  const tap = (k: string) => { clearTimeout(off.current); if (down.has(k)) { const d = new Set(down); d.delete(k); setDown(d); return; } const now = add(k, down); setDown(now); if (!HELD.has(plain(k)) || right(now)) off.current = setTimeout(() => setDown(new Set()), 450); };
  const press = useEffectEvent((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest?.("input, textarea, select")) return;
    const k = keyOf(e.code, os); if (!k || e.repeat) { if (k && right(down)) e.preventDefault(); return; }
    // A Mac doesn't say when a letter is let go while Cmd is down. So only the keys that are held stay.
    const now = add(k, new Set([...down].filter((x) => HELD.has(plain(x))))); setDown(now); if (right(now)) e.preventDefault();
  });
  const lift = useEffectEvent((e: KeyboardEvent) => { const k = keyOf(e.code, os); if (!k) return; const d = new Set(down); d.delete(k); if (e.key === "Meta") d.clear(); setDown(d); });
  useEffect(() => { const a = (e: KeyboardEvent) => press(e), b = (e: KeyboardEvent) => lift(e), c = () => setDown(new Set()); addEventListener("keydown", a); addEventListener("keyup", b); addEventListener("blur", c); return () => { removeEventListener("keydown", a); removeEventListener("keyup", b); removeEventListener("blur", c); }; }, []);
  return (
    <>
      <div className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2"><h3 className="text-xl font-semibold">{s.name}</h3>{want.length ? <Caps keys={want} os={os} /> : <span className="rounded-full bg-gold-soft px-3 py-1 text-base text-gold">Only on {os === "mac" ? "Windows" : "a Mac"}</span>}{done && <span role="status" className="inline-flex items-center gap-1.5 font-medium text-[#0e6b47] dark:text-[#6fdcae]"><Check filled aria-hidden className="size-5" />You did it</span>}</div>
      <p className="mt-1.5 mb-4 min-h-12 max-w-[62ch] text-muted">{s.say}</p>
      <Board os={os} lit={want} down={down} onKey={tap} />
      <div className="mt-3 flex items-center justify-between gap-3 text-sm text-muted max-sm:hidden"><p>{s.real ? "Tap the keys on this picture. The real ones would do their job on your computer." : "Press these keys for real, or tap them on the picture."}</p><button type="button" aria-pressed={loud} onClick={() => { setLoud(!loud); if (!loud) click(); }} className={cx("inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 hover:bg-sunken", loud && "text-brand-strong")}><Volume aria-hidden filled={loud} className="size-5" />{loud ? "Sound on" : "Sound off"}</button></div>
    </>
  );
}
/** In a lesson: a few shortcuts, one after the other. */
export function KeyLesson({ ids }: { ids: string[] }) {
  const os = useOs(), [at, setAt] = useState(0), [done, setDone] = useState<string[]>([]), s = SHORTCUT[ids[at]!]!, tag = `${os}:${s.id}`;
  return (
    <div><div className="mb-5"><OsPick os={os} /></div>
      <Trainer key={tag} s={s} os={os} done={done.includes(tag)} onDone={() => setDone((d) => (d.includes(tag) ? d : [...d, tag]))} />
      {ids.length > 1 && <div className="mt-4 flex items-center gap-2"><button type="button" aria-label="The one before" disabled={!at} onClick={() => setAt(at - 1)} className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong disabled:opacity-40"><ArrowLeft className="size-5" /></button>
        <ol className="flex flex-1 items-center justify-center gap-1">{ids.map((id, i) => <li key={id}><button type="button" aria-label={SHORTCUT[id]!.name} aria-current={i === at || undefined} onClick={() => setAt(i)} className="group grid size-8 place-items-center"><span className={cx("block h-2.5 rounded-full transition-[width] duration-200", i === at ? "w-6 bg-brand" : done.includes(`${os}:${id}`) ? "w-2.5 bg-[#1f9d6b]" : "w-2.5 bg-ink/20 group-hover:bg-ink/40")} /></button></li>)}</ol>
        <button type="button" disabled={at === ids.length - 1} onClick={() => setAt(at + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 font-medium text-on-brand disabled:opacity-40">Next keys<ArrowRight aria-hidden className="size-5" /></button></div>}
    </div>
  );
}
const AREAS: [Shortcut["area"], string][] = [["life", "Daily life"], ["code", "VS Code"]];
/** On the page of the course: every shortcut at a glance. Point at one, and its keys light up. */
export function KeyPeek() {
  const os = useOs(), [area, setArea] = useState<Shortcut["area"]>("life"), list = KEYS.filter((s) => s.area === area), [id, setId] = useState("copy"), s = list.find((x) => x.id === id) ?? list[0]!, [done, setDone] = useState("");
  return (
    <section aria-label="All shortcuts" className="mt-8 rounded-3xl border border-line bg-surface p-4 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">Every shortcut at a glance</h2><div className="flex flex-wrap gap-3"><Pick label="Where you use them" items={AREAS} on={area} onPick={setArea} /><OsPick os={os} /></div></div>
      <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="sticky top-0 z-10 -mx-4 bg-surface px-4 py-3 sm:-mx-7 sm:px-7 lg:top-6 lg:mx-0 lg:self-start lg:p-0"><Trainer key={`${os}:${s.id}`} s={s} os={os} done={done === `${os}:${s.id}`} onDone={() => setDone(`${os}:${s.id}`)} /></div>
        <div className="space-y-6">{[...Map.groupBy(list, (x) => x.group)].map(([group, rows]) => <div key={group}><h3 className="mb-1.5 text-lg font-semibold">{group}</h3><ul>{rows.map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === s.id} onClick={() => setId(x.id)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setId(x.id); }} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setId(x.id); }} className={cx("flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-1.5 text-left transition-colors", x.id === s.id ? "bg-brand-soft" : "hover:bg-sunken")}><span className="min-w-0">{x.name}</span>{x[os] ? <span className="shrink-0"><Caps keys={x[os]} os={os} small /></span> : <span className="shrink-0 text-sm text-muted">Only on {os === "mac" ? "Windows" : "a Mac"}</span>}</button></li>)}</ul></div>)}</div>
      </div>
    </section>
  );
}
