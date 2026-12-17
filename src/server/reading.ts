import "server-only";
import { dayKey } from "@/lib/format";
import { ReadDay } from "@/lib/models";
import type { ReadDayDoc } from "@/lib/types";

/** Half a minute on a page is reading it. Less is looking for something else. */
const READ = 30;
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
  return { days: rows.map((r) => ({ day: r._id.slice(-10), seconds: r.seconds, pages: Object.keys(r.pages ?? {}).length })), pages: Object.values(pages).filter((s) => s >= READ).length };
}
/** For many people at once: the chapters each one has read, the ones only opened, and when they last read. */
export async function readingBy(users: string[]) {
  const rows = users.length ? await ReadDay.find({ $or: users.map((u) => ({ _id: { $gte: `${u}:`, $lt: `${u};` } })) }).select("pages at").lean<ReadDayDoc[]>() : [];
  return new Map([...Map.groupBy(rows, (r) => r._id.slice(0, -11))].map(([id, own]) => {
    const time = new Map<string, number>();
    for (const r of own) for (const [k, v] of Object.entries(r.pages ?? {})) time.set(k, (time.get(k) ?? 0) + v);
    const done = new Set([...time].flatMap(([k, v]) => (v >= READ ? k : [])));
    return [id, { done, tried: new Set([...time.keys()].filter((k) => !done.has(k))), at: Math.max(...own.map((r) => +new Date(r.at))) }] as const;
  }));
}
