import { existsSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";
import { emailConfigured, mayTurnOff, renderHtml, sendEmail, sendEmailBatch, type EmailMessage } from "@/lib/email";

const m: EmailMessage = { to: "asha@example.com", user: "6b2ad694801b952135793696", subject: "Kavita checked your work", preview: "Neat loops", heading: "Your work is checked", quote: "Neat <b>loops</b>\nTry a while loop", from: "Kavita Joshi", facts: [["Opens", "27 Dec"]], art: "editor", ctaLabel: "See your marks", ctaPath: "/classes/1", why: "You turned in work." };
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const catchMail = () => { const sent: { url: string; body: Record<string, unknown> }[] = []; vi.stubEnv("RESEND_API_KEY", "test"); vi.stubGlobal("fetch", async (url: string, o: { body: string }) => { sent.push({ url, body: JSON.parse(o.body) }); return new Response("{}"); }); return sent; };

test("an email shows a person's words as they are, and every character it uses exists", () => {
  const html = renderHtml(m);
  expect(html).toContain("Neat &lt;b&gt;loops&lt;/b&gt;<br>Try"); expect(html).not.toContain("<b>"); expect(html).toContain("/classes/1"); expect(html).toContain("Turn emails off");
  expect(renderHtml({ ...m, user: undefined })).not.toContain("Turn emails off");
  // Gmail cuts an email off after 102 KB.
  expect(html.length).toBeLessThan(20_000);
  for (const art of ["bubble", "trophy", "target", "editor", "rocket", "books"]) expect(existsSync(`public/email/${art}.png`), art).toBe(true);
});
test("one press turns emails off, for the person it was sent to and nobody else", async () => {
  const sent = catchMail(); vi.stubEnv("AUTH0_SECRET", "a secret"); await sendEmail(m);
  const link = new URL(/<(.+)>/.exec((sent[0]!.body.headers as Record<string, string>)["List-Unsubscribe"]!)![1]!), t = link.searchParams.get("t")!;
  expect(link.searchParams.get("u")).toBe(m.user); expect(mayTurnOff(m.user!, t)).toBe(true); expect(mayTurnOff("6b2ad694801b952135793691", t)).toBe(false); expect(mayTurnOff(m.user!, "")).toBe(false);
  vi.stubEnv("AUTH0_SECRET", ""); expect(mayTurnOff(m.user!, "")).toBe(false); expect(mayTurnOff(m.user!, t)).toBe(false);
});
test("many people get one each, a hundred in a request, and without a key nothing is sent", async () => {
  const sent = catchMail(); await sendEmailBatch([...Array.from({ length: 150 }, (_, i) => ({ ...m, to: `${i}@example.com` })), { ...m, to: "aethria@codecitadel.in" }]);
  expect(sent.map((s) => (s.body as unknown as unknown[]).length)).toEqual([100, 50]); expect(sent[0]!.url).toMatch(/\/emails\/batch$/);
  vi.stubEnv("RESEND_API_KEY", ""); expect(emailConfigured()).toBe(false); expect(await sendEmail(m)).toBe(false); expect(sent).toHaveLength(2);
});
