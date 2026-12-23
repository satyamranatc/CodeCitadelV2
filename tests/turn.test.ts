import { afterEach, beforeEach, expect, test, vi } from "vitest";
beforeEach(() => { vi.resetModules(); vi.stubEnv("TURN_KEY_ID", ""); vi.stubEnv("TURN_KEY_API_TOKEN", ""); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const load = async () => (await import("@/lib/turn")).iceServers, set = () => { vi.stubEnv("TURN_KEY_ID", "key"); vi.stubEnv("TURN_KEY_API_TOKEN", "secret"); };

test("without a relay, browsers still learn how to find each other, and nobody is asked", async () => {
  const ask = vi.fn(); vi.stubGlobal("fetch", ask);
  expect(await (await load())()).toEqual([{ urls: "stun:stun.l.google.com:19302" }]); expect(ask).not.toHaveBeenCalled();
});
test("a class shares one pass to the relay, without its slow port, and never the key itself", async () => {
  set(); const ask = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ iceServers: [{ urls: "stun:a:3478" }, { urls: ["turn:a:3478?transport=udp", "turn:a:53?transport=udp", "turns:a:5349?transport=tcp"], username: "u", credential: "c" }] }), { status: 201 })); vi.stubGlobal("fetch", ask);
  const ice = await load(), [a, b] = await Promise.all([ice(), ice()]);
  expect(a).toEqual([{ urls: ["stun:a:3478"] }, { urls: ["turn:a:3478?transport=udp", "turns:a:5349?transport=tcp"], username: "u", credential: "c" }]); expect(b).toEqual(a);
  expect(ask).toHaveBeenCalledTimes(1); expect((ask.mock.calls[0]![1].headers as Record<string, string>).authorization).toBe("Bearer secret"); expect(JSON.stringify(a)).not.toContain("secret");
});
test("a relay that is away never stops the class", async () => {
  set(); vi.spyOn(console, "warn").mockImplementation(() => {}); vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
  expect(await (await load())()).toEqual([{ urls: "stun:stun.l.google.com:19302" }]);
});
