import type { Metadata } from "next";
import { ArrowRight, BarChart3, Code2, TrendUp, Trophy } from "@/components/icons";
import { Badge, Empty, LinkButton, Meter, PageHeader, Panel } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { TRACKS } from "@/lib/data-lab";
import { dataLabSummary } from "@/server/data-lab";
import { openLabs } from "@/server/labs";
import { unlockOf } from "@/server/unlock";

export const metadata: Metadata = { title: "Data Analytics Labs" };

export default async function DataLabHub() {
  const user = await openLabs();
  if (!user) {
    return (
      <>
        <PageHeader title="Data Analytics Labs" />
        <Empty title="Practice is closed during your exam">It opens again as soon as you submit.</Empty>
      </>
    );
  }
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) {
    return (
      <>
        <PageHeader title="Data Analytics Labs" />
        <Panel className="p-6 sm:p-10">
          <UnlockCard unlock={unlock} tool="Data Analytics Labs" />
        </Panel>
      </>
    );
  }

  const staff = user.role !== "student";
  const summary = await dataLabSummary(user.id);

  return (
    <>
      <PageHeader
        title="Data Analytics Labs"
        lead="Practise Pandas and Matplotlib separately with real datasets. Solve questions one by one, earn points, and unlock higher levels."
      >
        <LinkButton href="/problems" variant="secondary" size="sm">
          All Practice
        </LinkButton>
      </PageHeader>

      {!staff && (
        <Panel className="mb-8 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div className="flex items-center gap-3.5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold-soft text-gold">
                <Trophy className="size-6" aria-hidden />
              </span>
              <div>
                <p className="text-sm text-muted">Your Data Analytics score</p>
                <p className="num text-2xl font-semibold">
                  {summary.points} <span className="text-base font-normal text-muted">/ {summary.maxPoints} pts</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{summary.solved} of {summary.total} solved</Badge>
              <LinkButton href="/labs/new?lang=mysql" variant="secondary" size="sm">
                Open SQL lab
              </LinkButton>
            </div>
          </div>
          <Meter value={(summary.solved / summary.total) * 100} label={`${summary.solved} of ${summary.total} solved`} />
        </Panel>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {/* Pandas Lab card */}
        <Panel className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand-strong">
                <Code2 className="size-5.5" aria-hidden />
              </span>
              <Badge tone="brand">
                {staff ? `${summary.pandas.total} questions` : `${summary.pandas.points} / ${summary.pandas.maxPoints} pts`}
              </Badge>
            </div>
            <h2 className="mt-4 text-2xl">{TRACKS.pandas.name}</h2>
            <p className="mt-1.5 text-sm text-muted">{TRACKS.pandas.about}</p>
            <ul className="mt-4 space-y-1.5 text-sm text-muted">
              {TRACKS.pandas.levels.map((l) => (
                <li key={l.level} className="flex items-center justify-between gap-2">
                  <span>{l.name}</span>
                  <span className="num text-xs">+{l.pointsEach} pts</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 space-y-3">
            {!staff && (
              <Meter
                value={(summary.pandas.solved / summary.pandas.total) * 100}
                label={`${summary.pandas.solved} of ${summary.pandas.total} solved`}
              />
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="num text-xs text-muted">
                {summary.pandas.solved} / {summary.pandas.total} completed
              </span>
              <LinkButton href="/data-lab/pandas" size="sm">
                {summary.pandas.solved > 0 ? "Continue Pandas Lab" : "Start Pandas Lab"}
                <ArrowRight className="size-4" aria-hidden />
              </LinkButton>
            </div>
          </div>
        </Panel>

        {/* Matplotlib Lab card */}
        <Panel className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
                <BarChart3 className="size-5.5" aria-hidden />
              </span>
              <Badge tone="gold">
                {staff ? `${summary.matplotlib.total} questions` : `${summary.matplotlib.points} / ${summary.matplotlib.maxPoints} pts`}
              </Badge>
            </div>
            <h2 className="mt-4 text-2xl">{TRACKS.matplotlib.name}</h2>
            <p className="mt-1.5 text-sm text-muted">{TRACKS.matplotlib.about}</p>
            <ul className="mt-4 space-y-1.5 text-sm text-muted">
              {TRACKS.matplotlib.levels.map((l) => (
                <li key={l.level} className="flex items-center justify-between gap-2">
                  <span>{l.name}</span>
                  <span className="num text-xs">+{l.pointsEach} pts</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 space-y-3">
            {!staff && (
              <Meter
                value={(summary.matplotlib.solved / summary.matplotlib.total) * 100}
                label={`${summary.matplotlib.solved} of ${summary.matplotlib.total} solved`}
              />
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="num text-xs text-muted">
                {summary.matplotlib.solved} / {summary.matplotlib.total} completed
              </span>
              <LinkButton href="/data-lab/matplotlib" size="sm">
                {summary.matplotlib.solved > 0 ? "Continue Matplotlib Lab" : "Start Matplotlib Lab"}
                <ArrowRight className="size-4" aria-hidden />
              </LinkButton>
            </div>
          </div>
        </Panel>
      </div>

      {/* Extra DA study links */}
      <Panel className="mt-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sunken text-ink">
            <TrendUp className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="text-base font-semibold">Want to review concepts first?</h3>
            <p className="text-sm text-muted">Read the Data Analytics roadmap, SQL notes, or Power BI notes anytime.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/roadmap" variant="secondary" size="sm">DA Roadmap</LinkButton>
          <LinkButton href="/notes/sql" variant="secondary" size="sm">SQL notes</LinkButton>
          <LinkButton href="/notes/power-bi" variant="secondary" size="sm">Power BI</LinkButton>
        </div>
      </Panel>
    </>
  );
}
