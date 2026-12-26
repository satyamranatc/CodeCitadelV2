import "server-only";
import type { Model } from "mongoose";
import { UserError } from "@/lib/action";

/** In bytes. A normal program has about 2,000, so nobody gets near this by working. */
const MOST = 5_000_000, SMALL = 4_000;
/**
 * The whole institute shares one small database, so one person can't keep more than this in Labs, and as much again in each kind of
 * practice. A small save isn't counted, because counting reads all of their work. Making something shorter always works.
 */
export async function roomFor<D>(all: Model<D>, user: string, _id: string, ...words: string[]) {
  const size = words.reduce((n, w) => n + Buffer.byteLength(w), 0);
  if (size <= SMALL) return;
  const bytes = { $bsonSize: "$$ROOT" }, own = { $eq: ["$_id", _id] };
  const [now] = await all.aggregate<{ own: number; rest: number }>([{ $match: { _id: { $gte: `${user}:`, $lt: `${user};` } } }, { $group: { _id: null, own: { $sum: { $cond: [own, bytes, 0] } }, rest: { $sum: { $cond: [own, 0, bytes] } } } }]);
  if (now && now.rest + size > MOST && size > now.own) throw new UserError("Your saved work is full. Make this shorter, or delete something you no longer need, and it saves again.");
}
