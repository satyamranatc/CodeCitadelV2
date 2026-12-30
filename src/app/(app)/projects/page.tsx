import type { Metadata } from "next";
import { Check } from "@/components/icons";
import Link from "@/components/link";
import { ProjectSectionsGrid } from "@/components/project-sections";
import { ProjectTrackGrid } from "@/components/project-track-grid";
import { IdeaForm } from "@/components/projects";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, Button, Choices, Empty, PageHeader } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { connectDb } from "@/lib/db";
import { plural } from "@/lib/format";
import { ideaMatchesSection } from "@/lib/project-sections";
import { isStaff, requirePageUser } from "@/lib/session";
import { ideas, isArchitectUser, projectSections, subjectNames } from "@/server/projects";

export const metadata: Metadata = { title: "Project ideas" };
const LEVEL = ["", "Beginner", "Medium", "Advanced"];

export default async function Projects({ searchParams }: PageProps<"/projects">) {
  const user = await requirePageUser();
  await connectDb();
  const staff = isStaff(user);
  const admin = user.role === "admin";
  const architect = isArchitectUser(user);
  const [all, sections, names, sp] = await Promise.all([
    ideas(user),
    projectSections(user),
    admin ? subjectNames() : [],
    searchParams,
  ]);

  const sectionParam = typeof sp.section === "string" ? sp.section.trim().toLowerCase() : "";
  const activeSection = sections.find((s) => s.slug === sectionParam) ?? null;

  const countsBySlug: Record<string, number> = {};
  for (const sec of sections) {
    countsBySlug[sec.slug] = all.filter((i) => ideaMatchesSection(i.subject, sec)).length;
  }

  const scoped = activeSection ? all.filter((i) => ideaMatchesSection(i.subject, activeSection)) : all;
  const by = [...Map.groupBy(scoped, (i) => i.subject)].sort(([a], [b]) => a.localeCompare(b));
  const building = all.filter((i) => i.mine);
  const at = typeof sp.subject === "string" ? sp.subject : "";
  const mine = !activeSection && at === "mine" && building.length > 0;
  const on = !activeSection ? (by.find(([s]) => s === at)?.[0] ?? "") : "";
  const groups: [string, typeof all][] = mine
    ? [["Your projects", building]]
    : on
      ? by.filter(([s]) => s === on)
      : by;

  const add = admin && (
    <IdeaForm subjects={names} hasAi={groqConfigured()}>
      <Button>Add an idea</Button>
    </IdeaForm>
  );

  return (
    <>
      <PageHeader
        title="Project ideas"
        art={<RoadArt name="bolt" />}
        lead={
          staff
            ? admin
              ? "Publish things worth building for each subject, and see who is building them."
              : "Things worth building for each subject, and who is building them."
            : "Pick something to build. Tick the steps as you go, and show your teacher when it works."
        }
      >
        {add}
      </PageHeader>

      {/* Architect-controlled Dynamic Card Sections (e.g. React, Backend) */}
      <ProjectSectionsGrid
        sections={sections}
        countsBySlug={countsBySlug}
        activeSlug={activeSection?.slug ?? ""}
        isArchitect={architect}
        subjects={names}
      />

      {!scoped.length ? (
        <Empty title={activeSection ? `No ${activeSection.name} project ideas yet` : "No project ideas yet"}>
          {activeSection
            ? admin
              ? `Click "Add an idea" and choose ${activeSection.subjects[0] || activeSection.name} as the subject to populate this track.`
              : `Project ideas for ${activeSection.name} are on their way.`
            : admin
              ? "Add the first one. It stays a draft until you publish it."
              : "Some are on their way."}
        </Empty>
      ) : (
        <>
          {!activeSection && (by.length > 1 || building.length > 0) && (
            <div className="mb-8">
              <Choices
                label="Subject"
                items={[
                  {
                    href: "/projects",
                    on: !on && !mine,
                    label: (
                      <>
                        All
                        <Count n={all.length} />
                      </>
                    ),
                  },
                  ...(building.length
                    ? [
                        {
                          href: "/projects?subject=mine",
                          on: mine,
                          label: (
                            <>
                              Your projects
                              <Count n={building.length} />
                            </>
                          ),
                        },
                      ]
                    : []),
                  ...by.map(([s, l]) => ({
                    href: `/projects?subject=${encodeURIComponent(s)}`,
                    on: s === on,
                    label: (
                      <>
                        {s}
                        <Count n={l.length} />
                      </>
                    ),
                  })),
                ]}
              />
            </div>
          )}

          {activeSection ? (
            <ProjectTrackGrid
              trackName={activeSection.name}
              subtitle={activeSection.subtitle}
              items={scoped}
            />
          ) : on && (groups[0]?.[1]?.length ?? 0) >= 3 && new Set((groups[0]?.[1] ?? []).map((x) => x.level)).size >= 2 ? (
            <ProjectTrackGrid trackName={on} items={groups[0]![1]} />
          ) : (
            <div className="space-y-10">
              {groups.map(([subject, list]) => (
                <section key={subject}>
                  {!(on && by.length > 1) && <h2 className="mb-4">{subject}</h2>}
                  <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {list.map((i) => (
                      <li key={i.id}>
                        <Link
                          href={`/projects/${i.id}`}
                          className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-brand"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-lg leading-snug group-hover:text-brand-strong">{i.title}</h3>
                            {!i.published ? (
                              <Badge tone="warn">Draft</Badge>
                            ) : i.mine?.done ? (
                              <Check filled aria-label="Finished" className="size-6 shrink-0 text-brand" />
                            ) : null}
                          </div>
                          <p className="mt-1.5 line-clamp-3 text-muted">{i.summary}</p>
                          <p className="mt-auto pt-4 text-sm font-medium">
                            {mine ? `${i.subject}, ${LEVEL[i.level]!.toLowerCase()}` : LEVEL[i.level]}
                            <span className="font-normal text-muted">, about {plural(i.days, "day")}</span>
                          </p>
                          {i.mine && !i.mine.done ? (
                            <p className="num mt-1 text-sm text-brand-strong">
                              {i.mine.steps} of {i.steps.length} steps done
                            </p>
                          ) : (
                            i.builders > 0 && (
                              <p className="num mt-1 text-sm text-muted">
                                {plural(i.builders, "student")} {i.builders === 1 ? "is" : "are"} building this
                              </p>
                            )
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

const Count = ({ n }: { n: number }) => <span className="num ml-2 text-sm font-normal text-muted">{n}</span>;
