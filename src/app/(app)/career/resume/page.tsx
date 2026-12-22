import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { CareerClosed } from "@/components/career-bits";
import { ResumeForm } from "@/components/resume-form";
import { PageHeader } from "@/components/ui";
import { openCareer } from "@/server/career/access";
import { myResumes } from "@/server/career/resumes";
export const metadata: Metadata = { title: "Check your resume" };

export default async function CheckResume() {
  const user = await openCareer();
  if (!user) return <CareerClosed />;
  return <div className="max-w-2xl"><PageHeader title="Check your resume" art={<RoadArt name="books" />} lead="You get a score, the mistakes to fix and better wording for weak lines." /><ResumeForm lastRole={(await myResumes(user))[0]?.role ?? ""} /></div>;
}
