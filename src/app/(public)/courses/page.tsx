import type { Metadata } from "next";
import Link from "@/components/link";
import { PublicPage, ReadNext } from "@/components/public-page";
import { COURSES, sizeOf } from "@/lib/courses";
import { seo } from "@/lib/seo";

export const metadata: Metadata = seo({ path: "/courses", title: "Programming Course Syllabuses and Roadmaps", description: "Compare 11 programming courses before you join one. See what is taught in Python, Java, web development, React, AI, C and C++, class by class and in what order." });

const GROUPS: [string, string, string[]][] = [
  ["Start here", "No experience needed.", ["python", "web-development", "java"]],
  ["One skill at a time", "For when you only need one part of the web.", ["html", "css", "javascript"]],
  ["After the basics", "Each of these expects you to know a language already.", ["react", "spring-boot", "ai"]],
  ["For college and contests", "Closer to the machine.", ["c", "cpp"]],
];

export default function Courses() {
  return (
    <PublicPage trail={[["Home", "/"], ["Courses", "/courses"]]} h1="Know what you'll learn before you start" intro={["These are the syllabuses and roadmaps for coding courses at The Prime Step, Indore. Open one to see each class or module in order."]}>
      <div className="mt-14 space-y-14 sm:mt-20">{GROUPS.map(([name, about, slugs]) => (
        <section key={name} className="grid gap-x-12 gap-y-5 lg:grid-cols-[18rem_1fr]">
          <div><h2 className="text-2xl">{name}</h2><p className="mt-1 text-muted">{about}</p></div>
          <ul className="border-b border-line">{slugs.map((s) => COURSES.find((c) => c.slug === s)!).map((c) => (
            <li key={c.slug} className="border-t border-line"><Link href={`/courses/${c.slug}`} className="group flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-5"><h3 className="text-2xl group-hover:text-brand-strong sm:text-3xl">{c.name}</h3><span className="num text-lg text-muted">{sizeOf(c)}</span></Link></li>
          ))}</ul>
        </section>
      ))}</div>
      <ReadNext title="Not sure yet?" items={[
        { href: "/practice", title: "Try some problems", about: "Solve a few beginner programs and see which language you enjoy." },
        { href: "/callback", title: "Ask for a call", about: "Tell us your goal and someone from the institute will talk it through with you." },
      ]} />
    </PublicPage>
  );
}
