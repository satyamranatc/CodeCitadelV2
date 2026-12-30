import "server-only";
import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { dayKey } from "./format";
import { Deed, Fault } from "./models";

/** What The Architect can look back at: which staff member did what, and what failed. Writing it down never stops the work itself. */
export async function deed(by: { id: string; name: string }, did: string) {
  await Deed.create({ by: by.id, name: by.name, did: did.slice(0, 300), at: new Date() }).catch((err) => console.error("[deed]", err));
}

/** The name these are kept under. */
export const REFUSED = "refused";
const EVERY_MS = 10_000, told = new Map<string, number>();
/** Counts a failure. A fault that comes a thousand times is one row, and one server writes it at most once every ten seconds. */
export async function fault(place: string, err: unknown, reference?: string) {
  console.error(`[${place}]`, err);
  // Somebody closed the page while it was still arriving. Nothing broke.
  if (err instanceof Error && /destination stream (errored|closed)|^aborted$/i.test(err.message)) return;
  // With the database itself down, the line above still reaches the host's own log.
  if (mongoose.connection.readyState !== 1) return;
  const message = (err instanceof Error ? `${err.name}: ${err.message}` : String(err)).replace(/\b[a-f\d]{24}\b/gi, "ID").replace(/[^\s@]+@[^\s@]+/g, "EMAIL").slice(0, 300);
  const id = reference || createHash("sha256").update(place + message).digest("hex").slice(0, 10), now = Date.now();
  if (now - (told.get(id) ?? 0) < EVERY_MS) return;
  if (told.size > 500) told.clear();
  told.set(id, now);
  await Fault.updateOne({ _id: id }, { $set: { place, message, last: new Date(now) }, $inc: { count: 1 }, $setOnInsert: { first: new Date(now) } }, { upsert: true }).catch((e) => console.error("[fault]", e));
}

const waiting = new Map<string, { n: number; at: number }>();
/** Counts what somebody tried without being allowed to. One row for each kind and day, and one server writes it at most once every ten seconds. */
export async function refused(tried?: string) {
  if (!tried || mongoose.connection.readyState !== 1) return;
  const now = Date.now(), w = waiting.get(tried) ?? { n: 0, at: 0 }; w.n++;
  if (waiting.size > 500) waiting.clear();
  waiting.set(tried, w);
  if (now - w.at < EVERY_MS) return;
  const n = w.n, day = dayKey(new Date(now)), id = createHash("sha256").update(day + tried).digest("hex").slice(0, 10); w.n = 0; w.at = now;
  await Fault.updateOne({ _id: id }, { $set: { place: REFUSED, message: tried, last: new Date(now) }, $inc: { count: n }, $setOnInsert: { first: new Date(now) } }, { upsert: true }).catch((e) => console.error("[refused]", e));
}
