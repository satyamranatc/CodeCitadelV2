import type { SubjectDoc } from "./types";

/** Subjects from the original site can lack whole lists, and `lean()` fills in none of them. Read every subject through this. */
export const wholeSubject = (s: SubjectDoc): SubjectDoc => ({
  ...s, modules: (s.modules ?? []).map((m, i) => ({ ...m, order: m.order ?? i, roadmapSteps: m.roadmapSteps ?? [] })),
  assignments: (s.assignments ?? []).map((a, i) => ({ ...a, order: a.order ?? i, guidelines: a.guidelines ?? [], parts: (a.parts ?? []).map((p) => ({ ...p, tasks: p.tasks ?? [] })) })),
});
