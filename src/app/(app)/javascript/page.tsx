import type { Metadata } from "next";
import { asStudent, BackToManage, ManageView, SeeAsStudent } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { TrackRoad } from "@/components/track-road";
import { PageHeader, Panel } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { WebChoices } from "@/components/web-choices";
import { isStaffRole } from "@/lib/rbac";
import { openLabs } from "@/server/labs";
import { unlockOf } from "@/server/unlock";
export const metadata: Metadata = { title: "JavaScript practice" };

export default async function JavaScriptPage({ searchParams }: PageProps<"/javascript">) {
  const user = await openLabs(), unlock = await unlockOf(user), art = <RoadArt name="bolt" />;
  if (unlock && !unlock.open) return <><PageHeader title="JavaScript practice" art={art} /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="JavaScript practice" /></Panel></>;
  const staff = isStaffRole(user.role), sp = await searchParams;
  if (staff && !asStudent(sp)) return <><PageHeader title="JavaScript practice" art={art} lead="From the first printed word to small apps, in twelve levels. Every answer is run and checked in the student's own browser."><SeeAsStudent href="/javascript" /></PageHeader><div className="mb-6 flex"><WebChoices on="javascript" /></div><ManageView user={user} area="javascript" path="/javascript" sp={sp} thing="question" /></>;
  return <>{staff && <BackToManage href="/javascript" />}<TrackRoad track="javascript" user={user} choices={<WebChoices on="javascript" student={staff} />} /></>;
}
