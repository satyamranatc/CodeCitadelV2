import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { SPOKEN, voiceOf } from "@/lib/check-in";
import { record } from "./record";

/**
 * Records what Aethria says in a live class, in the voice she has everywhere else: npm run voice:record
 * It is done once and kept in public/voice, so a class costs nothing however many students are in it. Only missing recordings are made.
 */
async function make() {
  for (const line of SPOKEN) {
    const file = `public${voiceOf(line)}`;
    if (existsSync(file)) { console.log(`It is made already: ${file}. Delete it first if you want another.`); continue; }
    const audio = await record(line, "kavita");
    mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, audio); console.log(`Ready: ${file}, ${Math.round(audio.length / 1024)} KB`);
  }
}
make().catch((e: Error) => { console.error(e.message); process.exitCode = 1; });
