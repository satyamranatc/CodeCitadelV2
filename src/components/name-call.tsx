"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { CALLED } from "@/lib/check-in";
import { callCounter, LOUD_AT, nameBook, nameListener, type Heard, type NameBook } from "@/lib/name-call";
import { useOver } from "./live-ask";
import { keepTaste, taste, type Call } from "./live-call";
import type { LiveClass } from "./live-dock-store";
import { Visit } from "./live-check-in";
import { Bell, Download, Mic } from "./icons";
import { alarm, ping } from "./ping";
import { Button } from "./ui";

/**
 * The teacher says "Hey Neeta", and Neeta's screen lights up. The teacher's own browser turns their voice into words with its speech
 * service, finds the name (`src/lib/name-call.ts`) and tells Neeta's browser on the line the class already has. Our server has no part in it.
 */
const ears = new Set<() => void>(), changed = () => { for (const f of [...ears]) f(); }, listen = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
const first = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/* The teacher's side */

interface SpeechWords { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
interface Ear { processLocally?: boolean; phrases?: object[]; quality?: string; lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number; onresult: ((e: SpeechWords) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null; start(from?: MediaStreamTrack): void; abort(): void }
type Maker = (new () => Ear) & { available?: (o: object) => Promise<string>; install?: (o: object) => Promise<boolean> };
/** Chrome and Edge on a computer. On a phone, and in Safari, listening like this would take the microphone away from the class. */
const ear = () => {
  if (typeof window === "undefined" || !("userAgentData" in navigator) || matchMedia("(pointer: coarse)").matches) return null;
  const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker }; return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
export const canHearNames = () => ear() !== null;
/** Hindi also takes English words, which is how a class here is taught. */
const LANG = "hi-IN", HERE = { langs: [LANG], processLocally: true };
/**
 * A newer Chrome can understand Hindi on the computer itself, once it has fetched about 90 MB for that. Measured with twelve sentences
 * like "Hey Rahul, did you get this?": it heard eleven of the names and Google's service seven or eight, because it can be told which names to
 * expect. It took a fifth of one core at most. A download that size is the teacher's to choose, so until then the service does it.
 */
let local: "no" | "offer" | "loading" | "ready" = "no", asked = false;
async function lookLocal() {
  if (asked) return; asked = true;
  const is = await ear()?.available?.(HERE).catch(() => "") ?? "";
  if (local === "no") { local = is === "available" ? "ready" : is === "downloadable" ? "offer" : is === "downloading" ? "loading" : "no"; changed(); }
  if (local === "loading") void fetchLocal();
}
async function fetchLocal() {
  local = "loading"; changed(); const ok = await ear()?.install?.(HERE).catch(() => false);
  local = ok ? "ready" : "offer"; changed(); if (ok) toast.success("Names are now heard on this computer."); else toast.error("That didn’t download. Check your connection and try again.");
}
const useLocal = () => useSyncExternalStore(listen, () => local, () => "no" as const);
/** A word that hasn't changed for this long is what was said. */
const STILL_MS = 450;
/** The browser stops by itself after a silence, or after some minutes, and is started again. When it can't, it is asked less and less often. */
const AGAIN_MS = 250, SLOWEST_MS = 60_000, TRIES = 6;
/** Asking again won't change these. */
const NEVER = ["not-allowed", "service-not-allowed", "language-not-supported"];
/** Somebody joined, or the list of what was said got long: it starts afresh between two sentences, but not more often than this. */
const FRESH_MS = 20_000, LONG = 200, /** How strongly the names are expected, from 0 to 10. */ EXPECT = 4;
/** Follows one microphone and gives the ids of whoever is called. */
function hearNames(mic: MediaStreamTrack, book: () => NameBook, heard: (ids: string[]) => void) {
  const Maker = ear(); if (!Maker) return () => {};
  const names = nameListener(); let over = false, wait = AGAIN_MS, bad = 0, began = 0, expected = "", now: Ear | null = null, still: ReturnType<typeof setTimeout> | undefined, again: ReturnType<typeof setTimeout> | undefined;
  const roll = () => [...new Set(book().map((p) => p.said))].sort().join("\n"), tell = (ids: string[]) => { if (ids.length && !over) heard(ids); };
  const start = () => {
    if (over) return;
    const e = now = new Maker(), here = local === "ready"; let broken = false; clearTimeout(still); names.restart(); began = Date.now(); expected = roll();
    if (here) { e.processLocally = true; const Phrase = (window as unknown as { SpeechRecognitionPhrase?: new (p: string, boost: number) => object }).SpeechRecognitionPhrase; if (Phrase && expected) e.phrases = expected.split("\n").map((n) => new Phrase(n, EXPECT)); }
    else if ("quality" in e) e.quality = "conversation";
    e.lang = LANG; e.continuous = true; e.interimResults = true; e.maxAlternatives = 4;
    e.onresult = ({ results }) => {
      wait = AGAIN_MS; bad = 0; const all: Heard[] = Array.from(results, (r) => ({ final: r.isFinal, said: Array.from(r, (x) => x.transcript) }));
      tell(names.hear(all, book())); clearTimeout(still); still = setTimeout(() => tell(names.hear(all, book(), true)), STILL_MS);
      if (all.at(-1)?.final && Date.now() - began > FRESH_MS && (all.length > LONG || (here && roll() !== expected))) e.abort();
    };
    e.onerror = (x) => { if (x.error === "no-speech" || x.error === "aborted") return; broken = true;
      // What this computer can't do after all, the service may.
      if (here) local = "no"; else if (NEVER.includes(x.error) || ++bad >= TRIES) over = true;
    };
    e.onend = () => { if (over || now !== e) return; if (broken) wait = Math.min(SLOWEST_MS, wait * 4); again = setTimeout(start, wait); };
    // The same microphone as the class, with the echo of the students already taken out. A browser that can't do that opens it again.
    try { e.start(mic); } catch { try { e.start(); } catch { over = true; } }
  };
  start();
  return () => { over = true; clearTimeout(still); clearTimeout(again); if (now) { now.onend = now.onresult = now.onerror = null; now.abort(); } };
}

const calls = callCounter(), SHOWN_MS = 7000;
interface Calling { id: string; name: string; n: number }
let calling: Calling | null = null, hide: ReturnType<typeof setTimeout> | undefined;
/** Whoever the teacher has just called, for a few seconds. */
export const useCalling = () => useSyncExternalStore(listen, () => calling, () => null);
/** Calls one student, by voice or with the button. Each call without an answer is louder than the one before. */
export function callStudent(call: Pick<Call, "summon">, who: { id: string; name: string }) {
  const n = calls.add(who.id, Date.now()); call.summon(who.id, n);
  calling = { id: who.id, name: first(who.name), n }; clearTimeout(hide); hide = setTimeout(() => { calling = null; changed(); }, SHOWN_MS); changed();
}
/** A student answered: with the button, their voice or their hand. Somebody who wasn't called is no news. */
export function answered(id: string, name: string, quiet = false) {
  if (!calls.answered(id, Date.now())) return;
  if (calling?.id === id) { calling = null; changed(); }
  if (!quiet) { ping(); toast.success(`${first(name)} is here`, { id: `here:${id}` }); }
}

const TOLD = "live-names-told";
const firstTime = () => { try { if (localStorage.getItem(TOLD)) return false; localStorage.setItem(TOLD, "1"); return true; } catch { return false; } };
export const setNames = (on: boolean) => { keepTaste({ ...taste(), names: on }); changed(); };
/** Listens for names while the teacher's microphone is on and there is a student to call. */
export function useNameCalls({ canTeach }: LiveClass, call: Call) {
  const where = useLocal(), wants = useSyncExternalStore(listen, () => taste().names, () => false), { tiles, state } = call, mic = call.own.mic;
  const students = tiles.filter((t) => !t.me && !t.teacher), roll = JSON.stringify(students.map((t) => [t.id, t.name]).sort()), book = useRef<NameBook>([]), now = useRef({ call, students }), was = useRef(new Map<string, boolean>());
  useEffect(() => { now.current = { call, students }; });
  useEffect(() => { book.current = nameBook((JSON.parse(roll) as [string, string][]).map(([id, name]) => ({ id, name }))); }, [roll]);
  const on = canTeach && wants && (state === "on" || state === "again") && Boolean(tiles.find((t) => t.me)?.mic) && students.length > 0, ready = where === "ready";
  useEffect(() => { if (canTeach) void lookLocal(); }, [canTeach]);
  useEffect(() => {
    if (!on || !mic || !canHearNames()) return;
    if (firstTime()) toast("Say a student’s name and their screen lights up.", { duration: 20_000, description: `${ready ? "Your voice stays on this computer." : "Your browser’s speech service turns your voice into words for this. We keep nothing."} You can change it under Settings.`, action: { label: "Turn off", onClick: () => setNames(false) } });
    return hearNames(mic, () => book.current, (ids) => { for (const id of ids) { const who = now.current.students.find((t) => t.id === id); if (who) callStudent(now.current.call, who); } });
  }, [on, mic, ready]);
  // They unmuted or raised their hand, which is an answer that the teacher sees or hears anyway.
  useEffect(() => {
    if (!canTeach) return;
    for (const t of students) if ((t.mic || t.hand > 0) && was.current.get(t.id) === false) answered(t.id, t.name, true);
    was.current = new Map(students.map((t) => [t.id, t.mic || t.hand > 0]));
  });
}

/** The switch for it, in the settings of the live screen. */
export function NamesSetting() {
  const on = useSyncExternalStore(listen, () => taste().names, () => true), where = useLocal(), can = canHearNames();
  return (
    <div>
      <label className="flex cursor-pointer gap-3"><input type="checkbox" disabled={!can} checked={on && can} onChange={(e) => setNames(e.target.checked)} className="mt-1 size-4.5 shrink-0 accent-brand" /><span>Listen for students’ names<span className="block text-sm text-muted">{!can ? "This needs Chrome or Edge on a computer. You can still call someone with the bell in the list of everyone here." : `Say a name and that student’s screen lights up. ${where === "ready" ? "Your voice stays on this computer." : "Your browser’s speech service (Google’s, in Chrome) turns your voice into words. We keep nothing."}`}</span></span></label>
      {can && on && (where === "offer" || where === "loading") && <div className="mt-2 ml-7.5"><Button size="sm" variant="secondary" disabled={where === "loading"} onClick={() => void fetchLocal()}><Download aria-hidden />{where === "loading" ? "Downloading…" : "Listen on this computer"}</Button><p className="mt-1.5 text-sm text-muted">Hears more names, and your voice stays here. It downloads about 90 MB, once.</p></div>}
    </div>
  );
}

/* The student's side */

interface Hail { n: number; at: number; /** They answered, and Aethria is on her way out. */ done: boolean }
let hail: Hail | null = null;
const setHail = (h: Hail | null) => { hail = h; changed(); };
/** Whether the teacher is calling this student now. */
export const useHail = () => useSyncExternalStore(listen, () => hail, () => null);
/** The teacher said this student's name, for the `n`th time. */
export const hailed = (n: number) => setHail({ n, at: Date.now(), done: false });
/** A light goes out by itself. Aethria waits longer. */
const LIGHT_MS = 12_000, WAITS_MS = 30_000, TITLE = "You are being called", TAG = "name-call";
/** For somebody who is looking at another program. Only where they have allowed notifications already. */
async function notify(text: string) {
  try { if (!("Notification" in window) || Notification.permission !== "granted") return; const worker = await navigator.serviceWorker?.getRegistration("/"); await worker?.showNotification(TITLE, { body: text, icon: "/icon-192.png", tag: TAG, renotify: true, data: { href: location.pathname } } as NotificationOptions); } catch { /* The sound and the light are there too. */ }
}
const unnotify = () => void navigator.serviceWorker?.getRegistration("/").then((w) => w?.getNotifications({ tag: TAG })).then((all) => all?.forEach((n) => n.close())).catch(() => {});

/** What a student sees and hears when the teacher says their name: a light around everything, and from the third time on Aethria herself. */
export function NameCalled({ at, call }: { at: LiveClass; call: Call }) {
  const h = useHail(), over = useOver(), me = call.tiles.find((t) => t.me), up = Boolean(me?.mic || me?.hand), was = useRef(up), live = h !== null && !h.done, loud = (h?.n ?? 0) >= LOUD_AT, when = h?.at ?? 0, name = first(me?.name ?? ""), host = call.tiles.find((t) => t.teacher), who = at.meeting && host ? first(host.name) : "your teacher", Who = who[0]!.toUpperCase() + who.slice(1);
  const answer = () => { call.imHere(); setHail(hail && hail.n >= LOUD_AT ? { ...hail, done: true } : null); }, say = useRef(answer);
  useEffect(() => { say.current = answer; });
  // Speaking or raising a hand is the best answer.
  useEffect(() => { const before = was.current; was.current = up; if (up && !before && live) say.current(); }, [up, live]);
  useEffect(() => {
    if (!when) return;
    alarm(loud); if (!document.hasFocus()) void notify(`${at.name}: say something, or tap “I’m here”.`);
    if (loud) return;
    const t = setTimeout(() => setHail(null), LIGHT_MS); return () => clearTimeout(t);
  }, [when, loud, at.name]);
  useEffect(() => {
    if (!live) return;
    const title = document.title, blink = setInterval(() => { document.title = document.title === TITLE ? title : TITLE; }, 900);
    return () => { clearInterval(blink); if (document.title === TITLE) document.title = title; unnotify(); };
  }, [live]);
  // The class is over, or they left it.
  useEffect(() => () => setHail(null), []);
  if (!h || !over || at.canTeach) return null;
  const unmute = me && !me.mic && call.state === "on" ? () => { answer(); call.mic(); } : undefined;
  return createPortal(<>
    {live && <div aria-hidden className="name-light pointer-events-none fixed inset-0 z-60 print:hidden" />}
    {loud ? <Visit ask={`Hey${name && ` ${name}`}! ${Who} is calling you.`} loud={taste().aloud ? CALLED : ""} yes="I’m here" heard="There you are! Over to you." unheard="" stays={WAITS_MS} over done={h.done} more={unmute && { label: "Unmute", run: unmute }} onYes={answer} onGone={() => setHail(null)} />
      : <section role="alert" className="fixed inset-x-3 top-34 z-60 sm:top-20 mx-auto flex w-fit max-w-[calc(100vw-1.5rem)] animate-[pop_220ms_cubic-bezier(0.2,0.8,0.2,1)] flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-line bg-surface py-3 pr-3 pl-5 text-ink shadow-2xl print:hidden">
        <p className="flex min-w-0 items-center gap-3 text-lg font-semibold"><Bell filled className="size-6 shrink-0 text-brand" aria-hidden /><span className="min-w-0 break-words">{name ? `${name}, ${who}` : Who} is calling you</span></p>
        <span className="flex gap-2">{unmute && <Button variant="secondary" onClick={unmute}><Mic aria-hidden />Unmute</Button>}<Button onClick={answer}>I’m here</Button></span>
      </section>}
  </>, over);
}
