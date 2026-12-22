/** Reads the short way subjects are written in data/more-subjects.txt: `#` a subject, then `title | about | topic; topic`, `@` an assignment, `=` a part of it, `+` its bonus. */
export function readSubjects(text: string) {
  return text.split(/^# /m).slice(1).map((block) => {
    const [body, ...tasks] = block.trim().split(/^@ /m), [head, ...levels] = body!.trim().split("\n"), [name, code] = head!.split(" | ") as [string, string];
    return {
      name, modules: levels.filter(Boolean).map((l) => l.split(" | ")).map(([title, description, steps], i) => ({ title: title!, description: description!, order: i + 1, roadmapSteps: steps!.split("; ") })),
      assignments: tasks.map((task, n) => {
        const [first, ...lines] = task.trim().split("\n"), [title, topics, objective, level = "Beginner"] = first!.split(" | "), of = (mark: string) => lines.filter((l) => l.startsWith(mark)).map((l) => l.slice(2).split(" | ")), no = String(n + 1).padStart(2, "0");
        return {
          code: `${code}-${no}`, title: `${name} – Assignment ${no}: ${title}`, topics: topics!, level: level as "Beginner" | "Intermediate" | "Advanced", order: n + 1, objective: objective!,
          parts: of("= ").map(([title, tasks], i) => ({ title: `Part ${i + 1}: ${title}`, tasks: tasks!.split("; ") })),
          guidelines: ["Do the parts in order.", "Write in your own words, and say where you got help.", "Share a link to your work when you submit."], bonusChallenge: of("+ ")[0]![0]!, learningGoal: objective!,
        };
      }),
    };
  });
}

type Text = ReturnType<typeof readSubjects>[number];
interface Kept { modules?: { title: string; description?: string; order?: number; roadmapSteps?: string[] }[]; assignments?: unknown[] | null }
/** What an old subject is missing. Null once it has a single topic, because then a person has worked on it. Nothing already written is replaced. */
export function gaps(old: Kept, text: Text) {
  const has = old.modules ?? [], same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  if (has.some((m) => m.roadmapSteps?.length)) return null;
  const filled = has.map((m) => { const t = text.modules.find((x) => same(x.title, m.title)); return t ? { ...m, description: m.description || t.description, roadmapSteps: t.roadmapSteps } : m; });
  const extra = text.modules.filter((t) => !has.some((m) => same(m.title, t.title))).map((t, i) => ({ ...t, order: has.length + i + 1 }));
  return { modules: [...filled, ...extra], ...(!old.assignments?.length && { assignments: text.assignments }) };
}
