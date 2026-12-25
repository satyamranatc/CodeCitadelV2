import { describe, expect, it } from "vitest";
import { showAt } from "@/lib/board";
import { labFor, LABS, labOf, lessonOfLab } from "@/lib/lab";
import { orderIn, type Order } from "@/lib/orders";
describe("the learning lab", () => {
  it.each(LABS.map((l) => [l.id, l] as const))("%s is complete, and fits on the board", (_, l) => {
    const parts = Object.keys(l.parts), all = [...l.pieces, ...(l.build?.loose.flatMap((x) => x.pieces) ?? [])];
    for (const p of all) { if (p.part) expect(parts, p.part).toContain(p.part); if (p.shape === "pipe") expect(p.path!.length).toBeGreaterThan(2); if (p.shape === "lathe") expect(p.round!.length).toBeGreaterThan(2); for (const x of [p.at ?? [0, 0, 0], ...(p.path ?? [])]) expect(Math.hypot(...x)).toBeLessThan(1.45); }
    for (const id of parts) expect(all.some((p) => p.part === id), `${id} can't be seen`).toBe(true);
    for (const b of l.beats) { expect(b.say.length).toBeLessThan(200); if (b.focus && b.focus !== "all") expect(parts).toContain(b.focus); } expect(l.check.right).toBeLessThan(l.check.options.length); expect(showAt(lessonOfLab(l), 1)).toEqual({ kind: "model", id: l.id }); for (const m of l.more ?? []) expect(labOf(m)).toBeTruthy();
    if (l.build) { const need = l.build.slots.map((s) => s.kind).sort(), have = l.build.loose.map((x) => x.kind).sort(); expect(have).toEqual(need); if (l.build.switch) expect(l.build.loose.some((x) => x.pieces.some((p) => p.throws))).toBe(true); l.build.loose.forEach((a, i) => l.build!.loose.slice(i + 1).forEach((b) => expect(Math.hypot(a.home[0] - b.home[0], a.home[1] - b.home[1]), `${a.id} ${b.id}`).toBeGreaterThan(0.25))); }
  });
  it("counts right", () => { const c = Object.fromEntries(labOf("cube")!.counts!(2)); expect(c.Volume).toBe("512 cm³"); expect(Object.fromEntries(labOf("cube")!.counts!(1)).Volume).toBe("64 cm³"); });
  it("finds the model that was named", () => { for (const [q, id] of [["solar system", "solar"], ["the human heart", "heart"], ["this molecule", "water"], ["CO2", "carbon-dioxide"], ["a methane molecule", "methane"], ["geometry", "cube"], ["volume of a cone", "cone"], ["electric circuit", "circuit"], ["if else", "logic"], ["सौर मंडल", "solar"]] as const) expect(labFor(q)?.id, q).toBe(id); expect(labFor("sql joins")).toBeNull(); });
});
describe("orders", () => {
  const same = (list: [string, Partial<Order> | null][]) => { for (const [said, want] of list) { const o = orderIn(said); if (want) expect(o, said).toMatchObject(want); else expect(o, said).toBeNull(); } };
  it("follows the ones people say", () => same([
    ["Come to my hand.", { do: "come" }], ["Fly around me!", { do: "around" }], ["Dance for me.", { do: "act", act: "dance" }], ["Show me a solar system.", { do: "lab", id: "solar" }], ["Let's learn about the human heart.", { do: "lab", id: "heart" }], ["Explain this molecule.", { do: "lab", id: "water" }], ["Create a programming quiz.", { do: "play", name: "quiz" }], ["Give me a Python quiz", { do: "play", name: "quiz", subject: "python" }],
    ["Show me three stars", { do: "summon", things: ["star", "star", "star"] }], ["Throw me a ball", { do: "summon", thrown: true }], ["stop", { do: "stop" }], ["Open a portal", { do: "portal" }], ["take it apart", { do: "apart" }], ["next", { do: "next" }],
  ]));
  it("hears a topic to teach", () => same([["Teach me binary search", { do: "teach", topic: "binary search" }], ["Explain recursion", { do: "teach", topic: "recursion" }], ["Make a mind map of artificial intelligence", { do: "teach", topic: "artificial intelligence" }], ["draw a diagram of photosynthesis", { do: "teach", topic: "photosynthesis" }]]));
  it("follows Hinglish and Hindi too", () => same([["mere haath pe aao", { do: "come" }], ["naach ke dikhao", { do: "act", act: "dance" }], ["ruko", { do: "stop" }], ["binary search samjhao", { do: "teach", topic: "binary search" }], ["mujhe SQL joins ke baare mein batao", { do: "teach", topic: "sql joins" }], ["मेरे हाथ पर आओ", { do: "come" }], ["बाइनरी सर्च समझाओ", { do: "teach" }], ["एक गेंद दिखाओ", { do: "summon", things: ["ball"] }], ["दिल", null]]));
  it("hears a topic in a question, and remembers that it was one", () => same([["What is a stack?", { do: "teach", topic: "stack", asked: true }], ["What are SQL joins?", { do: "teach", topic: "sql joins", asked: true }], ["How does DNS work?", { do: "teach", topic: "dns", asked: true }], ["recursion kya hota hai", { do: "teach", topic: "recursion", asked: true }]]));
  it("leaves everything else to the AI", () => same([["Why does the heart beat?", null], ["What is your name?", null], ["What is the time now", null], ["How are you", null], ["What is this", null], ["What is 12 times 7", null], ["stop, I want to kill myself", null], ["I had a bad day at college today", null], ["yes", null], ["My answer is: a list", null], ["Can you tell me a joke", null], ["explain it again please", null], ["I want to stop feeling so tired all the time because of exams", null], ["I went to a dance class yesterday with my friends and it was fun", null], ["kahani sunao", null], ["", null]]));
});
