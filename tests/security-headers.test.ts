import { expect, it, vi } from "vitest";

/** The policy is only sent by the live site, so a sound it blocks never shows up while developing. */
it("lets the speaking coach play its voice on the live site", async () => {
  vi.stubEnv("NODE_ENV", "production"); vi.resetModules();
  const config = (await import("../next.config")).default, rules = (await config.headers!()).flatMap((r) => r.headers);
  const csp = rules.find((h) => h.key === "Content-Security-Policy")!.value;
  expect(csp.split("; ").find((d) => d.startsWith("media-src"))).toBe("media-src 'self' blob: data: https://res.cloudinary.com");
  const connect = csp.split("; ").find((d) => d.startsWith("connect-src")) ?? "";
  expect(connect).toContain("wss://*.livekit.cloud");
  expect(connect).toContain("https://*.livekit.cloud");
  expect(connect).toContain("https://www.googleapis.com/upload/youtube/v3/");
  vi.unstubAllEnvs();
});
