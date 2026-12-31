import { createElement } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server.edge";
import { describe, expect, test, vi } from "vitest";
import { CHAT_EMOJIS, CLASSIC_EMOJI_GROUPS, CUSTOM_EMOJIS, cutEmojis, ownEmojiFor } from "@/lib/community-emojis";
import { CUSTOM_REACTION_EMOJI, REACTION_KEYS } from "@/lib/comments";
import { hasFormattingSyntax, plainWords } from "@/lib/post-format";
import { CustomEmoji, Emojis, ReactionMark } from "@/components/community-emoji";

for (const actions of ["battle", "roll", "live", "community", "messages", "classes", "groups"]) vi.doMock(`@/server/actions/${actions}`, () => ({}));
vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/" }));
const html = (text: string) => renderToStaticMarkup(createElement(Emojis, { text }));

describe("our own emojis in place of the system ones", () => {
  test("the post that started it has no system emoji left", () => {
    const post = "🚀 Latest AI News\n\n1. Breach 🔐 – code\n\n2. Meta 🤖 – audio\n\n3. Gemini Security 🛡️ – better\n\n4. AI Data Centers ⚡ – power";
    expect(cutEmojis(post).flatMap((p) => (typeof p === "string" ? [] : [p.code]))).toEqual(["rocket", "lock", "robot", "shield", "bolt"]);
    expect(cutEmojis(post).filter((p) => typeof p === "string").join("")).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(html("Shipped 🚀 today")).toMatch(/^Shipped <span role="img".*aria-label="Shipped".*<svg.*<\/span> today$/);
  });
  test("one we have no drawing for stays, and so do numbers, flags and joined emojis", () => {
    for (const same of ["Look 👀 here", "🙏", "Sad 😢", "Falling 📉", "1️⃣ first", "🇮🇳", "❤️‍🔥", "👨‍👩‍👧", "© 2026 ™", "#1 at 10:30:00", ":not_ours:", "plain words", ""]) expect(cutEmojis(same).join(""), same).toBe(same);
  });
  test("skin tones and the plain and coloured forms are the same emoji", () => {
    expect([ownEmojiFor("👍🏽"), ownEmojiFor("❤"), ownEmojiFor("❤️"), ownEmojiFor("👩🏾‍💻"), ownEmojiFor("⚙")]).toEqual(["thumb", "heart", "heart", "keyboard", "gear"]);
    expect(cutEmojis("👍🏽👍🏽 🏋️‍♂️")).toEqual([{ code: "thumb" }, { code: "thumb" }, " ", { code: "lifter" }]);
  });
  test("every code is one a post can hold, is used once, and draws something", () => {
    const codes = CUSTOM_EMOJIS.map((e) => e.code), signs = CUSTOM_EMOJIS.flatMap((e) => e.is ?? []);
    expect(new Set(codes).size).toBe(codes.length); expect(new Set(signs).size).toBe(signs.length);
    for (const e of CUSTOM_EMOJIS) {
      expect(cutEmojis(`a :${e.code}: b`), e.code).toEqual(["a ", { code: e.code }, " b"]);
      expect(renderToStaticMarkup(createElement(CustomEmoji, { code: e.code })), e.code).toMatch(/<svg.*<(path|rect|circle|text)/);
      for (const sign of e.is ?? []) expect(cutEmojis(sign), sign).toEqual([{ code: e.code }]);
    }
  });
  test("every reaction is ours", () => {
    for (const kind of REACTION_KEYS) { expect(CUSTOM_REACTION_EMOJI[kind], kind).toBeTruthy(); expect(renderToStaticMarkup(createElement(ReactionMark, { kind })), kind).toContain("<svg"); }
  });
  test("previews keep the codes they can draw, notices drop them, and a system emoji offers a preview", () => {
    expect(plainWords("**Shipped** :rocket: it")).toBe("Shipped it"); expect(plainWords("**Shipped** :rocket: it", true)).toBe("Shipped :rocket: it");
    expect(hasFormattingSyntax("Shipped 🚀")).toBe(true); expect(hasFormattingSyntax("Look 👀")).toBe(false);
    // The picker still finds something for everyday names.
    expect(CLASSIC_EMOJI_GROUPS.flatMap((g) => g.items).filter(([em]) => !ownEmojiFor(em)).length).toBeGreaterThan(5);
  });
  test("a card that slides in shows them too, though its drawings arrive after it", async () => {
    const { NewsCard } = await import("@/components/news-cards"), n = { id: "1", kind: "reply", from: { id: "a", name: "Ishita Jain", role: "student" }, post: "p", mine: true, text: "So good 🚀 🙏", at: new Date().toISOString(), isNew: true };
    const page = await renderToReadableStream(createElement(NewsCard, { b: { n, people: ["a"] } as never, close: () => {} })); await page.allReady;
    const out = await new Response(page).text(); expect(out).toContain('aria-label="Shipped"'); expect(out).toContain("🙏");
  });
  test("the chat offers no two that look the same, and sends ones the phone app can show", () => {
    const all = CHAT_EMOJIS.flatMap((g) => g.items), looks = all.map((e) => ownEmojiFor(e) ?? e);
    expect(new Set(looks).size).toBe(looks.length); for (const e of all) expect(e, e).toMatch(/^\p{Extended_Pictographic}/u);
    expect(all.filter((e) => ownEmojiFor(e)).length).toBeGreaterThan(all.length / 2);
  });
  test("class posts, class comments and the class card show them, with names and links still working", async () => {
    const { RichInline } = await import("@/components/community"), { ClassCard } = await import("@/components/news-cards"), { Comments } = await import("@/components/stream");
    const post = renderToStaticMarkup(createElement(RichInline, { text: "Test on Monday 📚 @Aarav Sharma **be ready 🔥** see https://example.com 🙏", mentions: [{ name: "Aarav Sharma", href: "/community/people/a" }] }));
    expect(post.match(/data-emoji/g)).toHaveLength(2); expect(post).toContain(">@Aarav Sharma</a>"); expect(post).toContain('href="https://example.com'); expect(post).toContain("🙏");
    const talk = renderToStaticMarkup(createElement(Comments, { classId: "c", parent: "p", canComment: false, items: [{ id: "1", author: "Diya", text: "Thank you ❤️", at: "2026-12-31T08:00:00.000Z", canDelete: false }] }));
    expect(talk).toContain("data-emoji"); expect(talk).not.toContain("❤");
    const card = await renderToReadableStream(createElement(ClassCard, { n: { id: "1", classId: "c", className: "Python", from: { name: "Kavita Joshi" }, text: "Results are out 🏆" }, close: () => {} })); await card.allReady;
    const out = await new Response(card).text(); expect(out).toContain("data-emoji"); expect(out).toContain("Results are out");
  });
});
