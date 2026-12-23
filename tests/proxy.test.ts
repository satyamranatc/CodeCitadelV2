import { NextRequest, NextResponse } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, test, vi } from "vitest";

const middleware = vi.fn(async () => NextResponse.next());
let mockAuth0: { middleware: typeof middleware } | null = null;
vi.mock("@/lib/auth0", () => ({ get auth0() { return mockAuth0; } }));
const { config, proxy } = await import("@/proxy");
const runs = (url: string, headers: Record<string, string> = {}) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url, headers });

describe("where the sign-in proxy runs", () => {
  test.each(["/auth/login", "/auth/callback", "/dashboard", "/exams/abc/take", "/verify", "/login", "/classes/abc/notes"])("runs on %s", (p) => expect(runs(p)).toBe(true));
  test.each(["/", "/callback", "/hire", "/privacy", "/terms", "/delete-account", "/practice", "/practice/sql", "/notes/devops/containers", "/api/attempts/abc/pulse", "/api/live/abc/stream", "/_next/static/a.js", "/robots.txt", "/llms.txt", "/llms/sql.txt", "/icon-192.png"])("skips %s", (p) => expect(runs(p)).toBe(false));
  test("skips prefetches", () => expect(runs("/dashboard", { "next-router-prefetch": "1" })).toBe(false));
  test("forwards x-pathname to Server Components with and without Auth0", async () => {
    const req = new NextRequest("https://codecitadel.in/exams/6b23a885ba3279ce598c300f?from=share");
    mockAuth0 = null;
    const res1 = await proxy(req);
    expect(res1.headers.get("x-middleware-override-headers")?.split(",")).toContain("x-pathname");
    expect(res1.headers.get("x-middleware-request-x-pathname")).toBe("/exams/6b23a885ba3279ce598c300f?from=share");

    mockAuth0 = { middleware };
    const res2 = await proxy(req);
    expect(res2.headers.get("x-middleware-override-headers")?.split(",")).toContain("x-pathname");
    expect(res2.headers.get("x-middleware-request-x-pathname")).toBe("/exams/6b23a885ba3279ce598c300f?from=share");
    mockAuth0 = null;
  });
});
