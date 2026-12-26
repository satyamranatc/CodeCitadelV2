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
  test.each(["/", "/callback", "/hire", "/aethria", "/privacy", "/terms", "/delete-account", "/practice", "/practice/sql", "/notes/devops/containers", "/api/attempts/abc/pulse", "/api/live/abc/stream", "/_next/static/a.js", "/robots.txt", "/llms.txt", "/llms/sql.txt", "/icon-192.png", "/voice/hey-are-you-listening.mp3"])("skips %s", (p) => expect(runs(p)).toBe(false));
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
  test("a sign-in that breaks off lands on our own page, and signing out always clears the session", async () => {
    const broken = async (path: string) => { mockAuth0 = { middleware: vi.fn(async () => { const r = new NextResponse("The state parameter is invalid.", { status: 500 }); r.cookies.set("__session", "", { maxAge: 0 }); return r; }) }; const res = await proxy(new NextRequest(`https://www.codecitadel.in${path}`)); mockAuth0 = null; return res; };
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const [path, to] of [["/auth/callback?code=x&state=y", "/login?again=1"], ["/auth/login", "/login?again=1"], ["/auth/logout", "/"]] as const) {
      const res = await broken(path);
      expect(res.status).toBe(307); expect(res.headers.get("location")).toBe(`https://www.codecitadel.in${to}`); expect(res.headers.get("set-cookie")).toContain("__session=;");
    }
    expect((await broken("/auth/profile")).status).toBe(500); quiet.mockRestore();
  });
  test("no page signs out through a server action, which would leave the session in the browser", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    for (const f of readdirSync("src", { recursive: true, encoding: "utf8" }).filter((x) => /\.tsx?$/.test(x))) expect(readFileSync(`src/${f}`, "utf8"), f).not.toMatch(/redirect\("\/auth\//);
  });
});
