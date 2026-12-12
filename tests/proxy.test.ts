import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, test, vi } from "vitest";

vi.mock("@/lib/auth0", () => ({ auth0: null }));
const { config } = await import("@/proxy");
const runs = (url: string, headers: Record<string, string> = {}) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url, headers });

describe("where the sign-in proxy runs", () => {
  test.each(["/auth/login", "/auth/callback", "/dashboard", "/exams/abc/take", "/verify", "/login", "/classes/abc/notes"])("runs on %s", (p) => expect(runs(p)).toBe(true));
  test.each(["/", "/callback", "/courses", "/courses/python", "/practice/sql", "/notes/devops/containers", "/api/attempts/abc/pulse", "/api/live/abc/stream", "/_next/static/a.js", "/robots.txt", "/llms.txt", "/icon-192.png"])("skips %s", (p) => expect(runs(p)).toBe(false));
  test("skips prefetches", () => expect(runs("/dashboard", { "next-router-prefetch": "1" })).toBe(false));
});
