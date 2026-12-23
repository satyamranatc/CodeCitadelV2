/** Cuts the screenshots of a subject's notes out of the raw ones: `npx tsx scripts/notes/shots.ts excel <folder> [<folder>]`. shots.json says which raw picture and which part, as [part of the file's name, x, y, width, height]. The top bar with the account never gets in. */
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import sharp from "sharp";

const [subject = "", ...from] = process.argv.slice(2), out = `public/notes/${subject}`, raw = from.flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`));
const shots = JSON.parse(readFileSync(`scripts/notes/${subject}/shots.json`, "utf8")) as Record<string, [string, number, number, number, number]>;
async function main() {
  mkdirSync(out, { recursive: true });
  for (const [name, [id, left, top, width, height]] of Object.entries(shots)) {
    const file = raw.find((f) => f.includes(id));
    if (!file) throw new Error(`${name}: no raw picture called ${id}`);
    if (top < 56) throw new Error(`${name}: starts in the bar with the account`);
    await sharp(file).extract({ left, top, width, height }).webp({ quality: 82 }).toFile(`${out}/${name}.webp`);
  }
  console.log(`${Object.keys(shots).length} pictures`);
}
void main();
