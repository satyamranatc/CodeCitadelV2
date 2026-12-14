/**
 * Puts students' saved names right: no email, emoji, numbers or capitals. Shows what it would do; add --save to do it.
 * The old names go into a file first, which git ignores. Run: npx tsx --env-file=.env.local scripts/clean-names.ts
 */
import { writeFileSync } from "node:fs";
import mongoose from "mongoose";
import { nameProblem, tidyName } from "../src/lib/person-name";

async function main() {
  const uri = process.env.MONGODB_URI, save = process.argv.includes("--save");
  if (!uri) throw new Error("MONGODB_URI is missing.");
  await mongoose.connect(uri);
  const users = mongoose.connection.db!.collection("users");
  const all = await users.find({ role: { $in: ["student", null] } }).project({ name: 1 }).toArray();
  const wrong = all.map((u) => ({ _id: u._id, from: String(u.name ?? ""), to: tidyName(String(u.name ?? "")) })).filter((u) => u.from !== u.to);
  wrong.forEach((u) => console.log(`${u.from}  ->  ${u.to}`));
  console.log(`${all.length} students, ${wrong.length} to change, ${all.filter((u) => nameProblem(tidyName(String(u.name ?? "")))).length} will be asked for their full name`);
  if (save && wrong.length) {
    const file = `.names-before-${Date.now()}.json`;
    writeFileSync(file, JSON.stringify(wrong), { mode: 0o600 });
    const r = await users.bulkWrite(wrong.map((u) => ({ updateOne: { filter: { _id: u._id, name: u.from }, update: { $set: { name: u.to } } } })));
    console.log(`Changed ${r.modifiedCount}. Old names are in ${file}`);
  }
  await mongoose.disconnect();
}
void main();
