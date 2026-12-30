import { z } from "zod";
import { api, formOf, refuseOtherSites, UserError } from "@/lib/action";
import { ASK_CHARS, RECALL, SCENE_CHARS, sceneOf, TURN_CHARS } from "@/lib/companion";
import { orderIn } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { hear, Unheard } from "@/server/career/speech";
import { inExam } from "@/server/community";
import { answerInPerson } from "@/server/companion";
export const maxDuration = 60;

const schema = z.object({
  mode: z.enum(["talk", "teach", "viva"]), topic: z.string().trim().max(80).default(""), lang: z.enum(["english", "hinglish"]), text: z.string().trim().max(ASK_CHARS).default(""), kind: z.enum(["photo", "drawing"]).default("photo"), scene: z.string().trim().max(SCENE_CHARS).default(""),
  history: z.array(z.object({ who: z.enum(["you", "aethria"]), text: z.string().max(TURN_CHARS) })).max(RECALL).default([]),
});
const MOST_PHOTO = 1_500_000;

/**
 * One turn of a talk with Aethria: a recording or typed words go in. Two lines of JSON come back, each as soon as it is known: first what was heard,
 * then what Aethria says and does. When it was an order, such as "come to my hand", the page follows it by itself and the AI isn't asked. Nothing of it is saved.
 * Words that come along with a recording are the browser's guess at it. They are used only when Whisper has none.
 */
export async function POST(req: Request) {
  let answer: (() => ReturnType<typeof answerInPerson> | Promise<{ heard: string; order?: true; unheard?: true }>) | null = null, heard = "";
  const refused = await api(async () => {
    refuseOtherSites(req);
    const user = await requireUser();
    if (await inExam(user)) throw new UserError("Aethria is waiting outside until your exam ends.");
    const form = await formOf(req), audio = form.get("audio"), picture = form.get("photo"), ask = schema.parse(JSON.parse(String(form.get("ask") ?? "{}")));
    let text = ask.text, photo: { data: Buffer; kind: "photo" | "drawing" } | null = null;
    if (picture instanceof File) {
      const data = picture.size <= MOST_PHOTO ? Buffer.from(await picture.arrayBuffer()) : null;
      if (!data || data[0] !== 0xff || data[1] !== 0xd8) throw new UserError("That picture can't be read. Take it again.");
      photo = { data, kind: ask.kind };
    }
    if (audio instanceof File) {
      await rateLimit("in-person-hear", user.id, 240, 3600);
      text = await hear(user.id, audio, sceneOf(ask.topic), ask.lang).then((h) => h.text.slice(0, ASK_CHARS), (e) => { if (ask.text || e instanceof Unheard) return ask.text; throw e; });
      // A cough or a chair. The page listens once more.
      if (!text && !photo) { answer = async () => ({ heard: "", unheard: true as const }); return; }
    }
    if (!text && !photo) throw new UserError("I didn't catch that. Say it once more?");
    heard = text; answer = audio instanceof File && !photo && orderIn(text) ? async () => ({ heard: text, order: true as const }) : () => answerInPerson({ user, mode: ask.mode, topic: ask.topic, lang: ask.lang, text, history: ask.history, scene: ask.scene, photo });
  });
  if (!answer) return refused;
  const write = new TextEncoder(), work = answer as () => Promise<object>;
  return new Response(new ReadableStream({ async start(out) { out.enqueue(write.encode(`${JSON.stringify({ heard })}\n`)); out.enqueue(write.encode(await (await api(work)).text())); out.close(); } }), { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
