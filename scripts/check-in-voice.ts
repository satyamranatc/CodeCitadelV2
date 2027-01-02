import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { SPOKEN, voiceOf } from "@/lib/check-in";
import { TOLD } from "@/lib/landing-words";
import { cuts, loudness, perform, press, record } from "./record";

/**
 * Records everything Aethria says out loud that is known beforehand: npm run voice:record
 * It is done once and kept in public/voice, so it costs nothing however many people hear it. Only missing recordings are made.
 * To give something else her voice, put its words in one of the two lists and play `voiceOf(words)`.
 */
const save = (line: string, audio: Buffer) => { const file = `public${voiceOf(line)}`; mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, audio); console.log(`Ready: ${file}, ${Math.round(audio.length / 1024)} KB`); };
const made = (line: string) => existsSync(`public${voiceOf(line)}`);

/** What she says in a live class, in the voice she talks with there. */
async function forClass() {
  for (const line of SPOKEN) if (!made(line)) save(line, await record(line, "kavita"));
}

/** How each text of the landing page is to be said, in the order of `TOLD`. */
const HOW = ["[softly, smiling]", "[warmly]", "[warmly, a little brighter]", "[cheerfully]", "[cheerfully]", "[encouraging, smiling]", "[proudly, smiling]"];
/** The landing page. Title and text are said in one go, so that they sound like one thought, and then cut in two. */
async function forLanding() {
  for (const [n, words] of TOLD.entries()) {
    if (words.every(made)) continue;
    const parts = words.map((w) => w.replaceAll("CodeCitadel", "Code Citadel")), take = await perform(parts.map((p) => (/[.!?]$/.test(p) ? p : `${p}.`)).join(" "), HOW[n]), was = loudness(take.audio);
    cuts(take, parts).forEach((cut, i) => save(words[i]!, press(take.audio, cut, was)));
  }
}

async function make() {
  // One voice may be out of credits while the other is not.
  for (const part of [forLanding, forClass]) await part().catch((e: Error) => { console.error(e.message); process.exitCode = 1; });
  if (!process.exitCode) console.log("Everything she says is recorded. Delete a file in public/voice and run this again for another take.");
}
void make();
