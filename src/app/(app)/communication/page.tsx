import type { Metadata } from "next";
import { CommunicationStudio } from "@/components/communication-studio";
import { asStudent, BackToManage, ManageView, SeeAsStudent } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { PageHeader } from "@/components/ui";
import { CourseCard } from "@/components/speaking-course";
import { topicOfTheDay } from "@/lib/communication";
import { dayKey } from "@/lib/format";
import { COURSES, keyOf, nextUp, type Course } from "@/lib/speaking";
import { isStaffRole } from "@/lib/rbac";
import { myTalks } from "@/server/communication";
import { passedOf, progressOf } from "@/server/speaking";
import { coachUser } from "./open";

export const metadata: Metadata = { title: "Communication" };

export default async function CommunicationPage({ searchParams }: PageProps<"/communication">) {
  const { user, closed } = await coachUser(); if (closed) return closed;
  const sp = await searchParams, staff = isStaffRole(user.role);
  if (staff && !asStudent(sp)) return <><PageHeader title="Communication" art={<RoadArt name="bubble" />} lead="Two speaking courses, marked by the coach. See who is speaking and who is still quiet."><SeeAsStudent href="/communication" /></PageHeader><ManageView user={user} area="speaking" path="/communication" sp={sp} thing="chapter" /></>;
  const [talks, progress] = await Promise.all([myTalks(user.id), progressOf(user.id)]), passed = passedOf(progress);
  return <>{staff && <BackToManage href="/communication" />}<CommunicationStudio firstName={user.name.split(/\s+/)[0] || "there"} firstTopic={topicOfTheDay(dayKey(new Date()))} talks={talks}>
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">{(Object.keys(COURSES) as Course[]).map((k) => { const { title, about, art, levels } = COURSES[k], all = levels.flatMap((l) => l.chapters), n = nextUp(k, passed); return <CourseCard key={k} course={k} {...{ title, about, art }} done={all.filter((c) => passed.has(keyOf(k, c.id))).length} total={all.length} next={n && { id: n.chapter.id, title: n.chapter.title, level: n.level }} />; })}</div>
  </CommunicationStudio></>;
}
