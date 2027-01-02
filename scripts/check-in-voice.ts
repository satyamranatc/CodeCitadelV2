import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { SPOKEN, voiceOf } from "@/lib/check-in";
import { TOLD } from "@/lib/landing-words";
import { press, record } from "./record";

/**
 * Records everything Aethria says out loud that is known beforehand, in the voice she has everywhere else: npm run voice:record
 * It is done once and kept in public/voice, so it costs nothing however many people hear it. Only missing recordings are made:
 * delete a file first if you want another take. To give something else her voice, add its words here and play `voiceOf(words)`.
 */
const made = (line: string) => existsSync(`public${voiceOf(line)}`);
const save = (line: string, audio: Buffer) => { const file = `public${voiceOf(line)}`; mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, audio); console.log(`Ready: ${file}, ${Math.round(audio.length / 1024)} KB`); };

async function make() {
  for (const line of SPOKEN) if (!made(line)) save(line, await record(line, "kavita"));
  // The landing page is read slowly and kindly, with a breath between a title and what follows it.
  for (const words of TOLD) for (const [part, line] of words.entries()) if (!made(line)) {
    const said = line.replaceAll("CodeCitadel", "Code Citadel").replace(/(?<=[.!?]) /g, ' <break time="350ms"/> '); save(line, press(await record(/[.!?]$/.test(said) ? said : `${said}.`, "kavita", { speed: 0.94, emotion: "content" }), part ? 0 : 0.3));
  }
  console.log("Everything she says is recorded.");
}
make().catch((e: Error) => { console.error(e.message); process.exitCode = 1; });
