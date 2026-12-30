/**
 * Writes a recording to this computer's disk, piece by piece, while the class goes on. Each piece is safe as soon as it is written, so a
 * browser that crashes loses a few seconds and not the class. After a reload it goes on in the same file (lib/mp4-join.ts). It also keeps
 * the time, because a page behind other windows gets a slow clock.
 */
import { FOLDER, TICK_MS } from "@/lib/class-recording";
import { Joiner, scan, secondsOf } from "@/lib/mp4-join";

interface Handle { read(b: Uint8Array, o: { at: number }): number; write(b: ArrayBufferView | ArrayBuffer, o: { at: number }): number; getSize(): number; flush(): void; truncate(n: number): void; close(): void }
/** `note` is what the recording is, in words. It is written over itself while the class goes on. `more` goes on in a file that is there already; `mend` only cuts off what was half written when the page went away. */
export type WriterOrder = { open: string; as: string; note: string; more: boolean } | { mend: string } | { piece: ArrayBuffer } | { note: string } | { close: true };
export type WriterNews = { ready: number } | { tick: true } | { closed: number } | { failed: string };
const own = self as unknown as { postMessage(m: WriterNews): void; onmessage: ((e: MessageEvent<WriterOrder>) => void) | null };
/** The page before this one lets go of its file a moment after it is gone, and another tab only after it has been asked. */
const HELD_MS = 12_000;

let file: Handle | null = null, words: Handle | null = null, at = 0, jobs = Promise.resolve(), joiner: Joiner | null = null;
const describe = (note: string) => { if (!words) return; const b = new TextEncoder().encode(note); words.truncate(b.length); words.write(b, { at: 0 }); words.flush(); };
async function take(name: string): Promise<Handle> {
  const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(FOLDER, { create: true });
  const h = (await folder.getFileHandle(name, { create: true })) as unknown as { createSyncAccessHandle(): Promise<Handle> }, until = Date.now() + HELD_MS;
  for (;;) try { return await h.createSyncAccessHandle(); } catch (e) { if ((e as Error).name !== "NoModificationAllowedError" || Date.now() > until) throw e; await new Promise((ok) => setTimeout(ok, 250)); }
}
/** Finds the end of what is whole and cuts off the rest. Gives how long the recording is until there. */
function whole(h: Handle) {
  const was = scan((from, length) => { const b = new Uint8Array(length); h.read(b, { at: from }); return b; }, h.getSize());
  if (was) { h.truncate(was.keep); h.flush(); }
  return was;
}
/** A full disk may take half a piece. That half goes again, so the file always ends well. */
function add(b: Uint8Array) {
  let wrote = 0; try { wrote = file!.write(b, { at }); } catch (e) { file!.truncate(at); throw e; }
  if (wrote < b.byteLength) { file!.truncate(at); throw new DOMException("disk full", "QuotaExceededError"); }
  at += wrote;
}
const work = async (o: WriterOrder) => {
  if ("open" in o) {
    file = await take(o.open); words = await take(o.as);
    const was = o.more ? whole(file) : null; if (was) { joiner = new Joiner(was); at = was.keep; } else { file.truncate(0); at = 0; }
    describe(o.note); setInterval(() => own.postMessage({ tick: true }), TICK_MS); own.postMessage({ ready: was ? secondsOf(was) : 0 });
  } else if ("mend" in o) {
    const h = await take(o.mend); try { const was = whole(h); own.postMessage({ closed: was ? secondsOf(was) : -1 }); } finally { h.close(); }
  } else if ("piece" in o) {
    if (!file) return;
    const piece = new Uint8Array(o.piece); for (const b of joiner ? joiner.push(piece) : [piece]) add(b);
    file.flush();
  } else if ("note" in o) describe(o.note);
  else { file?.flush(); file?.close(); words?.close(); file = words = null; own.postMessage({ closed: at }); }
};
own.onmessage = ({ data }) => { jobs = jobs.then(() => work(data)).catch((e: unknown) => { for (const h of [file, words]) try { h?.close(); } catch { /* It is closed already. */ } file = words = null; own.postMessage({ failed: e instanceof Error ? e.name : "Error" }); }); };
