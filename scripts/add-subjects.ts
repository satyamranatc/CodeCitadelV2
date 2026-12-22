/**
 * Adds the subjects in data/more-subjects.txt that the database doesn't have yet, as The Architect, and gives topics to the old
 * subjects in data/fill-subjects.txt that have none at all. It never replaces or removes anything. Without --write it only says what it would do.
 */
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { ARCHITECT_EMAIL } from "@/lib/admins";
import { Subject, User } from "@/lib/models";
import { gaps, readSubjects } from "./subjects-text";

const read = (file: string) => readSubjects(readFileSync(new URL(`./data/${file}`, import.meta.url), "utf8"));
const all = read("more-subjects.txt"), write = process.argv.includes("--write");
await mongoose.connect(process.env.MONGODB_URI!);
const admin = await User.findOne({ email: ARCHITECT_EMAIL }).select("_id name").lean();
if (!admin) throw new Error("The Architect has no account in this database yet.");
const there = new Set((await Subject.find().select("name").lean()).map((s) => s.name.trim().toLowerCase()));
for (const s of all) {
  const topics = s.modules.reduce((n, m) => n + m.roadmapSteps.length, 0);
  if (there.has(s.name.toLowerCase())) { console.log(`There already: ${s.name}`); continue; }
  if (write) await Subject.create({ ...s, class: "Syllabus Path", createdBy: admin._id } as object);
  console.log(`${write ? "Added" : "Would add"}: ${s.name}, ${s.modules.length} modules, ${topics} topics, ${s.assignments.length} assignment`);
}
for (const t of read("fill-subjects.txt")) {
  const old = await Subject.findOne({ name: t.name }).lean(), add = old && gaps(old, t);
  if (!add) { console.log(`${old ? "Has topics already" : "Not here"}: ${t.name}`); continue; }
  // Saved only if nobody has written a topic since it was read.
  const n = write ? (await Subject.updateOne({ _id: old._id, "modules.roadmapSteps.0": { $exists: false } }, { $set: add as object })).modifiedCount : 1;
  console.log(`${!n ? "Changed meanwhile, left alone" : write ? "Filled" : "Would fill"}: ${t.name}, ${old.modules?.length ?? 0} modules before, ${add.modules.length} after, ${add.modules.reduce((n, m) => n + (m.roadmapSteps?.length ?? 0), 0)} topics${add.assignments ? `, ${add.assignments.length} assignments` : ""}`);
}
console.log(`${there.size} subjects before, ${await Subject.countDocuments()} now, in "${mongoose.connection.name}".`);
await mongoose.disconnect();
