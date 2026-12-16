import type { Metadata } from "next";
import { JoinClass, NewClass } from "@/components/class-forms";
import { ClassList } from "@/components/class-list";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { isStaff, requirePageUser } from "@/lib/session";
import { listClasses, subjectOptions } from "@/server/classes";
import { readyPlans } from "@/server/plan";
export const metadata: Metadata = { title: "Classes" };
export default async function Classes({ searchParams }: PageProps<"/classes">) {
  const user = await requirePageUser();
  const archived = (await searchParams).archived === "1", staff = isStaff(user);
  const [classes, subjects] = await Promise.all([listClasses(user, archived), staff ? subjectOptions() : []]);
  const add = staff ? <NewClass subjects={subjects} plans={readyPlans} /> : <JoinClass />;
  return (
    <>
      <PageHeader art={<RoadArt name="books" />} title={archived ? "Archived classes" : "Classes"}><LinkButton variant="quiet" href={archived ? "/classes" : "/classes?archived=1"}>{archived ? "Show current classes" : "Show archived"}</LinkButton>{!archived && add}</PageHeader>
      {classes.length ? <ClassList classes={classes} showTeacher={user.role !== "teacher"} /> : archived ? <Empty title="No archived classes" /> : <Empty title={staff ? "Create your first class" : "Join your first class"} action={add}>{staff ? "You'll get a code to share. Students join with it." : "Ask your teacher for the six-character class code."}</Empty>}
    </>
  );
}
