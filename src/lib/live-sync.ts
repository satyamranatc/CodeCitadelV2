import type { LabFile } from "./labs";

/** One edit in one file: at `s`, `d` characters went and `i` came in. Far smaller than sending the program again. */
export interface Patch { f: number; s: number; d: number; i: string }
/** null when nothing changed, undefined when a patch can't say it (files were added, removed or renamed, or two changed). */
export function makePatch(a: LabFile[], b: LabFile[]): Patch | null | undefined {
  if (a.length !== b.length || a.some((f, i) => f.name !== b[i]!.name)) return undefined;
  const changed = a.flatMap((f, i) => (f.content === b[i]!.content ? [] : [i]));
  if (changed.length !== 1) return changed.length ? undefined : null;
  const f = changed[0]!, x = a[f]!.content, y = b[f]!.content, most = Math.min(x.length, y.length);
  let s = 0, e = 0;
  while (s < most && x[s] === y[s]) s++;
  while (e < most - s && x[x.length - 1 - e] === y[y.length - 1 - e]) e++;
  return { f, s, d: x.length - e - s, i: y.slice(s, y.length - e) };
}
export const applyPatch = (files: LabFile[], p: Patch) => files.map((x, i) => (i === p.f ? { name: x.name, content: x.content.slice(0, p.s) + p.i + x.content.slice(p.s + p.d) } : x));

/** `rev` is the writer's own clock, so their code is put in order the same way whichever road it came by. */
export interface Version { at: number; rev?: number }
/** The server's copy is slower than the direct one, so an older version must not undo a newer. A much later save wins anyway: the writer may have moved to a device whose clock is behind. */
export const newer = (next: Version, old: Version | undefined) => !old || (next.rev && old.rev ? next.rev > old.rev || next.at - old.at > 10_000 : next.at >= old.at);

/** What goes between browsers. `nudge` means "something in the class changed, look again". */
export type Wire = { t: "code"; key: string; rev: number; files: LabFile[]; out: string } | { t: "patch"; key: string; rev: number; from: number; p: Patch } | { t: "need" } | { t: "nudge" };
/** An introduction passed through the server: the teacher's tab says it is here, a student's tab offers, the teacher's answers. `from`, `name` and `staff` are set by the server. */
export interface Signal { from: string; to: string; kind: "host" | "offer" | "answer"; sdp: string; at: number; /** Which offer this answers, so a late answer to an old try is never used for a new one. */ re?: string; name?: string; staff?: boolean }

interface Showing { live: boolean; id?: string; title?: string; host?: string; direct?: boolean; lab?: { key: string } | null; messages?: { id: string }[]; activities?: { id: string; open: boolean }[]; roll?: { key: string; open: boolean } | null }
/**
 * What students see of the class, as one short text. When it changes on the teacher's screen, that screen tells the students' browsers
 * to look again. Votes on an open question and who has arrived are left out, or every vote would send the whole class to the server.
 */
export const classSign = (d: Showing) => !d.live ? "" : JSON.stringify([d.id, d.title, d.host, d.direct, d.lab, d.messages?.map((m) => m.id), d.activities?.map((a) => (a.open ? a.id : a)), d.roll && [d.roll.key, d.roll.open]]);

const text = (x: unknown, most: number): x is string => typeof x === "string" && x.length <= most, whole = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0;
/**
 * What another browser sent, or null when it isn't something ours would send. These messages never pass our server,
 * so a changed browser could put anything in them, and the teacher's screen must not break on it. The limits are the server's own.
 */
export function readWire(raw: unknown): Wire | null {
  if (!text(raw, 400_000)) return null;
  let w: Wire & Record<string, unknown>; try { w = JSON.parse(raw) as typeof w; } catch { return null; }
  if (!w || typeof w !== "object") return null;
  if (w.t === "need" || w.t === "nudge") return { t: w.t };
  if (!text(w.key, 40) || !whole(w.rev)) return null;
  if (w.t === "patch") return whole(w.from) && w.p && whole(w.p.f) && whole(w.p.s) && whole(w.p.d) && text(w.p.i, 200_000) ? w : null;
  if (w.t !== "code" || !text(w.out, 8000) || !Array.isArray(w.files) || !w.files.length || w.files.length > 20) return null;
  if (!w.files.every((f: Partial<LabFile> | null) => f && text(f.name, 100) && text(f.content, 200_000)) || w.files.reduce((n, f) => n + f.content.length, 0) > 200_000) return null;
  return { t: "code", key: w.key, rev: w.rev, out: w.out, files: w.files.map(({ name, content }) => ({ name, content })) };
}
