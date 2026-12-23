import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { keepQuiet } from "@/lib/keep-quiet";
import { plainAddress } from "@/lib/plain-address";

test("saving something doesn't look like a new sign-in", () => {
  const headers = new Headers({ "set-cookie": "__session=1", "x-middleware-set-cookie": "__session=1", "x-middleware-next": "1" });
  keepQuiet({ headers }); expect([...headers.keys()]).toEqual(["x-middleware-next"]);
  expect(readFileSync("src/proxy.ts", "utf8")).toContain('if (request.headers.has("next-action")) keepQuiet(res);');
});
test("the sign-in check runs for pages, not for the pictures in them", () => {
  const source = /source: "(.+)"/.exec(readFileSync("src/proxy.ts", "utf8"))![1]!.replaceAll("\\\\", "\\"), runs = (p: string) => new RegExp(`^${source}$`).test(p);
  for (const p of ["/dashboard", "/design", "/design/profile-card", "/design/photo", "/settings"]) expect(runs(p), p).toBe(true);
  for (const p of ["/design/face-1.svg", "/design/photo-2.svg", "/email/trophy.png", "/api/battles", "/notes/sql"]) expect(runs(p), p).toBe(false);
});
test("a counted visit says which page, never whose", () => {
  expect(plainAddress("https://x.in/community/people/6b2ad694801b952135793696?tab=a#b")).toBe("https://x.in/community/people/[id]");
  expect(plainAddress("https://x.in/verify/ABC-123")).toBe("https://x.in/verify/[code]"); expect(plainAddress("https://x.in/join/PYEVE7")).toBe("https://x.in/join/[code]"); expect(plainAddress("https://x.in/notes/sql/joins")).toBe("https://x.in/notes/sql/joins");
});
