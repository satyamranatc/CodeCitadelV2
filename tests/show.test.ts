import { beforeEach, describe, expect, it, vi } from "vitest";
import { showAt, toldBy, type Lesson } from "@/lib/board";
import { RUNS } from "@/lib/dsa/play";
import { LABS } from "@/lib/lab";
import { beatsOf, howToShow, showSchema } from "@/server/show";

const said = { text: "Look here.", say: "Look here." }, lesson = (beats: Lesson["beats"]): Lesson => ({ id: "ai", title: "x", from: null, beats });
describe("what the AI may put on the board", () => {
  it("grows a map one branch at a time", () => {
    const beats = beatsOf(showSchema.parse({ kind: "map", middle: "Artificial intelligence", branches: [{ label: "Machine learning", text: "It learns from examples.", say: "", points: ["Data", "Model"] }, { label: "Robots", points: null }, { wrong: 1 }] }), said), l = lesson(beats);
    expect(beats).toHaveLength(3); expect([...toldBy(l, 0)]).toEqual(["top", "b0", "b1"]); expect([...toldBy(l, 1)].sort()).toEqual(["b0", "b0p0", "b0p1", "b1", "top"]); expect(beats[1]).toMatchObject({ say: "It learns from examples.", focus: "b0" }); expect(beats[2]!.say).toContain("Robots");
  });
  it("draws a chain when the arrows are missing or lead nowhere", () => { for (const links of [null, [[1, 1, ""], [7, 2, "x"]]]) expect(beatsOf(showSchema.parse({ kind: "flow", steps: ["a", "b", "c"], links }), said)[0]!.show).toMatchObject({ links: [[0, 1, ""], [1, 2, ""]] }); });
  it("keeps a drawing on the sheet, and leaves out a stroke that is broken", () => {
    const show = showSchema.parse({ kind: "draw", strokes: [{ t: "line", a: [-50, 10], b: [900, 90], tone: 9 }, { t: "circle", at: [10, 10], r: "5" }, { t: "spiral" }, { t: "words", at: [1, 2], text: "" }, { t: "words", at: [50, 60], text: "Base" }] }); if (show.kind !== "draw") throw new Error();
    expect(show.strokes).toHaveLength(3); expect(show.strokes[0]).toMatchObject({ a: [0, 10], b: [100, 64], tone: 0 });
  });
  it("shows a model or an algorithm only when we have it, and works out the steps itself", () => {
    expect(showSchema.safeParse({ kind: "model", id: "kidney" }).success).toBe(false); expect(showSchema.safeParse({ kind: "run", id: "bogosort" }).success).toBe(false); expect(showSchema.safeParse({ kind: "map", middle: "x", branches: [] }).success).toBe(false);
    for (const { id } of LABS) expect(beatsOf(showSchema.parse({ kind: "model", id }), said)[0]!.show).toEqual({ kind: "model", id }); for (const id of Object.keys(RUNS)) { const beats = beatsOf(showSchema.parse({ kind: "run", id }), said); expect(beats[0]!.text).toBe(said.text); expect(showAt(lesson(beats), 1), id).toMatchObject({ kind: "run", toy: { slug: id } }); }
  });
  it("names every model and algorithm in the prompt", () => { const how = howToShow(true); for (const { id } of LABS) expect(how).toContain(id); for (const id of Object.keys(RUNS)) expect(how).toContain(id); });
});

const m = vi.hoisted(() => ({ hear: vi.fn(), answer: vi.fn(async (_: { text: string }) => ({ reply: "hello" })), exam: vi.fn(async () => false) }));
vi.mock("@/lib/session", () => ({ AuthError: class extends Error {}, requireUser: async () => ({ id: "1", name: "Asha" }) })); vi.mock("@/lib/db", async (real) => ({ ...(await real<object>()), connectDb: async () => {} })); vi.mock("@/lib/rate-limit", () => ({ rateLimit: async () => {} })); vi.mock("@/server/career/speech", () => ({ hear: m.hear })); vi.mock("@/server/community", () => ({ inExam: m.exam })); vi.mock("@/server/companion", () => ({ answerInPerson: m.answer }));
describe("one turn of a talk", () => {
  const send = async (heard: string, ask: object = {}, photo = false) => { const { POST } = await import("@/app/api/aethria/talk/route"); m.hear.mockResolvedValue({ text: heard }); const f = new FormData(); f.set("ask", JSON.stringify({ mode: "talk", lang: "english", ...ask })); if (heard) f.set("audio", new File(["x"], "a.webm", { type: "audio/webm" })); if (photo) f.set("photo", new File([new Uint8Array([0xff, 0xd8, 1])], "p.jpg", { type: "image/jpeg" })); const r = await POST(new Request("http://localhost/api/aethria/talk", { method: "POST", body: f, headers: { host: "localhost", origin: "http://localhost" } })); return (await r.text()).trim().split("\n").map((l) => JSON.parse(l)); };
  beforeEach(() => { m.answer.mockClear(); m.exam.mockResolvedValue(false); });
  it("hands an order back without asking the AI", async () => { expect(await send("Come to my hand")).toEqual([{ heard: "Come to my hand" }, { heard: "Come to my hand", order: true }]); expect(m.answer).not.toHaveBeenCalled(); });
  it("asks the AI about everything else, and about every photo", async () => { expect(await send("Why is the sky blue?")).toEqual([{ heard: "Why is the sky blue?" }, { reply: "hello" }]); await send("show me the heart", {}, true); await send("", { text: "dance" }); expect(m.answer).toHaveBeenCalledTimes(3); });
  it("never takes a cry for help for an order", async () => { await send("stop, I want to die"); expect(m.answer).toHaveBeenCalledTimes(1); });
  it("stays outside during an exam", async () => { m.exam.mockResolvedValue(true); const [r] = await send("dance"); expect(r.message).toMatch(/exam/); });
});
