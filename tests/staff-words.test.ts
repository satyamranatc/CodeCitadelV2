import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

/** Pages a teacher or management also opens. Words about being a student must sit behind a check of the role. */
const SHARED: [file: string, words: string[]][] = [
  ["src/components/messenger.tsx", ["AI study friend", "Write to a classmate", "a classmate, teacher", "Ask a doubt or plan"]],
  ["src/components/office-forms.tsx", ["you're learning or building"]],
  ["src/app/(app)/interview-prep/page.tsx", ["Tick them off"]],
  ["src/app/(app)/settings/page.tsx", ["Only for marks", "Your classes, answers, marks"]],
];
it.each(SHARED)("%s keeps student words for students", (file, words) => {
  const lines = readFileSync(file, "utf8").split("\n");
  for (const w of words) {
    const line = lines.find((l) => l.includes(w));
    expect(line, `${w} is still in the file`).toBeDefined();
    expect(line!.slice(0, line!.indexOf(w)), `${w} is shown to everyone`).toMatch(/(staff|student)\b[^?]*\?/);
  }
});
