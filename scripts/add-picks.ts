/**
 * Puts a long list of recommendations on one staff member's profile, with a heading. They stay out of the main feed, nobody is
 * notified, and one that is already there is skipped. Shows what it would do; add --save to do it, or --undo --save to take the list back.
 * Run: npx tsx --conditions=react-server --env-file=.env.local scripts/add-picks.ts scripts/data/satyam-library.json <email>
 */
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { Member, Post, User } from "../src/lib/models";
import { cleanLink, LIMIT, linkProblem, PICKS, wordsOf, type PickType } from "../src/lib/picks";
import { roleOf } from "../src/lib/admins";
import { isStaffRole } from "../src/lib/rbac";
import type { UserDoc } from "../src/lib/types";

async function main() {
  const uri = process.env.MONGODB_URI, [file, email] = process.argv.slice(2).filter((a) => !a.startsWith("--")), save = process.argv.includes("--save"), undo = process.argv.includes("--undo");
  if (!uri || !file || !email) throw new Error("Needs MONGODB_URI, a list and an email.");
  const list = JSON.parse(readFileSync(file, "utf8")) as { title: string; about: string; picks: [PickType, string, string, string?][] };
  const picks = list.picks.map(([type, title, why, link = ""]) => {
    const wrong = !PICKS.includes(type) || !title || title.length > LIMIT.title || !why || why.length > LIMIT.why ? "is incomplete or too long" : linkProblem(type, link);
    if (wrong) throw new Error(`${title}: ${wrong}`);
    return { type, title, why, link: cleanLink(link) ?? "" };
  });
  await mongoose.connect(uri);
  const user = await User.findOne({ email }).select("name role email").lean<UserDoc>();
  if (!user || !isStaffRole(roleOf(user))) throw new Error("No staff account has that email.");
  const mine = { author: user._id, kind: "pick" as const }, titles = picks.map((p) => p.title);
  console.log(`Database ${mongoose.connection.name}, profile of ${user.name} (${roleOf(user)})`);
  if (undo) {
    const gone = { ...mine, quiet: true, "pick.title": { $in: titles } };
    console.log(`${await Post.countDocuments(gone)} to remove`);
    if (save) { await Post.deleteMany(gone); await Member.updateOne({ _id: user._id }, { $unset: { picks: 1 } }); console.log("Removed"); }
  } else {
    const have = new Set((await Post.find({ ...mine, "pick.title": { $in: titles } }).select("pick").lean<{ pick: { title: string } }[]>()).map((p) => p.pick.title)), fresh = picks.filter((p) => !have.has(p.title));
    fresh.forEach((p) => console.log(`${p.type}  ${p.title}`));
    console.log(`${fresh.length} to add, ${have.size} already there`);
    if (save) {
      await Member.updateOne({ _id: user._id }, { $set: { picks: { title: list.title, about: list.about } } }, { upsert: true });
      // The newest comes first on the page, so the list goes in from its end.
      if (fresh.length) await Post.insertMany(fresh.toReversed().map((pick) => ({ ...mine, pick, text: wordsOf(pick), quiet: true, checkedAt: new Date() })) as never);
      console.log("Added");
    }
  }
  await mongoose.disconnect();
}
main().catch((e: Error) => { console.error(e.message); process.exit(1); });
