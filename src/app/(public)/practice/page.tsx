import type { Metadata } from "next";
import Link from "@/components/link";
import { PublicPage, ReadNext } from "@/components/public-page";
import { PRACTICE, problemsIn } from "@/lib/practice";
import { seo } from "@/lib/seo";

export const metadata: Metadata = seo({ path: "/practice", title: "Coding Practice for Beginners, Solved and Explained", description: "52 coding practice problems in Python, Java, JavaScript, SQL and DSA. Try each one, then check your answer, its real output and why it works. Free, no sign-in." });

export default function Practice() {
  return (
    <PublicPage trail={[["Home", "/"], ["Practice", "/practice"]]} h1="Solve it first. Then look." intro={["Pick a subject and write your own answer before you open ours. Every solution on these pages was run, and the output you see is what it printed."]}>
      <ul className="mt-14 border-b border-line sm:mt-20">{PRACTICE.map((p) => (
        <li key={p.slug} className="border-t border-line"><Link href={`/practice/${p.slug}`} className="group grid gap-x-12 gap-y-2 py-7 lg:grid-cols-[18rem_1fr_auto] lg:items-baseline">
          <h2 className="text-3xl group-hover:text-brand-strong">{p.name}</h2><p className="max-w-[64ch] text-muted">{p.groups.map((g) => g.name).join(" · ")}</p><span className="num text-lg text-muted">{problemsIn(p).length} problems</span>
        </Link></li>
      ))}</ul>
      <ReadNext title="Want the lessons too?" items={[{ href: "/courses", title: "Course syllabuses", about: "What each class covers, from the first day to the final project." }, { href: "/notes", title: "Notes", about: "Every subject and its chapters, with written notes being added." }]} />
    </PublicPage>
  );
}
