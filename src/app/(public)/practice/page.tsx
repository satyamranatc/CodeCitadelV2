import type { Metadata } from "next";
import Link from "@/components/link";
import { PublicPage, ReadNext } from "@/components/public-page";
import { RoadArt } from "@/components/roadmap-art";
import { PRACTICE, PRACTICE_ART, problemsIn } from "@/lib/practice";
import { seo } from "@/lib/seo";

export const metadata: Metadata = seo({ path: "/practice", title: "Coding Practice for Beginners, Solved and Explained", description: "52 coding practice problems in Python, Java, JavaScript, SQL and DSA. Try each one, then check your answer, its real output and why it works. Free, no sign-in." });

export default function Practice() {
  return (
    <PublicPage trail={[["Home", "/"], ["Practice", "/practice"]]} art="target" h1="Solve it first. Then look." intro={["Pick a subject and write your own answer before you open ours. Every solution on these pages was run, and the output you see is what it printed."]}>
      <ul className="mt-10 grid grid-cols-1 gap-4 sm:mt-14 sm:grid-cols-2 sm:gap-5">{PRACTICE.map((p) => (
        <li key={p.slug}><Link href={`/practice/${p.slug}`} className="lift group flex h-full items-start gap-5 rounded-3xl border border-line bg-surface p-5 sm:p-7">
          <div className="min-w-0 flex-1"><h2 className="text-3xl leading-tight group-hover:text-brand-strong sm:text-4xl">{p.name}</h2><span className="num mt-2 block font-semibold">{problemsIn(p).length} problems</span><span className="mt-1 block text-muted">{p.groups.map((g) => g.name).join(", ")}</span></div>
          <RoadArt name={PRACTICE_ART[p.slug] ?? "blocks"} className="-mt-2 size-24 shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3 sm:size-32" />
        </Link></li>
      ))}</ul>
      <ReadNext title="Want the lessons too?" items={[{ href: "/notes", title: "Notes", about: "Every subject and its chapters, with written notes being added." }]} />
    </PublicPage>
  );
}
