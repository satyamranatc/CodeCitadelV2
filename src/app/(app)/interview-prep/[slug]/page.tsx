import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InterviewList } from "@/components/interview-prep";
import { RoadArt } from "@/components/roadmap-art";
import { Choices, LinkButton, PageHeader } from "@/components/ui";
import { getInterviewTrack, INTERVIEW_TRACKS } from "@/lib/interview-bank";
import { isStaffRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const track = getInterviewTrack((await params).slug);
  return { title: track ? `${track.title} · Interview Prep` : "Interview Prep" };
}

export default async function InterviewTrackPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requirePageUser();
  const track = getInterviewTrack((await params).slug);
  if (!track) notFound();

  return (
    <>
      <PageHeader title={track.title} art={<RoadArt name={track.art} />} lead={track.subtitle}>
        <LinkButton href="/interview-prep" variant="secondary">
          All tracks
        </LinkButton>
      </PageHeader>

      <div className="mb-6">
        <Choices
          label="Interview tracks"
          items={INTERVIEW_TRACKS.map((t) => ({
            href: `/interview-prep/${t.slug}`,
            label: t.shortTitle,
            on: t.slug === track.slug,
          }))}
        />
      </div>

      <InterviewList slug={track.slug} questions={track.questions} revise={!isStaffRole(user.role)} />
    </>
  );
}
