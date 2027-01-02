import { spawnSync } from "node:child_process";
import { VOICES, type Voice } from "@/lib/career";

const keys = [process.env.CARTESIA_API_KEY, process.env.CARTESIA_API_KEY_BACKUP].flatMap((v) => (v ?? "").split(",")).map((k) => k.trim()).filter(Boolean);
/** One recording from Cartesia, for the scripts that make a sound once and keep the file. The site itself uses `speak` in src/server/career/speech.ts. */
export async function record(words: string, voice: Voice, /** Without it the voice decides from the words. */ manner?: { speed?: number; emotion?: string }) {
  if (!keys.length) throw new Error("Put CARTESIA_API_KEY in .env.local first.");
  const { id, language } = VOICES[voice]; let why = "";
  for (const key of keys) {
    const r = await fetch("https://api.cartesia.ai/tts/bytes", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Cartesia-Version": "2026-08-14", "Content-Type": "application/json" }, body: JSON.stringify({ model_id: "sonic-3.6", transcript: words, voice: id, language, normalization: "en-IN", ...(manner && { generation_config: manner }), output_format: { container: "mp3", sample_rate: 44100, bit_rate: 128000 } }) });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    why = r.status === 402 ? "This Cartesia account has no credits left. Run this again when it has." : `Cartesia said ${r.status}: ${(await r.text()).slice(0, 200)}`;
  }
  throw new Error(why);
}

const ffmpeg = (args: string[], input: Buffer) => { const p = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", "pipe:0", ...args], { input, maxBuffer: 1 << 28 }); if (p.error) throw new Error("This needs ffmpeg: brew install ffmpeg"); if (p.status) throw new Error(p.stderr.toString().slice(-400)); return p; };
/** In LUFS: closer to 0 is louder. */
export const loudness = (audio: Buffer) => Number(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s+-?[\d.]+ LUFS)/.exec(ffmpeg(["-af", "ebur128", "-f", "null", "-"], audio).stderr.toString())?.[1]);
/** Takes off the silence at both ends, puts `rest` seconds of it at the end, and makes every recording equally loud, so that none of them makes anybody jump. One channel is enough for a voice. */
export function press(audio: Buffer, rest: number, loud = -17) {
  const quiet = (keep: number) => `silenceremove=start_periods=1:start_threshold=-50dB:start_silence=${keep}`;
  return ffmpeg(["-af", `${quiet(0.04)},areverse,${quiet(0.12)},afade=t=in:d=0.04,areverse,volume=${(loud - loudness(audio)).toFixed(2)}dB,alimiter=limit=0.9:level=disabled,apad=pad_dur=${rest}`, "-ac", "1", "-ar", "44100", "-b:a", "80k", "-map_metadata", "-1", "-f", "mp3", "pipe:1"], audio).stdout;
}
