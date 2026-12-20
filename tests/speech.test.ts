import { afterEach, beforeEach, expect, test, vi } from "vitest";
vi.mock("server-only", () => ({}));

const answer = (status: number) => new Response(status === 200 ? new Uint8Array([1, 2, 3]) : "quota_exceeded", { status });
/** Answers by key, and notes which keys were asked. */
const world = async (by: Record<string, number>) => {
  vi.resetModules(); const asked: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (_: string, o: { headers: { Authorization: string } }) => { const k = o.headers.Authorization.slice(7); asked.push(k); return answer(by[k]!); }));
  const { speak } = await import("@/server/career/speech"), { VOICES } = await import("@/lib/career"), voice = Object.keys(VOICES)[0] as keyof typeof VOICES;
  return { asked, by, say: (t: string) => speak(t, voice, "english") };
};
beforeEach(() => { vi.stubEnv("CARTESIA_API_KEY", "first"); vi.stubEnv("CARTESIA_API_KEY_BACKUP", "second"); vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("the backup speaks when the first key has no credit, and the empty one is left alone for a while", async () => {
  const w = await world({ first: 402, second: 200 });
  expect((await w.say("one"))?.length).toBe(3); expect((await w.say("two"))?.length).toBe(3); expect(w.asked).toEqual(["first", "second", "second"]);
});
test("a busy first key is asked again next time", async () => {
  const w = await world({ first: 429, second: 200 }); await w.say("one"); w.by.first = 200; await w.say("two"); expect(w.asked).toEqual(["first", "second", "first"]);
});
test("the first key alone is used while it works, and the browser reads when both are empty", async () => {
  const good = await world({ first: 200, second: 200 }); await good.say("one"); expect(good.asked).toEqual(["first"]);
  const none = await world({ first: 402, second: 402 }); expect(await none.say("one")).toBeNull(); expect(await none.say("two")).toBeNull(); expect(none.asked).toEqual(["first", "second"]);
});
