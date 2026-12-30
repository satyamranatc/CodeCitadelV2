import type { Metadata } from "next";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { PageHeader, Panel } from "@/components/ui";
import { INTERVIEW_TRACKS } from "@/lib/interview-bank";
import { isStaffRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Interview prep" };

export default async function InterviewHubPage() {
  const staff = isStaffRole((await requirePageUser()).role);
  return (
    <>
      <PageHeader title="Interview prep" art={<RoadArt name="trophy" />} lead={`Questions freshers and analysts often get, with a clear answer and a tip for each. ${staff ? "Good for a mock interview, or to share with a student." : "Tick them off as you revise."}`} />
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{INTERVIEW_TRACKS.map((t) => (
        <li key={t.slug}><Link href={`/interview-prep/${t.slug}`} className="group block h-full rounded-3xl"><Panel className="flex h-full items-start gap-4 p-5 transition-colors group-hover:border-brand-mid">
          <RoadArt name={t.art} className="size-16 shrink-0" />
          <span className="min-w-0"><span className="block text-lg leading-snug font-semibold group-hover:text-brand-strong">{t.title}</span><span className="mt-1 block text-muted">{t.subtitle}</span><span className="num mt-3 block text-sm text-muted">{t.questions.length} questions</span></span>
        </Panel></Link></li>))}</ul>
    </>
  );
}
