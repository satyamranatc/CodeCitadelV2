/**
 * Writes a recording to this computer's disk, piece by piece, while the class goes on. Each piece is safe as soon as it is written, so a
 * browser that crashes loses a few seconds and not the class. It also keeps the time, because a page behind other windows gets a slow clock.
 */
import { FOLDER, TICK_MS } from "@/lib/class-recording";

interface Handle { write(b: ArrayBuffer, o: { at: number }): number; flush(): void; truncate(n: number): void; close(): void }
/** `note` is what the recording is, in words. It is written over itself while the class goes on. */
export type WriterOrder = { open: string; as: string; note: string } | { piece: ArrayBuffer } | { note: string } | { close: true };
export type WriterNews = { ready: true } | { tick: true } | { closed: number } | { failed: string };
const own = self as unknown as { postMessage(m: WriterNews): void; onmessage: ((e: MessageEvent<WriterOrder>) => void) | null };

let file: Handle | null = null, words: Handle | null = null, at = 0, jobs = Promise.resolve();
const describe = (note: string) => { if (!words) return; const b = new TextEncoder().encode(note); words.truncate(b.length); words.write(b.buffer, { at: 0 }); words.flush(); };
const work = async (o: WriterOrder) => {
  if ("open" in o) {
    const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(FOLDER, { create: true });
    const get = async (name: string) => ((await folder.getFileHandle(name, { create: true })) as unknown as { createSyncAccessHandle(): Promise<Handle> }).createSyncAccessHandle();
    file = await get(o.open); words = await get(o.as); file.truncate(0); at = 0; describe(o.note); setInterval(() => own.postMessage({ tick: true }), TICK_MS); own.postMessage({ ready: true });
  } else if ("piece" in o) {
    if (!file) return;
    const wrote = file.write(o.piece, { at }); if (wrote < o.piece.byteLength) throw new DOMException("disk full", "QuotaExceededError");
    at += wrote; file.flush();
  } else if ("note" in o) describe(o.note);
  else { file?.flush(); file?.close(); words?.close(); file = words = null; own.postMessage({ closed: at }); }
};
own.onmessage = ({ data }) => { jobs = jobs.then(() => work(data)).catch((e: unknown) => { try { file?.close(); } catch { /* It is closed already. */ } file = null; own.postMessage({ failed: e instanceof Error ? e.name : "Error" }); }); };
