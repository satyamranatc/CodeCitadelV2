import { describe, expect, it } from "vitest";
import { buildQuestionDraftPrompt, STRICT_DIRECTION_RULES } from "@/lib/ai-question-prompt";

describe("AI exam question drafting prompt", () => {
  it("depends strictly on the teacher's Draft questions with AI inputs and excludes exam Subject / Coding language metadata", () => {
    const prompt = buildQuestionDraftPrompt({
      topic: "Only CSS Flexbox justify-content and align-items. No JavaScript.",
      takeMcq: 5,
      takeCode: 2,
      difficulty: "medium",
    });

    expect(prompt).toContain("Only CSS Flexbox justify-content and align-items. No JavaScript.");
    expect(prompt).toContain("Difficulty: medium.");
    expect(prompt).toContain("Write 5 multiple-choice questions and 2 coding questions.");
    expect(prompt).toContain("Strictly follow ONLY the teacher's direction above.");
    expect(prompt).not.toMatch(/^Subject:/m);
    expect(prompt).not.toMatch(/Coding language:/i);
    expect(STRICT_DIRECTION_RULES).toContain("Depend ONLY on the teacher's exact topic");
  });

  it("includes prior questions to avoid repeating when provided", () => {
    const prompt = buildQuestionDraftPrompt({
      topic: "SQL WHERE clause only",
      takeMcq: 3,
      takeCode: 0,
      difficulty: "easy",
      avoid: ["Which keyword filters rows in SQL?"],
    });

    expect(prompt).toContain("Which keyword filters rows in SQL?");
    expect(prompt).toContain("Write 3 multiple-choice questions and 0 coding questions.");
  });
});
