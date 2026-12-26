import "server-only";
import { UserError } from "@/lib/action";
import { AiBusy, groqKeys } from "@/lib/ai";
import { VOICES, type Lang, type Voice } from "@/lib/career";
import { dayLimit } from "@/lib/rate-limit";

const EXT: Record<string, string> = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg", "audio/wav": "wav", "audio/mpeg": "mp3" };
type Try = { model: string; language: string; style: boolean };
/**
 * For Hinglish, the larger model with a Hinglish sentence to copy writes it the way people do. Told "English", the small one
 * translates it, and told nothing it sometimes answers in Urdu letters, so its turn is plain Hindi.
 */
const HEARD: Record<Lang, Try[]> = {
  english: [{ model: "whisper-large-v3-turbo", language: "en", style: true }, { model: "whisper-large-v3", language: "en", style: true }],
  hinglish: [{ model: "whisper-large-v3", language: "en", style: true }, { model: "whisper-large-v3-turbo", language: "hi", style: false }],
};

/** Nobody could be heard in it. No fault of anything, so it is worth asking them to say it again. */
export class Unheard extends UserError {}
/** One recording to one model. The backup key takes over when the first is full or refused. */
async function whisper(model: string, form: () => FormData, ms: number) {
  let res: Response | null = null;
  for (const key of groqKeys()) {
    res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form(), signal: AbortSignal.timeout(ms) }).catch(() => null);
    if (res?.ok) return res;
    console.warn("[hear]", model, res?.status);
    if (!res || ![401, 403, 429].includes(res.status)) break; // another key wouldn't help
  }
  return res;
}

const bare = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
/** In noise Whisper reads our own hint back, from its beginning. Nobody starts an answer with the same three words. */
const echoes = (text: string, hint: string) => { const t = bare(text); return t.split(" ").length >= 3 && bare(hint).startsWith(t); };

/**
 * Groq's free plan writes down 200 recordings a day for the whole institute, so nobody gets more than this. It is more than the
 * number of answers, because a phone also sends what was said so far at each pause.
 */
export const SPEECH_A_DAY = 60;
/** Turns speech into text with Whisper on Groq. `who` is the id of the person speaking, and `scene` is a sentence that says who talks about what. The recording is passed on and never kept. */
export async function hear(who: string, audio: File, scene: string, lang: Lang) {
  const type = audio.type.split(";")[0]!.trim(), ext = EXT[type];
  if (!ext) throw new UserError("This browser records in a format we can't read. Type your answer instead.");
  if (audio.size < 1000) throw new UserError("Nothing was recorded. Check your microphone and try again.");
  if (audio.size > 4 * 1024 * 1024) throw new UserError("That recording is too long. Keep answers under three minutes.");
  await dayLimit("hear-day", who, SPEECH_A_DAY, "That’s all the listening we can do for you today. Type your answers for now, and speak again tomorrow.");
  // Names of things it should expect. Whisper copies the style of this text, so it is a plain sentence.
  const hint = lang === "hinglish" ? "Haan, toh maine apne project mein ye use kiya tha, kyunki wahan zaroorat thi." : scene.slice(0, 600);
  let busy = false;
  for (const { model, language, style } of HEARD[lang]) {
    const res = await whisper(model, () => {
      const form = new FormData();
      form.set("file", new File([audio], `answer.${ext}`, { type })); form.set("model", model); form.set("language", language); form.set("response_format", "verbose_json"); form.set("temperature", "0");
      if (style) form.set("prompt", hint);
      return form;
    }, 25_000);
    if (!res?.ok) { busy ||= res?.status === 429; continue; }
    const r = (await res.json()) as { text?: string; duration?: number; segments?: { text: string; no_speech_prob: number; avg_logprob: number }[] };
    // In silence Whisper makes up a polite phrase. Parts it doubts were speech at all are left out, and so are plain guesses, which it scores under -1.
    const text = (r.segments ? r.segments.filter((s) => !(s.no_speech_prob > 0.6 && s.avg_logprob < -0.4) && s.avg_logprob > -1).map((s) => s.text).join("") : (r.text ?? "")).trim();
    if (!/[\p{L}\p{N}]/u.test(text) || (style && echoes(text, hint))) throw new Unheard("We couldn't hear an answer. Move closer to the microphone and try again.");
    return { text, seconds: Math.round(r.duration ?? 0) };
  }
  throw new (busy ? AiBusy : UserError)(busy ? "Too many people are speaking at once. Try again in a minute, or type your answer." : "Your answer couldn't be turned into text. Try again, or type it.");
}

/** What is said in a community video, in any language, so it can be checked like a post. Empty when nobody speaks. */
export async function heardIn(mp3: Buffer) {
  for (const model of ["whisper-large-v3-turbo", "whisper-large-v3"]) {
    const res = await whisper(model, () => { const form = new FormData(); form.set("file", new File([new Uint8Array(mp3)], "video.mp3", { type: "audio/mpeg" })); form.set("model", model); form.set("response_format", "verbose_json"); form.set("temperature", "0"); return form; }, 20_000);
    if (!res?.ok) continue;
    const r = (await res.json()) as { segments?: { text: string; no_speech_prob: number; avg_logprob: number }[] };
    return (r.segments ?? []).filter((s) => !(s.no_speech_prob > 0.6 && s.avg_logprob < -0.4)).map((s) => s.text).join("").trim();
  }
  throw new Error("Nobody could listen to the video");
}

/** The main Cartesia key, then the backup. Each one rests on its own after it runs out of credit, so the other goes on speaking. */
const voiceKeys = () => [...new Set([process.env.CARTESIA_API_KEY, process.env.CARTESIA_API_KEY_BACKUP].flatMap((v) => (v ?? "").split(",")).map((k) => k.trim()).filter(Boolean))];
const restUntil = new Map<string, number>();
/** The last few things said. Safari asks for one recording in several pieces, and each would otherwise be paid for again. */
const spoken = new Map<string, Uint8Array<ArrayBuffer>>();
/** Safari and iPhones only play sound that has a length and can be sent in pieces, so this answers the piece that was asked for. */
export function sound(req: Request, audio: Uint8Array<ArrayBuffer>, keepSeconds: number) {
  const size = audio.length, headers = { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": `private, max-age=${keepSeconds}, immutable` };
  const ask = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (!ask || (!ask[1] && !ask[2])) return new Response(audio, { headers: { ...headers, "Content-Length": String(size) } });
  const from = ask[1] ? Number(ask[1]) : Math.max(0, size - Number(ask[2])), to = ask[1] && ask[2] ? Math.min(Number(ask[2]), size - 1) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(audio.slice(from, to + 1), { status: 206, headers: { ...headers, "Content-Length": String(to - from + 1), "Content-Range": `bytes ${from}-${to}/${size}` } });
}
/** The interviewer's voice, from Cartesia. Null when it can't be had, and the browser's own voice reads the question instead. */
export async function speak(text: string, voice: Voice, lang: Lang): Promise<Uint8Array<ArrayBuffer> | null> {
  const keys = voiceKeys(), { id, ...v } = VOICES[voice], language = lang === "hinglish" ? "hi" : v.language;
  if (!keys.length) { console.warn("[speak] CARTESIA_API_KEY is not set, so browsers read the questions"); return null; }
  const said = `${voice}:${lang}:${text}`, kept = spoken.get(said);
  if (kept) return kept;
  for (const [i, key] of keys.entries()) {
    if (Date.now() < (restUntil.get(key) ?? 0)) continue;
    const res = await fetch("https://api.cartesia.ai/tts/bytes", {
      method: "POST", signal: AbortSignal.timeout(20_000), headers: { Authorization: `Bearer ${key}`, "Cartesia-Version": "2026-08-14", "Content-Type": "application/json" },
      body: JSON.stringify({ model_id: "sonic-3.6", transcript: text, voice: id, language, normalization: "en-IN", output_format: { container: "mp3", sample_rate: 44100, bit_rate: 128000 } }),
    }).catch(() => null);
    const audio = res?.ok ? await res.arrayBuffer().then((b) => new Uint8Array(b), () => null) : null;
    if (audio?.length) {
      if (spoken.size >= 30) spoken.delete(spoken.keys().next().value!);
      spoken.set(said, audio);
      return audio;
    }
    // 402 with quota_exceeded means this account has no credits left. The key itself is never written to the log.
    console.warn(`[speak] key ${i + 1}:`, res?.status ?? "no answer", res && !res.ok ? (await res.text().catch(() => "")).slice(0, 200) : "");
    // Out of credit or a wrong key won't fix itself in seconds, so it rests for a few minutes. At 429 it is only busy right now.
    if (res && [401, 402, 403].includes(res.status)) restUntil.set(key, Date.now() + 300_000);
    else if (res?.status !== 429) return null; // Cartesia itself is down or refuses the text, and another key wouldn't help.
  }
  return null;
}
