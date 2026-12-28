import { expect, test } from "vitest";
import { maskEmail, whatsappUrl, whyNot, type InviteView } from "@/lib/staff-invite";
import type { Role } from "@/lib/types";

const me = (role: Role | null, email = "neha@example.com", approved = true) => ({ role, email, approved });
const forAnyone = { role: "teacher", email: "" } as const, forNeha = { role: "management", email: "neha@example.com" } as const;

test("an address is only hinted at, for whoever else holds the link", () => {
  expect(maskEmail("neha.rao@example.com")).toBe("n•••o@example.com"); expect(maskEmail("ab@example.com")).toBe("a•••@example.com");
});
test("who may accept", () => {
  for (const role of [null, "student", "tester", "fellowship", "management"] as const) expect(whyNot(forAnyone, me(role))).toBe("");
  expect(whyNot(forNeha, me(null))).toBe(""); expect(whyNot(forNeha, me("teacher", " Neha@Example.com "))).toBe("");
  const wrong = whyNot(forNeha, me("student", "ravi@example.com")); expect(wrong).toContain("n•••a@example.com"); expect(wrong).not.toContain("neha");
  expect(whyNot(forAnyone, me("teacher"))).toContain("already here as a teacher"); expect(whyNot(forNeha, me("management"))).toContain("already here as a member of the management");
  // The Architect, who tries the link out, hears why, also when it is meant for one address.
  for (const i of [forAnyone, forNeha]) expect(whyNot(i, me("admin", "boss@example.com"))).toContain("nothing to accept");
});
test("a link doesn't open an account again whose access was taken away", () => {
  expect(whyNot(forNeha, me("teacher", "neha@example.com", false))).toContain("ask the office");
  // Somebody new isn't let in yet either, and for them that is what the invite is for.
  expect(whyNot(forAnyone, me(null, "new@example.com", false))).toBe("");
});
test("the WhatsApp message has the link on a line of its own and says what to do", () => {
  const view: InviteView = { id: "1", role: "teacher", email: "", name: "", url: "https://site.example/invite/abc", until: "4 Jan 2027" };
  const said = (v: InviteView) => new URL(whatsappUrl(v)).searchParams.get("text")!;
  expect(whatsappUrl(view)).toMatch(/^https:\/\/wa\.me\/\?text=/); expect(said(view).split("\n")).toContain(view.url); expect(said(view)).toMatch(/^Hello! You are invited to join .* as a teacher\./); expect(said(view)).toContain("until 4 Jan 2027");
  expect(said({ ...view, name: "Neha Rao", email: "neha@example.com" })).toMatch(/^Hello Neha Rao![^]*sign in with neha@example\.com and tap Accept/);
});
