/**
 * Keeps a copy of the database on this computer, or puts one back into a local database to look at it.
 *
 *   npm run db:backup                    reads the database in .env.local and writes one file into backups/
 *   npm run db:restore -- FILE LOCAL_URI fills an empty local database from such a file
 *
 * It only ever reads the real database. A copy holds names, emails and marks, so it stays on this computer: git ignores the folder.
 * What is meant to disappear by itself isn't copied: private messages and their photos, sign-ins of the phone app, and counters.
 */
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, renameSync, statSync } from "node:fs";
import { createInterface } from "node:readline";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import mongoose from "mongoose";

const { EJSON } = mongoose.mongo.BSON, FOLDER = "backups", OLD_DAYS = 7;
export const LEFT_OUT = new Set(["communitychats", "communitychatmessages", "communitychatphotos", "communitychatreports", "appsessions", "appdevices", "appbrowsers", "ratelimits", "presence", "practiceonline", "aianswers"]);
export const LOCAL = /^mongodb:\/\/(localhost|127\.0\.0\.1)[:/]/;

export async function backup(uri: string, folder = FOLDER) {
  const db = (await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 10_000 }).asPromise()), counts: Record<string, number> = {};
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const file = `${folder}/codecitadel-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-")}.jsonl.gz`, half = `${file}.part`;
  try {
    const names = (await db.db!.listCollections({ type: "collection" }).toArray()).map((c) => c.name).filter((n) => !LEFT_OUT.has(n) && !n.startsWith("system.")).sort();
    async function* lines() {
      for (const name of names) { counts[name] = 0; for await (const doc of db.db!.collection(name).find({}, { batchSize: 200 })) { counts[name]!++; yield `${JSON.stringify([name, EJSON.serialize(doc, { relaxed: false })])}\n`; } }
      yield `${JSON.stringify(["", counts])}\n`; // the last line says how many there should be, so half a file is noticed
    }
    // Written under another name first, so a copy that stopped halfway never looks like a whole one.
    await pipeline(lines(), createGzip(), createWriteStream(half, { mode: 0o600 }));
    renameSync(half, file);
    return { file, counts };
  } finally { await db.close(); }
}
/** Reads a copy through once and hands on each document. Throws when it isn't whole. */
export async function readCopy(file: string, each: (name: string, doc: object) => Promise<void> | void) {
  const got: Record<string, number> = {}; let said: Record<string, number> | null = null;
  for await (const line of createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity })) {
    const [name, doc] = JSON.parse(line) as [string, object];
    if (!name) { said = doc as Record<string, number>; continue; }
    got[name] = (got[name] ?? 0) + 1; await each(name, doc);
  }
  if (!said || Object.entries(said).some(([n, c]) => (got[n] ?? 0) !== c)) throw new Error("This copy isn't whole. Make a new one.");
  return got;
}
export async function restore(file: string, uri: string) {
  if (!LOCAL.test(uri)) throw new Error("A copy only goes into a database on this computer, such as mongodb://127.0.0.1:27017/codecitadel_look");
  const db = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 10_000 }).asPromise();
  try {
    if ((await db.db!.listCollections().toArray()).length) throw new Error("That database isn't empty. Choose a new name for it.");
    const waiting = new Map<string, object[]>(), flush = async (name: string) => { const docs = waiting.get(name); if (docs?.length) await db.db!.collection(name).insertMany(docs, { ordered: false }); waiting.set(name, []); };
    const got = await readCopy(file, async (name, doc) => { const l = waiting.get(name) ?? []; waiting.set(name, l); l.push(EJSON.deserialize(doc) as object); if (l.length >= 500) await flush(name); });
    for (const name of waiting.keys()) await flush(name);
    return got;
  } finally { await db.close(); }
}

const total = (c: Record<string, number>) => Object.values(c).reduce((a, b) => a + b, 0).toLocaleString("en-IN");
async function main([what, file, uri]: string[]) {
  if (what === "restore") {
    if (!file || !uri || !existsSync(file)) throw new Error("Say which copy and which local database: npm run db:restore -- backups/FILE mongodb://127.0.0.1:27017/codecitadel_look");
    console.log(`Put back ${total(await restore(file, uri))} documents. Open it to see that everything is there.`); return;
  }
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  const { file: made, counts } = await backup(process.env.MONGODB_URI);
  await readCopy(made, () => {}); // read back once, because a copy nobody can open is no copy
  console.log(`Copied ${total(counts)} documents from ${Object.keys(counts).length} collections into ${made} (${(statSync(made).size / 1e6).toFixed(1)} MB).`);
  const old = readdirSync(FOLDER).filter((f) => f.endsWith(".jsonl.gz")).length;
  console.log(`You have ${old} ${old === 1 ? "copy" : "copies"}. Make one every ${OLD_DAYS} days, and keep one on another disk too.`);
}
if (process.argv[1]?.endsWith("backup.ts")) main(process.argv.slice(2)).then(() => process.exit(0), (err: Error) => { console.error(err.message); process.exit(1); });
