/** Turns spreadsheet rows into questions. Accepts the same column names as the original importer. */
export interface ImportedQuestion {
  question: string; questionType: "text" | "practical"; codeSnippet: string;
  options: { id: string; text: string }[]; correctAnswer: string;
  testCases: { input: string; output: string; isSample: boolean }[];
  marks: number; negativeMark: number; difficulty: "easy" | "medium" | "hard"; explanation: string;
}
export type RowResult = { ok: true; question: ImportedQuestion } | { ok: false; reason: string };

const clean = (k: string) => k.replace(/^﻿/, "").trim().toLowerCase().replace(/[\s_-]/g, "");

export function parseRow(row: Record<string, unknown>): RowResult {
  const cells = new Map(Object.entries(row).map(([k, v]) => [clean(k), String(v ?? "").trim()]));
  const get = (...names: string[]) => names.map((n) => cells.get(n)).find(Boolean) ?? "";

  const question = get("question", "questiontext", "q", "prompt", "problem", "problemstatement", "title");
  if (!question) return { ok: false, reason: "no question text" };

  const type = get("type", "questiontype", "format", "kind").toLowerCase();
  const diff = get("difficulty", "level", "diff").toLowerCase();
  const difficulty = (["easy", "medium", "hard"].includes(diff) ? diff : "medium") as ImportedQuestion["difficulty"];
  const marks = Number(get("marks", "mark", "score", "points"));
  const base = {
    question, difficulty, negativeMark: Math.max(0, Number(get("negativemark", "negative", "penalty")) || 0),
    explanation: get("explanation", "solution", "reason"),
    codeSnippet: get("codesnippet", "startercode", "code", "template"),
  };

  const testCases: ImportedQuestion["testCases"] = [];
  for (let i = 1; i <= 10; i++) {
    const input = get(`testinput${i}`, `input${i}`), output = get(`testoutput${i}`, `output${i}`, `expectedoutput${i}`);
    if (output) testCases.push({ input, output, isSample: testCases.length === 0 });
  }
  const letters = ["A", "B", "C", "D", "E"];
  const options = letters.map((id, i) => ({ id, text: get(`option${id.toLowerCase()}`, `option${i + 1}`, `choice${id.toLowerCase()}`, id.toLowerCase()) }));
  const filled = options.filter((o) => o.text);

  if (["practical", "code", "coding", "programming"].includes(type) || (!filled.length && testCases.length)) {
    if (!testCases.length) return { ok: false, reason: "coding question has no expected output" };
    return { ok: true, question: { ...base, questionType: "practical", options: [], correctAnswer: "", testCases, marks: marks > 0 ? marks : 5 } };
  }
  if (filled.length < 2) return { ok: false, reason: "needs at least two options" };

  const raw = get("correctanswer", "correct", "answer", "ans", "correctoption");
  const byLetter = letters.includes(raw.toUpperCase()) ? raw.toUpperCase() : "";
  const byNumber = /^[1-5]$/.test(raw) ? letters[+raw - 1] : "";
  const byText = options.find((o) => o.text && o.text.toLowerCase() === raw.toLowerCase())?.id ?? "";
  // Text wins over position: in a question whose options are numbers, "2" means the option "2".
  const correctAnswer = byText || byLetter || byNumber;
  if (!correctAnswer || !options.find((o) => o.id === correctAnswer)?.text)
    return { ok: false, reason: raw ? `answer "${raw}" matches no option` : "no correct answer given" };

  return { ok: true, question: { ...base, questionType: "text", options: filled, correctAnswer, testCases: [], marks: marks > 0 ? marks : 1 } };
}
