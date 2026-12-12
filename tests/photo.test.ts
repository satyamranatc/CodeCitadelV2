import { expect, test } from "vitest";
import { googlePhoto } from "@/lib/photo";
test("only Google's own photos are used", () => {
  expect(googlePhoto("https://lh3.googleusercontent.com/a/abc=s96-c")).toBe("https://lh3.googleusercontent.com/a/abc=s192-c");
  for (const bad of ["https://s.gravatar.com/avatar/1?d=x", "http://lh3.googleusercontent.com/a", "https://evil.com/.googleusercontent.com/a", "https://evilgoogleusercontent.com/a", "javascript:alert(1)", "", null, undefined]) expect(googlePhoto(bad)).toBe("");
});
