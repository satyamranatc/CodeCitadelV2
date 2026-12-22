import "server-only";
import type { Signal } from "@/lib/live-sync";
import { LiveSession, LiveSignal } from "@/lib/models";
import type { AnyId } from "@/lib/types";

/**
 * Introductions between browsers, so a class on one network sends its code directly instead of through here.
 * One small document per pair of tabs. `_id` starts with the session's, so they are found, and removed when it ends, without an index.
 */
const of = (session: AnyId) => ({ $gte: `${session}:`, $lt: `${session};` });
export async function saveSignal(session: AnyId, s: Signal) {
  await LiveSignal.updateOne({ _id: `${session}:${s.to}:${s.from}` }, { $set: { ...s, at: new Date(s.at) } }, { upsert: true });
  // Not a change to the class itself, so `updatedAt`, which makes every screen reload, stays as it is.
  await LiveSession.updateOne({ _id: session }, { $set: { signalAt: new Date(s.at) } }, { timestamps: false });
}
export const signalsSince = async (session: AnyId, since: number): Promise<Signal[]> =>
  (await LiveSignal.find({ _id: of(session), at: { $gt: new Date(since) } }).sort({ at: 1 }).limit(500).lean<(Omit<Signal, "at"> & { at: Date })[]>()).map(({ from, to, kind, sdp, at, name, staff }) => ({ from, to, kind, sdp, at: +at, ...(name && { name }), ...(staff && { staff }) }));
export const clearSignals = (session: AnyId) => LiveSignal.deleteMany({ _id: of(session) });
