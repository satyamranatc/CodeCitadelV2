import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Lock, Trophy } from "@/components/icons";
import Link from "@/components/link";
import { Badge, Choices, cx, Empty, LinkButton, Meter, PageHeader, Panel, Ring } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { DATASETS, isDataTrack, TRACKS } from "@/lib/data-lab";
import { trackProgress } from "@/server/data-lab";
import { openLabs } from "@/server/labs";
import { unlockOf } from "@/server/unlock";

export async function generateMetadata({ params }: PageProps<"/data-lab/[track]">): Promise<Metadata> {
  const { track } = await params;
  return { title: isDataTrack(track) ? TRACKS[track].name : "Data Lab" };
}

export default async function DataTrackPage({ params }: PageProps<"/data-lab/[track]">) {
  const { track } = await params;
  if (!isDataTrack(track)) notFound();

  const user = await openLabs();
  if (!user) {
    return (
      <>
        <PageHeader title={TRACKS[track].name} />
        <Empty title="Practice is closed during your exam">It opens again as soon as you submit.</Empty>
      </>
    );
  }
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) {
    return (
      <>
        <PageHeader title={TRACKS[track].name} />
        <Panel className="p-6 sm:p-10">
          <UnlockCard unlock={unlock} tool={TRACKS[track].name} />
        </Panel>
      </>
    );
  }

  const staff = user.role !== "student";
  const progress = await trackProgress(user, track);
  const openIdx = Math.max(
    0,
    progress.levels.findIndex((l) => l.open && l.done < l.total),
  );

  return (
    <>
      <PageHeader title={progress.track.name} lead={progress.track.tagline}>
        <LinkButton href="/data-lab" variant="secondary" size="sm">
          All DA Labs
        </LinkButton>
      </PageHeader>

      <div className="mb-6">
        <Choices
          label="Data Analytics lab track"
          items={[
            { href: "/data-lab/pandas", on: track === "pandas", label: "Pandas Lab" },
            { href: "/data-lab/matplotlib", on: track === "matplotlib", label: "Matplotlib Lab" },
          ]}
        />
      </div>

      {/* Points & Next Question Hero */}
      {!staff && (
        <Panel className="mb-8 overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-5 p-5 sm:p-7">
            <div className="min-w-0 flex-1 basis-60">
              {progress.next ? (
                <>
                  <p className="text-sm text-muted">
                    {progress.solved ? `Level ${progress.next.level} · Next up` : "Start Level 1"}
                  </p>
                  <h2 className="mt-0.5 text-2xl">{progress.next.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    Worth <strong className="text-ink">+{progress.next.points} pts</strong> · Run real Python code on preloaded CSV data.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-2xl">You completed all {progress.total} challenges!</h2>
                  <p className="mt-1 text-sm text-muted">
                    Full {progress.maxPoints} points earned in {progress.track.name}. Try the other DA lab or revisit any challenge.
                  </p>
                </>
              )}
            </div>
            {progress.next && (
              <LinkButton href={`/data-lab/${track}/${progress.next.id}`} className="shrink-0 max-sm:w-full">
                {progress.solved ? "Continue" : "Start solving"}
                <ArrowRight aria-hidden />
              </LinkButton>
            )}
          </div>
          <dl className="grid grid-cols-3 border-t border-line">
            {(
              [
                ["Points", `${progress.points} / ${progress.maxPoints}`],
                ["Solved", `${progress.solved} of ${progress.total}`],
                ["Current level", `Level ${progress.currentLevel}`],
              ] as const
            ).map(([k, v]) => (
              <div
                key={k}
                className="flex flex-col-reverse border-l border-line px-4 py-3 first:border-0 sm:px-7 sm:py-4"
              >
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="num text-lg font-semibold sm:text-xl">{v}</dd>
              </div>
            ))}
          </dl>
          <Meter
            value={(progress.solved / progress.total) * 100}
            label={`${progress.solved} of ${progress.total} solved`}
          />
        </Panel>
      )}

      {/* Progressive Levels */}
      <div className="space-y-4">
        {progress.levels.map((lvl, idx) =>
          !lvl.open ? (
            <div
              key={lvl.level}
              className="flex items-center gap-4 rounded-2xl border border-dashed border-line-strong/50 px-4 py-4 sm:px-5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sunken text-muted">
                <Lock className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold">{lvl.name}</h3>
                  <Badge tone="neutral">+{lvl.pointsEach} pts each</Badge>
                </div>
                <p className="mt-0.5 text-sm text-muted">
                  Solve at least {progress.levels[idx - 1]?.needed ?? 2} questions in Level {lvl.level - 1} to unlock this level.
                </p>
              </div>
            </div>
          ) : (
            <Panel key={lvl.level} className="overflow-hidden">
              <details open={idx === openIdx || staff}>
                <summary className="flex min-h-18 cursor-pointer items-center gap-4 px-4 py-3 sm:px-5">
                  <Ring value={(lvl.done / lvl.total) * 100} className="size-11">
                    {lvl.done === lvl.total ? (
                      <Check className="size-5 text-brand" aria-hidden />
                    ) : (
                      <span className="num text-sm font-semibold">{lvl.done}</span>
                    )}
                  </Ring>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span role="heading" aria-level={3} className="text-lg leading-tight font-semibold">
                        {lvl.name}
                      </span>
                      <Badge tone={lvl.done === lvl.total ? "brand" : "gold"}>
                        <Trophy className="mr-1 inline size-3" aria-hidden />
                        {lvl.earned} / {lvl.max} pts
                      </Badge>
                    </span>
                    <span className="num mt-0.5 block text-sm text-muted">
                      {lvl.done === lvl.total
                        ? `All ${lvl.total} solved`
                        : `${lvl.done} of ${lvl.total} solved · +${lvl.pointsEach} pts per question`}
                    </span>
                  </span>
                </summary>
                <p className="max-w-[68ch] px-4 pb-4 text-sm text-muted sm:px-5">{lvl.goal}</p>
                <ol className="border-t border-line">
                  {lvl.tasks.map((t, j) => {
                    const isNext = t.id === progress.next?.id && !staff;
                    return (
                      <li key={t.id} className="border-t border-line first:border-0">
                        <Link
                          href={`/data-lab/${track}/${t.id}`}
                          prefetch={false}
                          className={cx(
                            "group flex min-h-14 items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-sunken sm:px-5",
                            isNext && "bg-brand-soft/60",
                          )}
                        >
                          {t.solved ? (
                            <Check filled aria-label="Solved" className="size-7 shrink-0 text-brand" />
                          ) : (
                            <span
                              className={cx(
                                "num grid size-7 shrink-0 place-items-center rounded-full border text-sm",
                                t.tried ? "border-gold-mark bg-gold-soft text-gold" : "border-line-strong text-muted",
                              )}
                            >
                              {j + 1}
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className={cx("block leading-snug", !t.solved && "font-medium")}>{t.title}</span>
                            <span className="mt-0.5 block font-mono text-xs text-muted">
                              {DATASETS[t.dataset].filename}
                            </span>
                          </span>
                          <Badge tone={t.solved ? "brand" : "neutral"}>+{t.points} pts</Badge>
                          {t.tried && !t.solved ? (
                            <Badge tone="gold">Tried</Badge>
                          ) : isNext ? (
                            <span className="hidden text-sm font-medium text-brand-strong sm:inline">Next</span>
                          ) : null}
                          <ArrowRight
                            aria-hidden
                            className="size-4 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </details>
            </Panel>
          ),
        )}
      </div>
    </>
  );
}
