import "server-only";
import { headers } from "next/headers";
import { SlowDown } from "./action";
import { RateLimit } from "./models";

/** Fixed-window limiter stored in Mongo, because serverless instances don't share memory. */
export async function rateLimit(name: string, key: string, max: number, windowSec: number) {
  const slot = Math.floor(Date.now() / (windowSec * 1000));
  const row = await RateLimit.findOneAndUpdate(
    { _id: `${name}:${key}:${slot}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 2) * windowSec * 1000) } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  if ((row?.count ?? 0) > max) throw new SlowDown("Too many tries in a short time. Wait a few minutes and try again.", Math.ceil((slot + 1) * windowSec - Date.now() / 1000));
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}
