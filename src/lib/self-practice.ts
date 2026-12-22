/** "Try by yourself": the same five steps in every subject. They stay open for good, and every result is kept. */
export const LEVELS = [
  { level: 1, label: "Beginner", about: "The first ideas, one at a time.", difficulty: "easy" },
  { level: 2, label: "Basic", about: "Small programs and everyday questions.", difficulty: "easy" },
  { level: 3, label: "Intermediate", about: "Ideas used together.", difficulty: "medium" },
  { level: 4, label: "Advanced", about: "Harder problems, with less help.", difficulty: "hard" },
  { level: 5, label: "Master", about: "What an interviewer would ask.", difficulty: "hard" },
] as const;

const tidy = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
/** "Python Programming" belongs to "Python", but "JavaScript" does not belong to "Java". */
export function sameSubject(a: string, b: string) {
  const x = tidy(a), y = tidy(b);
  return x !== "" && y !== "" && (x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `));
}

export interface LevelTry { level?: number; status: string; passed: boolean }
/** The five levels of one subject, each with its exam if it has been made. A published one wins over a draft of the same level. */
export function levelsOf<T extends LevelTry>(rows: T[]) {
  const steps = LEVELS.map((l) => { const own = rows.filter((r) => r.level === l.level); return { ...l, row: own.find((r) => r.status === "published") ?? own[0] ?? null }; });
  const passed = steps.filter((s) => s.row?.passed).length;
  /** The first open level not passed yet: where the student goes next. */
  const next = steps.find((s) => s.row?.status === "published" && !s.row.passed)?.level ?? null;
  return { steps, passed, ready: steps.filter((s) => s.row?.status === "published").length, next };
}
