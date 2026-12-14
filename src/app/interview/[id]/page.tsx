import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { InterviewRoom } from "@/components/interview-room";
import { openCareer } from "@/server/career/access";
import { interviewFor, roomView } from "@/server/career/interviews";
export const metadata: Metadata = { title: "Interview" };

/** The interview has the whole window, without the menu, like a live class. */
export default async function Interview({ params }: PageProps<"/interview/[id]">) {
  const user = await openCareer(), { id } = await params;
  if (!user) redirect("/career");
  const d = await interviewFor(user, id);
  if (!d) notFound();
  if (d.status !== "active") redirect(`/career/interview/${id}`);
  return <InterviewRoom initial={roomView(d)} />;
}
