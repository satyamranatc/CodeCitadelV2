import type { Metadata } from "next";
import { asStudent, BackToManage, ManageView, SeeAsStudent } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { ArrowRight, Play } from "@/components/icons";
import { Empty, LinkButton, Meter, PageHeader, Panel } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { HOSTS, TRACKS } from "@/lib/data-lab";
import { isManagementRole, isStaffRole } from "@/lib/rbac";
import { dataPaths } from "@/server/data-lab";
import { openLabs } from "@/server/labs";
import { unlockOf } from "@/server/unlock";

const TITLE = "Data Analytics and Science";
export const metadata: Metadata = { title: TITLE };

export default async function DataLabHub({ searchParams }: PageProps<"/data-lab">) {
  const user = await openLabs();
  if (!user) return <><PageHeader title={TITLE} art={<RoadArt name="database" />} /><Empty title="Practice is closed during your exam">It opens again as soon as you submit.</Empty></>;
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) return <><PageHeader title={TITLE} art={<RoadArt name="database" />} /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Data labs" /></Panel></>;
  const staff = isStaffRole(user.role), sp = await searchParams;
  if (staff && !asStudent(sp)) return <><PageHeader title={TITLE} art={<RoadArt name="database" />} lead={`SQL and Python questions for data students, level by level. ${isManagementRole(user.role) ? "See how far each class is." : "Give them as homework inside a class."}`}><SeeAsStudent href="/data-lab" /></PageHeader><ManageView user={user} area="data" path="/data-lab" sp={sp} thing="question" /></>;
  const p = await dataPaths(user);
  return (
    <>
      {staff && <BackToManage href="/data-lab" />}
      <PageHeader title={TITLE} art={<RoadArt name="database" />} lead="Two paths, level by level. Start with SQL to get data out of a database, then use pandas to open a file, clean it, study it and draw it." />
      <div className="grid gap-5 md:grid-cols-2">{([["sql", p.sql], ["python", p.python]] as const).map(([id, x]) => {
        const t = TRACKS[id];
        return (
          <Panel key={id} className="flex flex-col overflow-hidden">
            <div className="flex flex-1 flex-col p-5 sm:p-7">
              <div className="-mx-5 -mt-5 flex items-center gap-4 bg-brand-soft p-5 sm:-mx-7 sm:-mt-7 sm:p-7"><div className="min-w-0 flex-1"><h2 className="text-2xl sm:text-3xl">{t.name}</h2><p className="mt-0.5 text-muted">{t.tools}</p><p className="mt-3 font-medium text-brand-strong">{HOSTS[id].hello}</p></div><RoadArt name={HOSTS[id].art} className="size-24 shrink-0 sm:size-32" /></div>
              <p className="mt-5 text-muted">{t.about}</p>
              <ol className="mt-5 mb-6 space-y-2">{x.levels.map((l) => <li key={l.level} className="flex items-baseline gap-3"><span className="num w-4 shrink-0 text-sm text-muted">{l.level}</span><span className="min-w-0 flex-1">{l.name}</span><span className="num shrink-0 text-sm text-muted">{staff ? l.tasks.length : `${l.done} of ${l.tasks.length}`}</span></li>)}</ol>
              <div className="mt-auto flex flex-wrap items-center gap-2"><LinkButton href={!staff && x.next ? `/data-lab/${id}/${x.next.id}` : `/data-lab/${id}`} className="max-sm:w-full">{staff ? "Open" : !x.next ? "Look back" : x.solved ? "Continue" : "Start level 1"}<ArrowRight aria-hidden /></LinkButton>{!staff && <LinkButton href={`/data-lab/${id}`} variant="secondary" className="max-sm:w-full">All levels</LinkButton>}<LinkButton href={`/data-lab/${id}/play`} variant="quiet" className="max-sm:w-full"><Play aria-hidden />Playground</LinkButton>{!staff && <span className="num ml-auto text-sm text-muted max-sm:hidden">{x.points} of {x.most} points</span>}</div>
            </div>
            {!staff && <Meter value={(x.solved / x.total) * 100} label={`${x.solved} of ${x.total} solved`} />}
          </Panel>
        );
      })}</div>
      <nav aria-label="Read first" className="mt-6 flex flex-wrap items-center gap-2"><p className="mr-1 text-muted">Want to read first?</p><LinkButton href="/notes/sql" variant="secondary">SQL notes</LinkButton><LinkButton href="/notes/power-bi" variant="secondary">Power BI notes</LinkButton><LinkButton href="/labs/new?lang=mysql" variant="secondary">Free SQL lab</LinkButton></nav>
    </>
  );
}
