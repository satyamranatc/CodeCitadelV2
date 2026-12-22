import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { CareerClosed } from "@/components/career-bits";
import { InterviewSetup } from "@/components/interview-setup";
import { PageHeader } from "@/components/ui";
import { openCareer } from "@/server/career/access";
import { myResumes } from "@/server/career/resumes";
export const metadata: Metadata = { title: "Practice interview" };

export default async function NewInterview({ searchParams }: PageProps<"/career/interview">) {
  const user = await openCareer(), { resume } = await searchParams;
  if (!user) return <CareerClosed />;
  return <div className="max-w-3xl"><PageHeader title="Practice interview" art={<RoadArt name="bubble" />} lead="The questions follow what you say, and you get a report at the end." /><InterviewSetup resumes={(await myResumes(user)).map(({ id, file, role }) => ({ id, file, role }))} chosen={typeof resume === "string" ? resume : ""} /></div>;
}
