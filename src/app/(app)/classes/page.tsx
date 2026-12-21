import type { Metadata } from "next";
import { JoinClass, NewClass } from "@/components/class-forms";
import { ClassList } from "@/components/class-list";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { isLearnerRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { listClasses, subjectOptions, teacherOptions } from "@/server/classes";
import { readyPlans } from "@/server/plan";
export const metadata: Metadata = { title: "Classes" };
export default async function Classes({ searchParams }: PageProps<"/classes">) {
  const user = await requirePageUser();
  const archived = (await searchParams).archived === "1", admin = user.role === "admin";
  const [classes, subjects, teachers] = await Promise.all([listClasses(user, archived), admin ? subjectOptions() : [], admin ? teacherOptions() : []]);
  const add = admin ? <NewClass subjects={subjects} teachers={teachers} me={user.id} plans={readyPlans} /> : isLearnerRole(user.role) ? <JoinClass /> : null;
  return (
    <>
      <PageHeader art={<RoadArt name="books" />} title={archived ? "Archived classes" : "Classes"}><LinkButton variant="quiet" href={archived ? "/classes" : "/classes?archived=1"}>{archived ? "Show current classes" : "Show archived"}</LinkButton>{!archived && add}</PageHeader>
      {classes.length ? <ClassList classes={classes} showTeacher={user.role !== "teacher"} /> : archived ? <Empty title="No archived classes" /> : <Empty title={admin ? "Create your first class" : add ? "Join your first class" : "No classes yet"} action={add}>{admin ? "You'll get a code to share. Students join with it." : !add ? "The admin makes a class and gives it to you. It shows up here." : "Ask your teacher for the six-character class code."}</Empty>}
    </>
  );
}
