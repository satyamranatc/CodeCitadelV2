import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isPlain, orderIn } from "@/lib/orders";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ AuthError: class extends Error {}, ForbiddenError: class extends Error {}, requireUser: async () => ({ id: "1", name: "Asha" }) }));
vi.mock("@/lib/db", async (real) => ({ ...(await real<object>()), connectDb: async () => {} }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: async () => {}, dayLimit: async () => {} }));
vi.mock("@/server/community", () => ({ inExam: async () => false }));
const m = vi.hoisted(() => ({ answer: vi.fn(async (a: { text: string }) => ({ heard: a.text, reply: "hello" })) }));
vi.mock("@/server/companion", () => ({ answerInPerson: m.answer }));

type Reply = { status: number; text?: string; silent?: boolean; sure?: number };
let asked: { key: string; model: string; prompt: string }[] = [];
/** Groq, played by a function that sees which key and which model were used. */
const groq = (by: (key: string, model: string) => Reply) => vi.stubGlobal("fetch", vi.fn(async (_: string, o: { headers: { Authorization: string }; body: FormData }) => {
  const key = o.headers.Authorization.slice(7), model = String(o.body.get("model")), r = by(key, model); asked.push({ key, model, prompt: String(o.body.get("prompt") ?? "") });
  return Response.json(r.status === 200 ? { text: r.text, duration: 2, segments: [{ text: r.text ?? "", no_speech_prob: r.silent ? 0.95 : 0.01, avg_logprob: r.sure ?? (r.silent ? -0.9 : -0.1) }] } : {}, { status: r.status });
}));
const recording = () => new File([new Uint8Array(4000)], "answer.webm", { type: "audio/webm" });
const post = async (route: "aethria/hear" | "aethria/talk" | "communication/hear", fields: Record<string, string> = {}) => {
  const { POST } = route === "aethria/hear" ? await import("@/app/api/aethria/hear/route") : route === "aethria/talk" ? await import("@/app/api/aethria/talk/route") : await import("@/app/api/communication/hear/route");
  const f = new FormData(); f.set("audio", recording()); for (const [k, v] of Object.entries(fields)) f.set(k, v);
  const r = await POST(new Request("http://localhost/api", { method: "POST", body: f })); return { status: r.status, lines: (await r.text()).trim().split("\n").map((l) => JSON.parse(l)) };
};
const ask = (o: object = {}) => ({ ask: JSON.stringify({ mode: "talk", lang: "english", ...o }) });
beforeEach(() => { asked = []; m.answer.mockClear(); vi.stubEnv("GROQ_API_KEY", "first"); vi.stubEnv("GROQ_API_KEY_BACKUP", "second"); vi.stubEnv("GROQ_API_KEY_2", ""); vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("writing down what was said", () => {
  it("goes to the backup key when the first is full, before it tries a second model", async () => {
    groq((k) => (k === "first" ? { status: 429 } : { status: 200, text: " She have a bike." }));
    expect((await post("communication/hear", { topic: "Your family" })).lines).toEqual([{ text: "She have a bike." }]);
    expect(asked.map((a) => a.key)).toEqual(["first", "second"]); expect(new Set(asked.map((a) => a.model)).size).toBe(1); expect(asked[0]!.prompt).toBe("A student talks with a coach about Your family.");
  });
  it("tries the other model with the same key when a model stumbles", async () => { groq((_, model) => (model.endsWith("turbo") ? { status: 500 } : { status: 200, text: "Yes." })); expect((await post("aethria/hear")).lines).toEqual([{ text: "Yes." }]); expect(asked.map((a) => a.key)).toEqual(["first", "first"]); });
  it("gives no words for a cough, and says so when nobody could write it down", async () => {
    for (const route of ["aethria/hear", "communication/hear"] as const) {
      groq(() => ({ status: 200, text: "Thank you.", silent: true })); expect(await post(route)).toEqual({ status: 200, lines: [{ text: "" }] });
      groq(() => ({ status: 429 })); const r = await post(route); expect(r.status).toBe(400); expect(r.lines[0].message).toMatch(/Too many people/);
    }
  });
  it("doesn't take its own hint, or a wild guess, for an answer", async () => {
    const hears = async (r: Reply) => { groq(() => r); return (await post("communication/hear", { topic: "SQL joins" })).lines[0].text; };
    expect(await hears({ status: 200, text: " A student talks with a coach about SQL.", sure: -0.47 })).toBe(""); expect(await hears({ status: 200, text: " the team.", sure: -1.19 })).toBe("");
    for (const text of ["SQL joins.", "A.", "Yes.", "A student has a roll number, so that is the key."]) expect(await hears({ status: 200, text, sure: -0.64 }), text).toBe(text);
  });
});
describe("a recording in a talk with Aethria", () => {
  it("is answered from Whisper's words, and not from the browser's guess", async () => { groq(() => ({ status: 200, text: "Why does a list start at zero?" })); await post("aethria/talk", ask({ text: "why does a lift start at hero" })); expect(m.answer.mock.calls[0]![0].text).toBe("Why does a list start at zero?"); });
  it("is answered from the browser's guess when Whisper can't be had", async () => { groq(() => ({ status: 429 })); await post("aethria/talk", ask({ text: "why is the sky blue" })); expect(m.answer.mock.calls[0]![0].text).toBe("why is the sky blue"); });
  it("is asked for again when nobody could be heard", async () => { groq(() => ({ status: 200, text: "Thank you.", silent: true })); expect((await post("aethria/talk", ask())).lines.at(-1)).toEqual({ heard: "", unheard: true }); expect(m.answer).not.toHaveBeenCalled(); });
});
it("follows only fixed orders from what the browser heard", () => {
  for (const s of ["stop", "next", "come to my hand", "dance"]) expect(isPlain(orderIn(s)!), s).toBe(true);
  for (const s of ["what is recursion", "teach me sql joins", "python quiz", "show me the heart"]) expect(isPlain(orderIn(s)!), s).toBe(false);
});
