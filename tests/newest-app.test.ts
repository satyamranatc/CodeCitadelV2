import { expect, it } from "vitest";
import { GET } from "@/app/api/app/version/route";
import { APP_VERSION } from "@/lib/app-release";
import { isNewer } from "@/lib/newer";

it("compares versions as numbers, and never calls nonsense newer", () => {
  expect(isNewer("1.10.0", "1.9.9")).toBe(true);
  expect(isNewer("1.4.0", "1.4.0")).toBe(false);
  expect(isNewer("1.3.9", "1.4.0")).toBe(false);
  for (const odd of ["", "1.4", "abc", "1.4.0-beta"]) { expect(isNewer("9.0.0", odd)).toBe(false); expect(isNewer(odd, "1.0.0")).toBe(false); }
});
it("tells a phone only about an app that is newer than its own", async () => {
  const ask = async (have: string) => (await GET(new Request(`https://x.test/api/app/version?have=${have}`)).json()) as { newer: boolean; url: string };
  expect((await ask("0.9.0")).newer).toBe(true);
  expect((await ask(APP_VERSION)).newer).toBe(false);
  expect((await ask("")).newer).toBe(false);
  expect((await ask("0.9.0")).url).toMatch(/^\/[a-z]/);
});
