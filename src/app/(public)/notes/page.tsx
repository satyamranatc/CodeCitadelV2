import type { Metadata } from "next";
import Link from "@/components/link";
import { PublicPage, ReadNext } from "@/components/public-page";
import { GROUPS, isReady, notesFor, SUBJECTS } from "@/lib/notes";
import { ORG, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = seo({ path: "/notes", title: "Programming Notes by Subject and Chapter", description: `Free programming notes from The Prime Step, arranged by chapter: Python, Java, C, C++, web development, SQL, Power BI, AI, DevOps and more. ${SUBJECTS.length} subjects, no sign-in.` });

export default function Notes() {
  return (
    <PublicPage trail={[["Home", "/"], ["Notes", "/notes"]]} h1="Notes" intro={["Sixteen subjects, chapter by chapter, free to read without signing in. Python and SQL are ready now. The other chapters are laid out, and the writing is being added one subject at a time."]}
      graph={[{ "@type": "CollectionPage", "@id": `${SITE_URL}/notes#page`, url: `${SITE_URL}/notes`, name: "Programming notes", inLanguage: "en-IN", publisher: ORG }]}>
      <div className="mt-14 space-y-14 sm:mt-20 sm:space-y-20">{GROUPS.map(([name, slugs]) => (
        <section key={name} className="grid gap-x-12 gap-y-4 border-t border-line pt-6 lg:grid-cols-[14rem_1fr]">
          <h2 className="pt-2 text-lg text-muted">{name}</h2>
          <ul className="grid gap-x-12 gap-y-1 sm:grid-cols-2">{slugs.map((s) => notesFor(s)!).map((s) => (
            <li key={s.slug}><Link href={`/notes/${s.slug}`} className="group block py-3"><span className="block text-[2rem] leading-[1.1] font-semibold tracking-[-0.025em] transition-colors [font-stretch:118%] group-hover:text-brand-strong sm:text-[2.6rem]">{s.name}</span><span className="num mt-1 block text-muted">{s.chapters.length} chapters{s.slug === "devops" ? ", with guides to read now" : isReady(s) && ", ready to read"}</span></Link></li>
          ))}</ul>
        </section>
      ))}</div>
      <ReadNext title="While the notes are written" items={[{ href: "/notes/python", title: "Python notes", about: "From your first print to FastAPI, testing and interview questions, with code you can run on the page." }, { href: "/notes/sql", title: "SQL notes", about: "From your first table to window functions and interview questions, with every query run on MySQL." }, { href: "/practice", title: "Practice problems", about: "52 solved problems in Python, Java, JavaScript, SQL and DSA." }]} />
    </PublicPage>
  );
}
