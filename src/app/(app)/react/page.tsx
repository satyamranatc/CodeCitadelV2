import type { Metadata } from "next";
import { asStudent, BackToManage, ManageView, SeeAsStudent } from "@/components/manage-view";
import { GoalThumb } from "@/components/react-goal";
import { RoadArt } from "@/components/roadmap-art";
import { TrackRoad } from "@/components/track-road";
import { PageHeader, Panel } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { WebChoices } from "@/components/web-choices";
import { TRACKS } from "@/lib/data-lab";
import { isStaffRole } from "@/lib/rbac";
import { goalOf, lastOf } from "@/server/data-lab";
import { openLabs } from "@/server/labs";
import { unlockOf } from "@/server/unlock";
export const metadata: Metadata = { title: "React practice" };

/** The apps of the last level, so that everybody can see from the first day where the road goes. */
const Ahead = () => (
  <section aria-labelledby="ahead" className="mb-10"><h2 id="ahead" className="text-2xl">You will build these by yourself</h2><p className="mt-1 text-muted">Six small apps wait in level {TRACKS.react.levels.length}. The levels before it teach everything they need.</p>
    <ul className="-mx-4 mt-5 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-4 sm:px-0 xl:grid xl:grid-cols-6 xl:overflow-visible">{lastOf("react").map((t) => { const goal = goalOf(t.id); return goal && <li key={t.id} className="w-40 shrink-0 snap-start sm:w-48 xl:w-auto"><GoalThumb {...goal} className="rounded-2xl border border-line" /><p className="mt-2 leading-snug font-medium">{t.title}</p></li>; })}</ul>
  </section>
);

export default async function ReactPage({ searchParams }: PageProps<"/react">) {
  const user = await openLabs(), unlock = await unlockOf(user), art = <RoadArt name="atom" />;
  if (unlock && !unlock.open) return <><PageHeader title="React practice" art={art} /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="React practice" /></Panel></>;
  const staff = isStaffRole(user.role), sp = await searchParams;
  if (staff && !asStudent(sp)) return <><PageHeader title="React practice" art={art} lead="From the first component to small apps, in ten levels. Every answer is run and checked in the student's own browser."><SeeAsStudent href="/react" /></PageHeader><div className="mb-6 flex"><WebChoices on="react" /></div><ManageView user={user} area="react" path="/react" sp={sp} thing="question" /></>;
  return <>{staff && <BackToManage href="/react" />}<TrackRoad track="react" user={user} choices={<WebChoices on="react" student={staff} />}><Ahead /></TrackRoad></>;
}
