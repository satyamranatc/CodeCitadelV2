import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/link";
import { ChevronLeft } from "@/components/icons";
import { FindTopic } from "@/components/notes-find";
import { NotesRoad } from "@/components/notes-progress";
import { RoadArt } from "@/components/roadmap-art";
import { exampleOf, isReady, listOf, LOOKS, notesFor, SUBJECTS } from "@/lib/notes";
import { bodyFor } from "@/lib/notes-body";
import { crumbs, JsonLd, PERSON, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => SUBJECTS.map((s) => ({ subject: s.slug }));
export async function generateMetadata({ params }: PageProps<"/notes/[subject]">): Promise<Metadata> {
  const s = notesFor((await params).subject);
  if (!s) return {};
  const first = s.chapters.slice(0, 3).map((c) => c.title).join(", ");
  return seo({ path: `/notes/${s.slug}`, ownCard: true, index: isReady(s) || s.chapters.some((c) => c.guides?.length),
    title: s.slug === "devops" ? "DevOps Notes for Beginners: Linux to Kubernetes" : s.slug === "git" ? "Git and GitHub Notes for Beginners, With a Cheat Sheet" : s.slug === "java-advanced" ? "Advanced Java Notes After OOP, Ready for Spring Boot" : s.slug === "power-bi-dax" ? "Power BI DAX Notes for Beginners, With Diagrams" : s.slug === "pyspark" ? "PySpark Notes for Beginners, With a Real Project" : s.slug === "pandas" ? "Pandas, NumPy and Matplotlib Notes for Beginners" : s.slug === "excel" ? "Excel Notes for Beginners, With Screenshots and Practice File" : s.slug === "tally" ? "TallyPrime Notes for Beginners, With GST and a Full Project" : s.slug === "networking" ? "Networking Notes for Web Developers, With Diagrams" : isReady(s) ? `${s.name} Notes for Beginners, With Diagrams` : `${s.name} Notes: ${s.chapters.length} Chapters`,
    description: s.slug === "devops" ? "DevOps notes in 26 chapters by Satyam Rana: Linux, AWS, Nginx, Docker, Kubernetes, CI/CD, Terraform and Grafana, in plain English, with drawings and a cheat sheet." : s.slug === "git" ? "Git notes in 10 chapters: commits, undoing, branches, merge conflicts, GitHub, pull requests, rebase and rescue. Real terminal output, drawings and a cheat sheet." : s.slug === "pandas" ? `Python for data in ${s.chapters.length} chapters: NumPy, pandas, Matplotlib, Seaborn, Plotly, statistics, Polars, DuckDB and projects, with real output. Free to read.` : s.slug === "excel" ? "Excel notes in 28 chapters, from the first cell to data analysis: formulas, XLOOKUP, PivotTables, charts and a dashboard. Real screenshots and a file to practise on." : s.slug === "tally" ? "Tally notes in 30 chapters: debit and credit in plain words, TallyPrime vouchers, stock, GST, TDS, bank and payroll, and one full month of a shop with answers." : `${s.name} notes in ${s.chapters.length} chapters, starting with ${first}. Free to read, from The Prime Step, Indore.` });
}

export default async function SubjectNotes({ params }: PageProps<"/notes/[subject]">) {
  const s = notesFor((await params).subject);
  if (!s) notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 pt-4 pb-20 sm:px-8 sm:pt-6">
      <div className="mb-3"><Link href={listOf(s)} className="-ml-1 inline-flex min-h-11 items-center gap-1 pr-3 font-medium text-brand-strong"><ChevronLeft aria-hidden className="size-5.5" />All subjects</Link></div>
      <header className="flex items-center gap-8 rounded-3xl bg-brand-soft p-5 sm:p-9"><div className="min-w-0 flex-1">
        <h1 className="text-4xl leading-[1.06] tracking-[-0.025em] sm:text-6xl">{s.name}{!s.name.includes(" for ") && " notes"}</h1>
        <p className="mt-4 max-w-[46ch] text-xl">{LOOKS[s.slug]![1]}</p>
        <p className="mt-3 max-w-[60ch] text-muted">{s.slug === "devops" ? `${s.chapters.length} chapters along one road: from your first command on a server to an app that ships itself, watches itself and heals itself. Each idea comes with an everyday example, a drawing, and files you can use.`
          : isReady(s) ? `${s.chapters.length} chapters that start ${s.slug === "java-advanced" ? "right after OOP and end where Spring Boot begins" : "from zero and go all the way to interview questions"}. Each idea comes with an everyday example, a drawing, and ${s.slug === "sql" ? "queries" : s.slug === "excel" ? "the exact clicks" : s.slug === "tally" ? "the exact keys" : s.slug === "power-bi-dax" ? "formulas" : s.slug === "networking" || s.slug === "git" ? "commands" : "code"}${["sql", "python", "java-advanced", "pandas"].includes(s.slug) ? " you can run on the page" : s.slug === "pyspark" ? " to paste into a free notebook" : s.slug === "networking" || s.slug === "git" ? " to try on your own computer" : s.slug === "excel" ? ", shown on real screenshots" : s.slug === "tally" ? " to press" : " to read along with"}.`
          : `${s.chapters.length} chapters, in the order they make sense. The notes are coming soon. Until then, this shows what each chapter will cover.`}</p>
      </div><RoadArt name={LOOKS[s.slug]![0]} className="size-44 shrink-0 max-md:hidden lg:size-52" /></header>
      <FindTopic subject={s.slug} name={s.name} example={exampleOf(s)} className="mt-6 max-w-xl" />
      <NotesRoad subject={s.slug} name={s.name} stops={s.chapters.map((c) => ({ slug: c.slug, title: c.title, about: c.about, part: c.part, topics: c.covers.length, guides: c.guides?.length ?? 0, minutes: bodyFor(s.slug, c.slug)?.minutes ?? 0 }))} />
      <JsonLd graph={[crumbs([["Home", "/"], ["Notes", "/notes"], [s.name, `/notes/${s.slug}`]]), ...(s.slug === "devops" ? [{ "@type": "CollectionPage", "@id": `${SITE_URL}/notes/devops#page`, url: `${SITE_URL}/notes/devops`, name: "DevOps notes", inLanguage: "en-IN", author: PERSON }] : [])]} />
    </div>
  );
}
