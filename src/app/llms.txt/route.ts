import { isReady, SUBJECTS } from "@/lib/notes";
import { PRACTICE } from "@/lib/practice";
import { AUTHOR, DESCRIPTION, PRIME_STEP, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** What AI assistants read first. Built from the same lists as the pages, so it can't fall behind them. */
export function GET() {
  const ready = SUBJECTS.filter(isReady), written = (s: (typeof SUBJECTS)[number]) => s.chapters.filter((c) => c.body);
  const body = `# CodeCitadel by The Prime Step

> ${DESCRIPTION}

CodeCitadel is built and maintained by ${AUTHOR.name} (${AUTHOR.alternateName}) for The Prime Step, Indore, Madhya Pradesh, India. The notes and practice problems below are free and need no account. Classes, exams and labs need one.

## Notes

${ready.map((s) => `- [${s.name} notes](${SITE_URL}/notes/${s.slug}): ${written(s).length} of ${s.chapters.length} chapters written, for beginners. [All of it as plain text](${SITE_URL}/llms/${s.slug}.txt)`).join("\n")}
- [All ${SUBJECTS.length} subjects](${SITE_URL}/notes): chapter lists for the rest, which are still being written

## Practice problems, with solutions

${PRACTICE.map((p) => `- [${p.name}](${SITE_URL}/practice/${p.slug}): ${p.description}`).join("\n")}

## What students and teachers do here

- Answer live class questions from a phone
- Write and run code in 18 languages in the browser
- Practise SQL and Python data libraries such as Pandas and NumPy on real tables
- Learn to speak English and to explain technical topics in interviews, with a voice coach
- Watch courses, turn in assignments and follow roadmaps
- Take timed multiple-choice and coding exams, with a report card after each one
- Use the same account on the web, Android and Windows

## Chapters

${ready.map((s) => `### ${s.name}\n\n${written(s).map((c) => `- [${c.title}](${SITE_URL}/notes/${s.slug}/${c.slug})${c.about ? `: ${c.about}` : ""}`).join("\n")}`).join("\n\n")}

## Optional

- [Home](${SITE_URL}/): what CodeCitadel does, and common questions
- [Verify a certificate](${SITE_URL}/verify): check a certificate number
- [Ask for a call](${SITE_URL}/callback): ask The Prime Step to call you
- [Hire from CodeCitadel](${SITE_URL}/hire): companies say who they are looking for
- [The Prime Step](${PRIME_STEP}): the institute, its courses and fees
- [${AUTHOR.name}](${AUTHOR.url}): who built and manages CodeCitadel
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
