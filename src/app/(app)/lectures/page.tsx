import type { Metadata } from "next";
import { AddLectureButton, Lectures } from "@/components/lectures";
import { RoadArt } from "@/components/roadmap-art";
import { Choices, Empty, LinkButton, PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { isLearnerRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { inExam } from "@/server/community";
import { lecturesFor } from "@/server/lectures";

export const metadata: Metadata = { title: "Lectures" };

/** Independent Udemy-style Lectures tab: unlisted YouTube videos added day by day per class. */
export default async function LecturesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requirePageUser();
  await connectDb();
  const student = isLearnerRole(user.role);
  const canAdd = user.role === "teacher" || user.role === "admin";
  const sp = await searchParams;
  const want = typeof sp.class === "string" ? sp.class : "";

  if (await inExam(user)) {
    return (
      <>
        <PageHeader title="Lectures" art={<RoadArt name="browser" />} lead="Missed a class, or want to watch it again? Everything your teachers share is here." />
        <Empty title="Lectures are closed during your exam">They open again as soon as you submit.</Empty>
      </>
    );
  }

  const { classes, allClasses, list } = await lecturesFor(user);
  const on = classes.find((c) => c.id === want)?.id ?? "";
  const shown = on ? list.filter((l) => l.classId === on) : list;

  return (
    <>
      <PageHeader
        title="Lectures"
        art={<RoadArt name="browser" />}
        lead={
          student
            ? "Watch your day-by-day class recordings and unlisted YouTube lectures in one place."
            : "Add unlisted YouTube lectures day by day as your course proceeds."
        }
      >
        {canAdd && allClasses.length > 0 && <AddLectureButton classes={allClasses} defaultClassId={on || allClasses[0]?.id} />}
      </PageHeader>

      {classes.length > 1 && (
        <div className="mb-6">
          <Choices
            label="Filter by class"
            items={[
              { href: "/lectures", on: !on, label: "All classes" },
              ...classes.map((c) => ({
                href: `/lectures?class=${c.id}`,
                on: c.id === on,
                label: (
                  <>
                    {c.name}
                    <span className="num ml-2 text-sm font-normal text-muted">{c.count}</span>
                  </>
                ),
              })),
            ]}
          />
        </div>
      )}

      {shown.length ? (
        <Lectures key={on} list={shown} student={student} />
      ) : (
        <Empty
          title="No lectures yet"
          action={
            canAdd && allClasses.length > 0 ? (
              <AddLectureButton classes={allClasses} />
            ) : !student ? (
              <LinkButton href="/classes">Open a class</LinkButton>
            ) : undefined
          }
        >
          {student
            ? "When your teacher adds a day's lecture video, it shows up here."
            : "Click Add lecture above to add today's unlisted YouTube video."}
        </Empty>
      )}
    </>
  );
}
