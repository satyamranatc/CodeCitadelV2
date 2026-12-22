import "server-only";
import { createHash } from "node:crypto";
import { connectDb } from "@/lib/db";
import { dayKey } from "@/lib/format";
import { AiAnswer, AiUse, News } from "@/lib/models";

/** The markers around a student's words are new every time, so they are left out. The same work then has the same key. */
export const keyOf = (job: string, system: string, prompt: string) => createHash("sha256").update(`${job}\n${system}\n${prompt}`.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "")).digest("hex");
const quiet = <T>(p: Promise<T>) => p.catch((err: unknown) => { console.warn("[ai memory]", err instanceof Error ? err.message : err); return null; });

/** An answer given before for exactly the same work. Whose work it was isn't kept, only the answer. */
export const recall = (key: string) => quiet((async () => { await connectDb(); return (await AiAnswer.findOne({ _id: key, until: { $gt: new Date() } }).lean())?.value ?? null; })());
export const remember = (key: string, value: unknown, days: number) => quiet((async () => { await connectDb(); await AiAnswer.updateOne({ _id: key }, { $set: { value, until: new Date(Date.now() + days * 86_400_000) } }, { upsert: true }); })());

export interface Spent { calls?: number; saved?: number; input?: number; cached?: number; output?: number }
/** One line a day for each kind of work, so The Architect can see where the free limit goes. */
export const count = (job: string, spent: Spent) => quiet((async () => { await connectDb(); const day = dayKey(new Date()); await AiUse.updateOne({ _id: `${day}:${job}` }, { $set: { day, job }, $inc: { calls: 0, saved: 0, input: 0, cached: 0, output: 0, ...spent } }, { upsert: true }); })());
/** Old answers, old counts and old news. Runs once a day. */
export const forgetOld = () => quiet(Promise.all([AiAnswer.deleteMany({ until: { $lt: new Date() } }), AiUse.deleteMany({ day: { $lt: dayKey(new Date(Date.now() - 60 * 86_400_000)) } }), News.deleteMany({ found: { $lt: new Date(Date.now() - 90 * 86_400_000) } })]));
