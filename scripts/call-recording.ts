import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { VOICES } from "@/lib/career";

/**
 * Makes a recording for Class Timing with Cartesia: npm run calls:record
 * Nothing plays it yet. Only a Class Off rings today, with docs/calls/classes-closed-today.mp3, which was made by hand.
 */
const DIR = "docs/calls", FILE = `${DIR}/class-timing-call.mp3`, { id: voice, language } = VOICES.krishna;
const WORDS = "Hello! This is Code Citadel, from The Prime Step. There is an update about your class timing. Please check the app for more information. Thank you.";
const keys = [process.env.CARTESIA_API_KEY, process.env.CARTESIA_API_KEY_BACKUP].flatMap((v) => (v ?? "").split(",")).map((k) => k.trim()).filter(Boolean);
async function make() {
  if (!keys.length) throw new Error("Put CARTESIA_API_KEY in .env.local first.");
  let why = "";
  for (const key of keys) {
    const r = await fetch("https://api.cartesia.ai/tts/bytes", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Cartesia-Version": "2026-08-14", "Content-Type": "application/json" }, body: JSON.stringify({ model_id: "sonic-3.6", transcript: WORDS, voice, language, normalization: "en-IN", output_format: { container: "mp3", sample_rate: 44100, bit_rate: 128000 } }) });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    why = r.status === 402 ? "This Cartesia account has no credits left. Run this again when it has." : `Cartesia said ${r.status}: ${(await r.text()).slice(0, 200)}`;
  }
  throw new Error(why);
}
if (existsSync(FILE)) console.log(`It is made already: ${FILE}. Delete it first if you want another.`);
else make().then((audio) => { mkdirSync(DIR, { recursive: true }); writeFileSync(FILE, audio); console.log(`Ready: ${FILE}. Keep it for when Class Timing gets calls. Don't put its File ID in FAST2SMS_VOICE_FILE: that one is for Class Off.`); }, (e: Error) => { console.error(e.message); process.exitCode = 1; });
