export interface QuestionDraftPromptInput {
  topic: string;
  takeMcq: number;
  takeCode: number;
  difficulty: string;
  avoid?: readonly string[];
}

export const STRICT_DIRECTION_RULES = [
  "Strict adherence to the teacher's direction:",
  "- Depend ONLY on the teacher's exact topic, lecture notes, constraints, and instructions provided below.",
  "- Stay 100% within the exact scope, concepts, and rules requested by the teacher. Never introduce outside topics or extra chapters.",
  "- If the teacher sets explicit boundaries (e.g. 'only X', 'no Y', specific syntax, or specific format), obey every boundary strictly.",
  "- For coding questions, use the exact programming language, stack, or format specified or implied in the teacher's direction.",
].join("\n");

/**
 * Builds the AI drafting prompt strictly from the "Draft questions with AI" inputs
 * (teacher's topic/notes, MCQ count, coding count, difficulty, and dedupe list).
 * Exam-level metadata like Subject and Language for coding questions are intentionally excluded
 * because they are only for student clarity.
 */
export function buildQuestionDraftPrompt({
  topic,
  takeMcq,
  takeCode,
  difficulty,
  avoid = [],
}: QuestionDraftPromptInput): string {
  const seen = avoid.length
    ? `\nStudents have already had these questions. Don't repeat any of them, not even in other words or with other names. Test another idea, or the same idea in a new situation:\n${avoid.map((q) => `- ${q}`).join("\n")}`
    : "";

  return `Difficulty: ${difficulty}.
Teacher's exact direction (topic or lecture notes):
"""
${topic.slice(0, 12000)}
"""
Strictly follow ONLY the teacher's direction above. Do not bring in outside topics or unrequested languages.
Write ${takeMcq} multiple-choice questions and ${takeCode} coding questions.${seen}
Return {"mcq": [multiple-choice questions], "coding": [coding questions]}. Use an empty array for a count of 0.`;
}
