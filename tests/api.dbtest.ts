import mongoose from "mongoose";
import { afterAll, afterEach, expect, test, vi } from "vitest";
import { z } from "zod";
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const { api, refuseOtherSites, UserError } = await import("@/lib/action");
const { rateLimit } = await import("@/lib/rate-limit");
const { AuthError, ForbiddenError } = await import("@/lib/session");
const round = vi.fn(async () => ({ posted: null, read: 0 }));
vi.mock("@/server/aethria", () => ({ aethriaRound: round }));
const cron = await import("@/app/api/cron/aethria/route"), missing = await import("@/app/api/[...missing]/route");
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
afterEach(() => { vi.unstubAllEnvs(); round.mockClear(); });
const fails = (e: unknown) => api(async () => { throw e; });

test("each kind of refusal has its own status, and only our own words are sent", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const said: [unknown, number][] = [[new AuthError("x"), 401], [new ForbiddenError("x"), 403], [new UserError("x"), 400], [z.string().safeParse(1).error, 400], [new SyntaxError("x"), 400], [new Error("secret detail"), 500]];
  for (const [e, status] of said) { const r = await fails(e); expect(r.status).toBe(status); expect(r.headers.get("cache-control")).toBe("no-store"); expect(await r.text()).not.toContain("secret"); }
});
test("too many requests answers 429 and says when to come back", async () => {
  const key = `t${Date.now()}`, ask = () => api(async () => { await rateLimit("api-test", key, 2, 3600); return { ok: true }; });
  expect((await ask()).status).toBe(200); expect((await ask()).status).toBe(200);
  const r = await ask(), wait = Number(r.headers.get("retry-after"));
  expect(r.status).toBe(429); expect(wait).toBeGreaterThan(0); expect(wait).toBeLessThanOrEqual(3600);
});
test("another website can't use someone's sign-in, the phone app and our own pages can", () => {
  const from = (h: Record<string, string>) => () => refuseOtherSites(new Request("https://x.test", { headers: h }));
  expect(from({ "sec-fetch-site": "cross-site" })).toThrow(ForbiddenError);
  expect(from({ "sec-fetch-site": "same-origin" })).not.toThrow(); expect(from({ authorization: "Bearer a" })).not.toThrow();
});
test("the daily round can't be started by a passer-by", async () => {
  const call = (h: Record<string, string> = {}) => cron.GET(new Request("https://x.test", { headers: h })).then((r) => r.status);
  vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("CRON_SECRET", "");
  expect(await call()).toBe(401); expect(round).not.toHaveBeenCalled(); expect(await call({ "user-agent": "vercel-cron/1.0" })).toBe(200);
  vi.stubEnv("CRON_SECRET", "right");
  expect(await call({ "user-agent": "vercel-cron/1.0" })).toBe(401); expect(await call({ authorization: "Bearer wrong" })).toBe(401); expect(await call({ authorization: "Bearer right" })).toBe(200);
});
test("an unknown API address answers in JSON", async () => {
  const r = missing.GET(); expect(r.status).toBe(404); expect(await r.json()).toHaveProperty("message");
});
