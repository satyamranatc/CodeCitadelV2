import type { Metadata } from "next";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { ChevronRight } from "@/components/icons";
import { Badge, LinkButton, PageHeader, Panel } from "@/components/ui";
import { INTERVIEW_TRACKS } from "@/lib/interview-bank";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Interview Prep · Indore 2026" };

export default async function InterviewHubPage() {
  await requirePageUser();
  const totalQuestions = INTERVIEW_TRACKS.reduce((sum, t) => sum + t.questions.length, 0);

  return (
    <>
      <PageHeader
        title="Interview prep"
        art={<RoadArt name="trophy" />}
        lead={`Trending 2026 questions asked across Indore IT & Data Analytics companies — ${totalQuestions} curated Q&As with code and tips.`}
      >
        <LinkButton href="/career" variant="secondary">
          Back to Career
        </LinkButton>
      </PageHeader>

      {/* Cute Indore 2026 highlight banner */}
      <Panel className="mb-8 flex flex-wrap items-center justify-between gap-4 bg-brand-soft/60 p-5 sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">Indore 2026 Edition</Badge>
            <span className="text-sm text-muted">Super Corridor · Scheme 54 · Product & Analytics Drives</span>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">
            Curated around real fresher &amp; analyst rounds at <strong className="font-medium text-ink">InfoBeans, Impetus, Yash Technologies, Systematix, TCS &amp; Infosys Indore</strong>. Pick a track below and check off questions as you revise.
          </p>
        </div>
      </Panel>

      {/* Track Cards */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {INTERVIEW_TRACKS.map((track) => (
          <Link
            key={track.slug}
            href={`/interview-prep/${track.slug}`}
            className="group block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Panel className="flex h-full flex-col p-6 transition-all duration-200 group-hover:-translate-y-1 group-hover:border-brand group-hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div className="grid size-18 place-items-center rounded-2xl bg-brand-soft p-2.5">
                  <RoadArt name={track.art} className="size-14" />
                </div>
                <Badge tone="brand">{track.questions.length} Q&amp;As</Badge>
              </div>

              <h2 className="mt-5 text-xl group-hover:text-brand-strong">{track.title}</h2>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{track.subtitle}</p>

              <ul className="mt-4 flex flex-wrap gap-1.5">
                {track.highlights.map((h) => (
                  <li key={h} className="rounded-full bg-sunken px-2.5 py-1 text-xs font-medium text-muted">
                    {h}
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-sm font-semibold text-brand-strong">
                <span>Start revising</span>
                <ChevronRight className="size-4.5 transition-transform group-hover:translate-x-1" aria-hidden />
              </div>
            </Panel>
          </Link>
        ))}
      </div>
    </>
  );
}
