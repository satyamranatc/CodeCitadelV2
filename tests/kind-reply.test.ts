import { expect, test } from "vitest";
import { plainThanks } from "@/lib/low-effort";
test("only a short reply made of kind words skips the check", () => {
  for (const t of ["Thanks!", "thank you so much sir", "Congratulations, great work", "yes, this works now"]) expect(plainThanks(t), t).toBe(true);
  for (const t of ["", "thanks idiot", "nice body", "call me on 98765", "good job http://x.y", "thanks 😘", "so so so so so so so so so so so"]) expect(plainThanks(t), t).toBe(false);
});
