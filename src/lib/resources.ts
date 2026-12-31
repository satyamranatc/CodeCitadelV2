import "server-only";
import { INTERVIEW_TRACKS } from "./interview-bank";
import { isReady, LOOKS, SUBJECTS } from "./notes";
import { PATHS } from "./path";
import { ROADMAPS } from "./roadmaps";
import type { Resource } from "./share";

const notes = SUBJECTS.filter(isReady);
/** Everything written into this site that staff can hand to a student. It holds whole question banks, so only the server reads it. */
export const RESOURCES: Resource[] = [
  ...notes.map((s): Resource => ({ href: `/notes/${s.slug}`, title: `${s.name} notes`, about: LOOKS[s.slug]?.[1] ?? "", kind: "Notes", art: LOOKS[s.slug]?.[0] ?? "books" })),
  ...INTERVIEW_TRACKS.map((t): Resource => ({ href: `/interview-prep/${t.slug}`, title: `${t.shortTitle} interview questions`, about: `${t.questions.length} questions with answers.`, kind: "Interview", art: t.art })),
  { href: "/career/interview", title: "Practice interview", about: "Talk with an interviewer and get a report.", kind: "Interview", art: "bubble" },
  { href: "/problems", title: "Coding practice", about: "Small programs, from the first line up.", kind: "Practice", art: "lifter" },
  { href: "/design", title: "Design practice", about: "Copy real designs in HTML and CSS.", kind: "Practice", art: "palette" },
  { href: "/javascript", title: "JavaScript practice", about: "From the first line to small apps, in your browser.", kind: "Practice", art: "bolt" },
  { href: "/react", title: "React practice", about: "Real screens from small parts, with a live preview.", kind: "Practice", art: "atom" },
  { href: "/data-lab/sql", title: "SQL practice", about: "Questions on a real database.", kind: "Practice", art: "database" },
  { href: "/data-lab/python", title: "pandas and charts practice", about: "Open a messy file and find the answer.", kind: "Practice", art: "panda" },
  { href: "/exams?tab=self", title: "Tests to try alone", about: "Five levels in every subject.", kind: "Practice", art: "target" },
  { href: "/communication", title: "Speaking practice", about: "Spoken English and explaining a topic.", kind: "Practice", art: "bubble" },
  ...PATHS.map((p): Resource => ({ href: `/course/${p.id}`, title: `${p.name} course`, about: `${p.levels.length} levels, each with a small test.`, kind: "Courses", art: p.art })),
  { href: "/career/resume", title: "Resume check", about: "A score, the mistakes and better wording.", kind: "Career", art: "robot" },
  ...ROADMAPS.map((r): Resource => ({ href: `/roadmap?track=${r.id}`, title: `${r.name} roadmap`, about: r.tagline, kind: "Career", art: "rocket" })),
  { href: "/projects", title: "Project ideas", about: "Things to build for a portfolio.", kind: "Career", art: "bolt" },
  ...notes.flatMap((s) => s.chapters.filter((c) => c.body).map((c): Resource => ({ href: `/notes/${s.slug}/${c.slug}`, title: `${s.name}: ${c.title}`, about: "One chapter", kind: "Notes", art: LOOKS[s.slug]?.[0] ?? "books", deep: true }))),
];
