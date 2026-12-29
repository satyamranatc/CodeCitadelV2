import { describe, expect, test } from "vitest";
import { DOMAINS } from "@/lib/news";
import { vibeForNews } from "@/lib/news-vibe";

describe("News of the Hour Hero vibe matching", () => {
  test("matches flagship companies from title, source, or summary", () => {
    expect(vibeForNews({ domain: "ai", title: "OpenAI launches faster reasoning model", summary: "New model cuts latency.", from: "OpenAI" }).key).toBe("openai");
    expect(vibeForNews({ domain: "hardware", title: "Next-gen RTX GPU architecture announced", summary: "NVIDIA introduces new chips.", from: "Tom's Hardware" }).key).toBe("nvidia");
    expect(vibeForNews({ domain: "web", title: "React 20 compiler speeds up renders", summary: "Automatic memoization.", from: "React" }).key).toBe("meta");
    expect(vibeForNews({ domain: "space", title: "ISRO prepares Gaganyaan crew test", summary: "Orbital milestone.", from: "The Hindu" }).key).toBe("space-agency");
    expect(vibeForNews({ domain: "ai", title: "Google Gemini adds live coding mode", summary: "Works in browser.", from: "Google" }).key).toBe("google");
  });

  test("falls back cleanly to every domain topic vibe with distinct gradients", () => {
    for (const d of DOMAINS) {
      const vibe = vibeForNews({
        domain: d.id,
        title: "Independent community engineering update",
        summary: "Students learn core fundamentals from scratch.",
        from: "Independent Blog",
      });
      expect(vibe.key).toBe(d.id);
      expect(vibe.gradient).toContain("linear-gradient(");
      expect(vibe.gradientAlt).toContain("linear-gradient(");
      expect(vibe.gradientAlt).not.toBe(vibe.gradient);
    }
  });
});
