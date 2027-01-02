import { VOICES, type Voice } from "@/lib/career";

const keys = [process.env.CARTESIA_API_KEY, process.env.CARTESIA_API_KEY_BACKUP].flatMap((v) => (v ?? "").split(",")).map((k) => k.trim()).filter(Boolean);
/** One recording from Cartesia, for the scripts that make a sound once and keep the file. The site itself uses `speak` in src/server/career/speech.ts. */
export async function record(words: string, voice: Voice) {
  if (!keys.length) throw new Error("Put CARTESIA_API_KEY in .env.local first.");
  const { id, language } = VOICES[voice]; let why = "";
  for (const key of keys) {
    const r = await fetch("https://api.cartesia.ai/tts/bytes", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Cartesia-Version": "2026-08-14", "Content-Type": "application/json" }, body: JSON.stringify({ model_id: "sonic-3.6", transcript: words, voice: id, language, normalization: "en-IN", output_format: { container: "mp3", sample_rate: 44100, bit_rate: 128000 } }) });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    why = r.status === 402 ? "This Cartesia account has no credits left. Run this again when it has." : `Cartesia said ${r.status}: ${(await r.text()).slice(0, 200)}`;
  }
  throw new Error(why);
}
