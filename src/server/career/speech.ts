import "server-only";
import { UserError } from "@/lib/action";
import { AiBusy } from "@/lib/ai";
import { VOICES, type Voice } from "@/lib/career";

const EXT: Record<string, string> = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg", "audio/wav": "wav", "audio/mpeg": "mp3" };
const HEARD = ["whisper-large-v3-turbo", "whisper-large-v3"];

/** Turns a spoken answer into text with Whisper on Groq. The recording is passed on and never kept. */
export async function hear(audio: File, hint: string) {
  const type = audio.type.split(";")[0]!.trim(), ext = EXT[type];
  if (!ext) throw new UserError("This browser records in a format we can't read. Type your answer instead.");
  if (audio.size < 1000) throw new UserError("Nothing was recorded. Check your microphone and try again.");
  if (audio.size > 4 * 1024 * 1024) throw new UserError("That recording is too long. Keep answers under three minutes.");
  let busy = false;
  for (const model of HEARD) {
    const form = new FormData();
    form.set("file", new File([audio], `answer.${ext}`, { type })); form.set("model", model); form.set("language", "en"); form.set("response_format", "verbose_json"); form.set("temperature", "0");
    // Names of things it should expect. Whisper copies the style of this text, so it is a plain sentence.
    form.set("prompt", `An interview answer about ${hint}.`.slice(0, 600));
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: form, signal: AbortSignal.timeout(25_000) }).catch(() => null);
    if (!res?.ok) { busy ||= res?.status === 429; console.warn("[hear]", model, res?.status); continue; }
    const r = (await res.json()) as { text?: string; duration?: number; segments?: { text: string; no_speech_prob: number; avg_logprob: number }[] };
    // In silence Whisper makes up a polite phrase. Parts it doubts were speech at all are left out.
    const text = (r.segments ? r.segments.filter((s) => !(s.no_speech_prob > 0.6 && s.avg_logprob < -0.4)).map((s) => s.text).join("") : (r.text ?? "")).trim();
    if (!/[\p{L}\p{N}]/u.test(text)) throw new UserError("We couldn't hear an answer. Move closer to the microphone and try again.");
    return { text, seconds: Math.round(r.duration ?? 0) };
  }
  throw new (busy ? AiBusy : UserError)(busy ? "Too many people are speaking at once. Try again in a minute, or type your answer." : "Your answer couldn't be turned into text. Try again, or type it.");
}

let quietUntil = 0;
/** The interviewer's voice, from Cartesia. Null when it can't be had, and the browser's own voice reads the question instead. */
export async function speak(text: string, voice: Voice): Promise<ReadableStream | null> {
  const key = process.env.CARTESIA_API_KEY, { id, language } = VOICES[voice];
  if (!key || Date.now() < quietUntil) return null;
  const res = await fetch("https://api.cartesia.ai/tts/bytes", {
    method: "POST", signal: AbortSignal.timeout(20_000), headers: { Authorization: `Bearer ${key}`, "Cartesia-Version": "2026-08-14", "Content-Type": "application/json" },
    body: JSON.stringify({ model_id: "sonic-3.6", transcript: text, voice: id, language, normalization: "en-IN", output_format: { container: "mp3", sample_rate: 44100, bit_rate: 128000 } }),
  }).catch(() => null);
  if (res?.ok && res.body) return res.body;
  console.warn("[speak]", res?.status ?? "no answer");
  // Out of credit or a wrong key won't fix itself in seconds, so nobody waits for it again for a few minutes.
  if (res && [401, 402, 403].includes(res.status)) quietUntil = Date.now() + 300_000;
  return null;
}
