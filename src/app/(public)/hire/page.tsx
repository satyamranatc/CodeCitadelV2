import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { seo } from "@/lib/seo";
import { CallbackForm } from "../callback/form";
export const metadata: Metadata = seo({ path: "/hire", title: "Hire from CodeCitadel", description: "Tell us who you are looking for. The Prime Step, Indore will introduce students whose work you can see for yourself." });
export default function Page() {
  return (
    <div className="mx-auto grid grid-cols-1 max-w-5xl items-start gap-x-16 gap-y-10 px-4 py-12 lg:grid-cols-[1fr_26rem] lg:py-16">
      <div><RoadArt name="rocket" className="size-28" /><h1 className="mt-6 text-4xl leading-tight sm:text-5xl">Hire people who have already built things</h1><p className="mt-4 max-w-[48ch] text-lg text-muted">Our students learn at The Prime Step in Indore. Tell us the role, and we call you back with people who fit it.</p>
        <ul className="mt-8 space-y-5">{[["You see their work", "Projects, code and exams, not only a resume."], ["We know them", "Their teachers have taught them for months and can speak for them."], ["You choose", "Meet them, test them, and decide in your own way."]].map(([a, b]) => <li key={a} className="border-l-4 border-gold-mark pl-4"><p className="text-lg font-semibold">{a}</p><p className="text-muted">{b}</p></li>)}</ul></div>
      <CallbackForm hiring />
    </div>
  );
}
