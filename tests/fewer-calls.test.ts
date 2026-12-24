import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { keepQuiet } from "@/lib/keep-quiet";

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
test("nothing in the app throws away the saved copies of the public pages", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f));
  // Clearing "/" clears every note and practice page too, and each one is then made again at a cost.
  for (const f of files) expect(readFileSync(`src/${f}`, "utf8").includes('revalidatePath("/", "layout")'), f).toBe(false);
});
