import { spawnSync } from "node:child_process";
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

/**
 * Aethria's own voice, for recordings that are made on our laptop and kept as files: "Tara" from the ElevenLabs library, a young
 * actress whose Indian English and Hindi are both checked by them. Of the eleven best known voices of this kind hers is among
 * the brightest and liveliest. Library voices need a paid plan there, and so does using a recording on our website.
 * ELEVENLABS_API_KEY belongs in .env.local only. The website never calls ElevenLabs, so the key has no place on the server.
 */
export const AETHRIA = { id: "P7vsEyTOpZ6YUTulin8m", model: "eleven_v4", settings: { stability: 0.5, similarity_boost: 0.8, speed: 0.96 } };
type Timed = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
export interface Take { audio: Buffer; /** When each letter is said, in seconds. */ letters: string; from: number[]; to: number[] }

/** `how` is a stage direction in square brackets, such as [softly]. It isn't said. */
export async function perform(words: string, how = "", voice = AETHRIA): Promise<Take> {
  const key = process.env.ELEVENLABS_API_KEY?.trim(); if (!key) throw new Error("Put ELEVENLABS_API_KEY in .env.local first.");
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.id}/with-timestamps?output_format=mp3_44100_128`, { method: "POST", headers: { "xi-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ text: `${how} ${words}`.trim(), model_id: voice.model, voice_settings: voice.settings }) });
  if (!r.ok) {
    const said = await r.text();
    if (said.includes("missing_permissions")) throw new Error("This ElevenLabs key isn't allowed to speak. On elevenlabs.io, open Developers, API Keys, edit the key and set Text to Speech to Access.");
    if (r.status === 402) throw new Error("This ElevenLabs account is on the free plan, which can't use library voices. Starter or any other paid plan can.");
    throw new Error(`ElevenLabs said ${r.status}: ${said.slice(0, 300)}`);
  }
  const { audio_base64, alignment: a } = (await r.json()) as { audio_base64: string; alignment: Timed };
  return { audio: Buffer.from(audio_base64, "base64"), letters: a.characters.join(""), from: a.character_start_times_seconds, to: a.character_end_times_seconds };
}

/** Where one recording of `parts`, said one after the other, has to be cut: each part with the breath that follows it. */
export function cuts({ letters, from, to }: Pick<Take, "letters" | "from" | "to">, parts: string[]): [start: number, end: number][] {
  let seek = 0; const spans = parts.map((part) => { const i = letters.indexOf(part, seek); if (i < 0) throw new Error(`The recording doesn't contain: ${part}`); seek = i + part.length; return [from[i]!, to[seek - 1]!] as const; });
  return spans.map(([a, b], n) => { const before = spans[n - 1]?.[1], after = spans[n + 1]?.[0]; return [Math.max(0, before === undefined ? a - 0.05 : Math.max(before, a - 0.05)), after === undefined ? b + 0.35 : Math.max(b, after - 0.05)]; });
}

const ffmpeg = (args: string[], input: Buffer) => { const p = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", "pipe:0", ...args], { input, maxBuffer: 1 << 28 }); if (p.error) throw new Error("This needs ffmpeg: brew install ffmpeg"); if (p.status) throw new Error(p.stderr.toString().slice(-400)); return p; };
/** All her recordings are equally loud, so none of them makes anybody jump. */
const LOUD = -17;
export const loudness = (audio: Buffer) => Number(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s+-?[\d.]+ LUFS)/.exec(ffmpeg(["-af", "ebur128", "-f", "null", "-"], audio).stderr.toString())?.[1]);
/** Cuts one piece out, sets how loud it is, and makes it small: one channel is enough for a voice. */
export const press = (audio: Buffer, [start, end]: [number, number], was: number) =>
  ffmpeg(["-af", `atrim=${start.toFixed(3)}:${end.toFixed(3)},asetpts=PTS-STARTPTS,volume=${(LOUD - was).toFixed(2)}dB,alimiter=limit=0.9:level=disabled,afade=t=in:d=0.015,areverse,afade=t=in:d=0.04,areverse`, "-ac", "1", "-ar", "44100", "-b:a", "80k", "-map_metadata", "-1", "-f", "mp3", "pipe:1"], audio).stdout;
