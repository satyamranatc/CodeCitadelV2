import "server-only";
import { isVideoTab } from "@/lib/live-direct";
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
  // Counted, because two saved together can finish in the other order, and the time alone would then hide one of them.
  await LiveSession.updateOne({ _id: session }, { $max: { signalAt: new Date(s.at) }, $inc: { signals: 1 } }, { timestamps: false });
}
type Saved = Omit<Signal, "at"> & { at: Date };
const plain = ({ from, to, kind, sdp, at, re, name, staff }: Saved): Signal => ({ from, to, kind, sdp, at: +at, ...(re && { re }), ...(name && { name }), ...(staff && { staff }) });
export const signalsSince = async (session: AnyId, since: number): Promise<Signal[]> => (await LiveSignal.find({ _id: of(session), at: { $gt: new Date(since) } }).sort({ at: 1 }).limit(500).lean<Saved[]>()).map(plain);
/** For a video tab whose stream has gone quiet: whose screen is the teacher's now, and what was sent to this tab a moment ago. */
export async function signalsFor(session: AnyId, me: string, recent = 30_000): Promise<Signal[]> {
  const to = (who: string) => ({ $gte: `${session}:${who}:`, $lt: `${session}:${who};` });
  const [hosts, mine] = await Promise.all([LiveSignal.find({ _id: to("*") }).sort({ at: -1 }).limit(50).lean<Saved[]>(), LiveSignal.find({ _id: to(me), at: { $gt: new Date(Date.now() - recent) } }).sort({ at: 1 }).limit(100).lean<Saved[]>()]);
  const host = hosts.find((s) => s.from !== me && isVideoTab(s.from));
  return [...(host ? [host] : []), ...mine].map(plain);
}
export const clearSignals = (session: AnyId) => LiveSignal.deleteMany({ _id: of(session) });
