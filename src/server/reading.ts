import "server-only";
import { dayKey } from "@/lib/format";
import { ReadDay } from "@/lib/models";
import type { ReadDayDoc } from "@/lib/types";

/** Never counts more time than has really passed since the last report, so a second tab can't add any. */
export async function addReading(user: string, page: string, seconds: number) {
  const n = (f: string) => ({ $ifNull: [`$${f}`, 0] }), passed = { $cond: [{ $ifNull: ["$at", false] }, { $add: [{ $divide: [{ $subtract: ["$$NOW", "$at"] }, 1000] }, 3] }, 60] };
  await ReadDay.updateOne({ _id: `${user}:${dayKey(new Date())}` }, [
    { $set: { add: { $floor: { $max: [0, { $min: [seconds, passed] }] } } } },
    { $set: { seconds: { $add: [n("seconds"), "$add"] }, pages: { $mergeObjects: ["$pages", { [page]: { $add: [n(`pages.${page}`), "$add"] } }] }, at: "$$NOW" } },
    { $unset: "add" },
  ], { upsert: true, updatePipeline: true });
}
export async function readingOf(user: string) {
  const rows = await ReadDay.find({ _id: { $gte: `${user}:`, $lt: `${user};` } }).lean<ReadDayDoc[]>(), pages: Record<string, number> = {};
  for (const r of rows) for (const [k, v] of Object.entries(r.pages ?? {})) pages[k] = (pages[k] ?? 0) + v;
  // Half a minute on a page is reading it. Less is looking for something else.
  return { days: rows.map((r) => ({ day: r._id.slice(-10), seconds: r.seconds, pages: Object.keys(r.pages ?? {}).length })), pages: Object.values(pages).filter((s) => s >= 30).length };
}
