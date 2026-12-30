import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Clock,
  Flag,
  Video,
} from "@/components/icons";
import { HeroVibeCover } from "@/components/hero-vibe";
import Link from "@/components/link";
import {
  AcademicStatusBadge,
  CitadelBarChart,
  DeltaTag,
  HoursBreakdownBar,
  KpiCard,
  MetricPct,
  TrendChart,
  WindowSwitch,
} from "@/components/management/charts";
import { Avatar, Empty, LinkButton, Panel, Section, TableWrap, cx, td, th } from "@/components/ui";
import { fmtDateTime, plural } from "@/lib/format";
import { fmtHours } from "@/lib/management-analytics";
import type { DateWindow, getManagerDashboardData } from "@/server/management-ops";

type DashboardData = Awaited<ReturnType<typeof getManagerDashboardData>>;

const EVENT_ICON = {
  class: Video,
  attendance: CalendarClock,
  exam: ClipboardList,
  feedback: BookOpen,
  intervention: Flag,
} as const;

export function ManagerDashboardView({
  data,
  greetingText,
  extraParams,
}: {
  data: DashboardData;
  greetingText: string;
  extraParams?: Record<string, string | undefined>;
}) {
  const { kpis, todayStats, examsPeriod, teacherScores, subjectInsights, trends, classrooms, teachers, attentionStudents, recentActivity, days } = data;
  const maxLearnHrs = Math.max(1, ...trends.map((t) => t.learningHours));
  const topLoved = subjectInsights.mostLoved[0] ?? null;
  const lowestSubj = subjectInsights.lowestScoring[0] ?? null;
  const maxLovedEng = Math.max(1, ...subjectInsights.mostLoved.map((s) => s.engagementScore));

  const heroCtaHref =
    kpis.studentsRequiringAttention > 0
      ? `/management/students?days=${days}&status=needs_attention`
      : "/management/exams";
  const heroCtaLabel =
    kpis.studentsRequiringAttention > 0
      ? `Review ${kpis.studentsRequiringAttention} flagged ${kpis.studentsRequiringAttention === 1 ? "student" : "students"}`
      : "Open exams & report cards";

  return (
    <div className="space-y-7 sm:space-y-8">
      {/* Compact Header Controls */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Academic Operations
          </p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{greetingText}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <WindowSwitch days={days as DateWindow} basePath="/dashboard" extra={extraParams} />
          <LinkButton href={`/management/reports?days=${days}`} variant="secondary" size="sm">
            Reports
          </LinkButton>
        </div>
      </header>

      {/* Seasonal Winter Snow / Sakura Hero Card with Live Institute Pulse */}
      <HeroVibeCover id="brand" className="rounded-3xl p-5 shadow-xs sm:p-8">
        <div className="relative z-10 grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-8">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs">
              <span
                className={cx(
                  "size-2 rounded-full",
                  todayStats.live > 0 ? "animate-pulse bg-emerald-300" : "bg-white/80",
                )}
                aria-hidden
              />
              {todayStats.live > 0
                ? `${plural(todayStats.live, "class", "classes")} live now`
                : todayStats.planned > 0
                  ? "Institute live today"
                  : `Last ${days} days overview`}
            </span>

            <h2 className="mt-3.5 text-2xl! font-semibold tracking-tight text-white sm:text-3xl!">
              The Prime Step — Academic Pulse
            </h2>
            <p className="mt-1.5 max-w-[46ch] text-sm text-white/85 sm:text-base">
              {kpis.studentsRequiringAttention > 0
                ? `${plural(kpis.studentsRequiringAttention, "student")} need attention across ${plural(kpis.activeClassrooms, "active classroom")}.`
                : `All ${plural(kpis.activeClassrooms, "active classroom")} and ${plural(kpis.activeTeachers, "teacher")} are running smoothly.`}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                href={heroCtaHref}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-[#312e81] shadow-xs transition-colors hover:bg-indigo-50 active:scale-[0.98]"
              >
                {heroCtaLabel}
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/management/exams"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white/14 px-4 text-sm font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/22 active:scale-[0.98]"
              >
                Exams
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-white/20 pt-4 sm:block sm:min-w-[13rem] sm:space-y-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-8">
            <div>
              <p className="num text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {todayStats.planned > 0 ? `${todayStats.done} of ${todayStats.planned}` : `${kpis.activeClassrooms}`}
              </p>
              <p className="text-xs text-white/80 sm:text-sm">
                {todayStats.planned > 0 ? "classes done today" : "active classrooms"}
              </p>
            </div>
            <div>
              <p className="num text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {todayStats.marked > 0
                  ? `${todayStats.present} of ${todayStats.marked}`
                  : kpis.attendancePercent !== null
                    ? `${kpis.attendancePercent}%`
                    : `${kpis.activeStudents}`}
              </p>
              <p className="text-xs text-white/80 sm:text-sm">
                {todayStats.marked > 0
                  ? "students came today"
                  : kpis.attendancePercent !== null
                    ? `attendance (${days}d)`
                    : "active students"}
              </p>
            </div>
          </div>
        </div>
      </HeroVibeCover>

      {/* CodeCitadel Executive Pulse: Today Active Students, Total Teachers, Exams (Today / Week / Month), Most Loved & Lowest Scoring Subject */}
      <section aria-label="Institute live summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {/* 1. Total Students Opened Today */}
        <Link
          href="/management/students"
          className="flex flex-col justify-between rounded-2xl border border-brand/25 bg-gradient-to-br from-brand-soft/65 via-surface to-surface p-4 transition-colors hover:border-brand/50"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-brand-strong uppercase">Opened Today</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <span className="size-1.5 animate-pulse rounded-full bg-teal-500" aria-hidden />
              <span className="num">{todayStats.studentsOnlineNow} online</span>
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <p className="num text-3xl font-semibold tracking-tight text-ink">{todayStats.studentsOpenedToday}</p>
            <span className="num text-xs text-muted">/ {kpis.activeStudents} students</span>
          </div>
          <p className="mt-1.5 text-xs text-muted">
            {kpis.activeStudents > 0
              ? `${Math.round((todayStats.studentsOpenedToday / kpis.activeStudents) * 100)}% active on CodeCitadel today`
              : "Students who opened CodeCitadel today"}
          </p>
        </Link>

        {/* 2. Total Teachers */}
        <Link
          href="/management/teachers"
          className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-sunken/40"
        >
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Total Teachers</p>
          <p className="num mt-2.5 text-3xl font-semibold tracking-tight text-ink">{kpis.activeTeachers}</p>
          <p className="num mt-1.5 text-xs text-muted">
            Managing {plural(kpis.activeClassrooms, "active classroom")}
          </p>
        </Link>

        {/* 3. Total Exams: Today / Last Week / This Month */}
        <Link
          href="/management/exams"
          className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand/40 hover:bg-sunken/40"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">Total Exams</p>
            <span className="text-[11px] font-medium text-brand-strong">Report cards →</span>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-xl bg-brand-soft/60 px-1.5 py-1.5">
              <p className="num text-lg font-semibold text-brand-strong">{examsPeriod.today}</p>
              <p className="text-[10px] font-medium text-muted">Today</p>
            </div>
            <div className="rounded-xl bg-sunken px-1.5 py-1.5">
              <p className="num text-lg font-semibold text-ink">{examsPeriod.week}</p>
              <p className="text-[10px] font-medium text-muted">7 Days</p>
            </div>
            <div className="rounded-xl bg-sunken px-1.5 py-1.5">
              <p className="num text-lg font-semibold text-ink">{examsPeriod.month}</p>
              <p className="text-[10px] font-medium text-muted">This Month</p>
            </div>
          </div>
        </Link>

        {/* 4. Most Loved Subject */}
        <Link
          href={topLoved ? `/management/exams?subject=${encodeURIComponent(topLoved.subject)}` : "/management/performance"}
          className="flex flex-col justify-between rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/70 via-surface to-surface p-4 transition-colors hover:border-teal-400/70 dark:border-teal-900/60 dark:from-teal-950/35"
        >
          <p className="text-xs font-semibold tracking-wide text-teal-700 uppercase dark:text-teal-400">
            Most Loved Subject
          </p>
          <p className="mt-2 truncate text-xl font-semibold tracking-tight text-ink">
            {topLoved ? topLoved.subject : "—"}
          </p>
          <p className="num mt-1.5 text-xs text-muted">
            {topLoved
              ? `${topLoved.students} learners · ${topLoved.classrooms} ${topLoved.classrooms === 1 ? "batch" : "batches"}${topLoved.avgScore !== null ? ` · ${topLoved.avgScore}% avg` : ""}`
              : "Based on enrollment & engagement"}
          </p>
        </Link>

        {/* 5. Lowest Scoring Subject */}
        <Link
          href={lowestSubj ? `/management/exams?subject=${encodeURIComponent(lowestSubj.subject)}` : "/management/exams"}
          className="flex flex-col justify-between rounded-2xl border border-rose-200/80 bg-gradient-to-br from-danger-soft/65 via-surface to-surface p-4 transition-colors hover:border-danger/50 dark:border-rose-900/60"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-danger uppercase">Lowest Score Subject</p>
            {lowestSubj && (
              <span className="num rounded-full bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger">
                {lowestSubj.avgScore}%
              </span>
            )}
          </div>
          <p className="mt-2 truncate text-xl font-semibold tracking-tight text-ink">
            {lowestSubj ? lowestSubj.subject : "—"}
          </p>
          <p className="num mt-1.5 text-xs text-muted">
            {lowestSubj
              ? `${lowestSubj.attempts} graded ${lowestSubj.attempts === 1 ? "paper" : "papers"} · Needs focus`
              : "No graded exam scores yet"}
          </p>
        </Link>
      </section>

      {/* CodeCitadel Charts: Avg Score by Teacher (All Classrooms) & Subject Performance + Most Loved */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Section
          title="Avg Score by Teacher (All Classrooms)"
          end={
            <Link href={`/management/teachers?days=${days}`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-strong hover:underline">
              All teachers <ArrowRight className="size-4" />
            </Link>
          }
        >
          <Panel className="p-4 sm:p-5">
            <p className="mb-4 text-xs text-muted">
              Combined examination average across all classrooms managed by each teacher ({days}-day window).
            </p>
            <CitadelBarChart
              items={teacherScores.slice(0, 8).map((t) => ({
                id: t.id,
                label: t.name,
                sub: `${plural(t.classrooms, "classroom")} · ${plural(t.students, "student")} · ${plural(t.gradedPapers, "graded paper")}`,
                value: t.avgScore,
                valueText: t.avgScore !== null ? `${t.avgScore}%` : "No exams",
                href: `/management/teachers/${t.id}?days=${days}`,
                tone: t.avgScore === null ? "brand" : t.avgScore < 50 ? "danger" : t.avgScore < 68 ? "warn" : "brand",
                lead: <Avatar name={t.name} photo={t.photo} className="size-8 shrink-0 text-xs" />,
              }))}
              emptyText="No teacher exam averages recorded in this window."
            />
          </Panel>
        </Section>

        <Section
          title="Subjects: Lowest Scores & Most Loved"
          end={
            <Link href="/management/exams" className="inline-flex items-center gap-1 text-sm font-medium text-brand-strong hover:underline">
              Exam report cards <ArrowRight className="size-4" />
            </Link>
          }
        >
          <div className="space-y-4">
            <Panel className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                  Average Exam Score by Subject (Lowest First)
                </p>
                <span className="text-[11px] text-muted">{days}d window</span>
              </div>
              <CitadelBarChart
                items={subjectInsights.lowestScoring.slice(0, 6).map((s) => ({
                  id: s.subject,
                  label: s.subject,
                  sub: `${plural(s.attempts, "graded paper")} · ${plural(s.students, "student")}`,
                  value: s.avgScore,
                  valueText: `${s.avgScore}%`,
                  href: `/management/exams?subject=${encodeURIComponent(s.subject)}`,
                  tone: s.avgScore < 50 ? "danger" : s.avgScore < 68 ? "warn" : "teal",
                }))}
                emptyText="Subject exam scores will appear once graded exams exist in this period."
              />
            </Panel>

            <Panel className="p-4 sm:p-5">
              <p className="mb-3 text-xs font-semibold tracking-wide text-brand-strong uppercase">
                Most Loved Subjects (Learners &amp; Activity)
              </p>
              <CitadelBarChart
                max={maxLovedEng}
                items={subjectInsights.mostLoved.slice(0, 5).map((s, idx) => ({
                  id: `loved-${s.subject}`,
                  label: `#${idx + 1} ${s.subject}`,
                  sub: `${plural(s.students, "learner")} · ${plural(s.classrooms, "batch")}${s.avgAttendance !== null ? ` · ${s.avgAttendance}% att.` : ""}${s.avgScore !== null ? ` · ${s.avgScore}% exam avg` : ""}`,
                  value: s.engagementScore,
                  valueText: `${s.students} learners`,
                  href: `/management/exams?subject=${encodeURIComponent(s.subject)}`,
                  tone: idx === 0 ? "teal" : "brand",
                }))}
                emptyText="Subject popularity appears as students enroll and engage."
              />
            </Panel>
          </div>
        </Section>
      </div>

      {/* Top-level KPI Cards */}
      <section aria-label="Key performance indicators">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <KpiCard
            label="Active Students"
            value={kpis.activeStudents}
            sub="Enrolled in active batches"
            href="/management/students"
          />
          <KpiCard
            label="Attendance"
            value={kpis.attendancePercent !== null ? `${kpis.attendancePercent}%` : "—"}
            delta={<DeltaTag value={kpis.attendanceDelta} />}
            href={`/management/performance?days=${days}&tab=attendance`}
            accent={kpis.attendancePercent !== null && kpis.attendancePercent >= 80 ? "teal" : kpis.attendancePercent !== null && kpis.attendancePercent < 70 ? "danger" : undefined}
          />
          <KpiCard
            label="Avg Exam Score"
            value={kpis.examAverage !== null ? `${kpis.examAverage}%` : "—"}
            delta={<DeltaTag value={kpis.examDelta} />}
            href={`/management/performance?days=${days}&tab=assessments`}
          />
          <KpiCard
            label="Verified Hours"
            value={fmtHours(kpis.totalVerifiedMinutes)}
            sub={`Class ${fmtHours(kpis.classroomMinutes)} · Lab ${fmtHours(kpis.codingMinutes)}`}
            href={`/management/performance?days=${days}&tab=hours`}
            accent="teal"
          />
          <KpiCard
            label="Need Attention"
            value={kpis.studentsRequiringAttention}
            sub={kpis.studentsWatch > 0 ? `+ ${kpis.studentsWatch} on watch` : "Multi-signal flags"}
            href={`/management/students?days=${days}&status=needs_attention`}
            accent={kpis.studentsRequiringAttention > 0 ? "danger" : "teal"}
          />
        </div>
      </section>

      {/* Section A: Academic Performance Trends */}
      <Section
        title="Academic Performance Trends"
        end={
          <Link href={`/management/performance?days=${days}`} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
            Full analytics <ArrowRight className="size-4" />
          </Link>
        }
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <TrendChart
            title="Attendance Trend"
            summary={kpis.attendancePercent !== null ? `${kpis.attendancePercent}%` : "Unavailable"}
            delta={<DeltaTag value={kpis.attendanceDelta} />}
            points={trends.map((t) => ({ label: t.label, value: t.attendancePercent }))}
            unit="%"
            max={100}
            color="teal"
            emptyNote="No held attendance registers recorded in this period."
          />
          <TrendChart
            title="Exam Score Trend"
            summary={kpis.examAverage !== null ? `${kpis.examAverage}%` : "Unavailable"}
            delta={<DeltaTag value={kpis.examDelta} />}
            points={trends.map((t) => ({ label: t.label, value: t.examAverage }))}
            unit="%"
            max={100}
            color="indigo"
            emptyNote="No graded examination submissions in this period."
          />
          <TrendChart
            title="Independent Learning Activity"
            summary={fmtHours(kpis.codingMinutes + kpis.lectureMinutes + kpis.readingMinutes)}
            delta={
              <DeltaTag
                value={Math.round((kpis.selfStudyDeltaMinutes / 60) * 10) / 10}
                unit="h"
              />
            }
            points={trends.map((t) => ({ label: t.label, value: t.learningHours }))}
            unit="h"
            max={maxLearnHrs}
            color="slate"
            emptyNote="No verified lab, lecture, or reading activity recorded."
          />
        </div>

        <Panel className="mt-4 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">
              Verified Learning Hours Breakdown ({days} days · non-overlapping sources)
            </p>
            <span className="num text-xs font-semibold text-ink">{fmtHours(kpis.totalVerifiedMinutes)} total</span>
          </div>
          <HoursBreakdownBar
            classroomMinutes={kpis.classroomMinutes}
            codingMinutes={kpis.codingMinutes}
            lectureMinutes={kpis.lectureMinutes}
            readingMinutes={kpis.readingMinutes}
          />
        </Panel>
      </Section>

      {/* Section D (High-Priority Actionable): Students Requiring Attention */}
      <Section
        title={`Students Requiring Attention (${kpis.studentsRequiringAttention})`}
        end={
          <Link href={`/management/students?days=${days}&status=needs_attention`} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
            View all students <ArrowRight className="size-4" />
          </Link>
        }
      >
        {attentionStudents.length === 0 ? (
          <Empty title="No academic risk signals right now">
            All active students are meeting attendance, exam, assignment, and learning-activity thresholds for the last {days} days.
          </Empty>
        ) : (
          <>
            {/* Mobile / iPhone Actionable Cards */}
            <div className="space-y-2.5 md:hidden">
              {attentionStudents.map((s) => (
                <Link
                  key={s.id}
                  href={`/management/students/${s.id}`}
                  className="block rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-sunken"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={s.name} photo={s.photo} className="size-9 shrink-0 text-xs" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{s.name}</p>
                        <p className="truncate text-xs text-muted">
                          {s.batchNames[0] ?? "—"} · {s.teacherNames[0] ?? "—"}
                        </p>
                      </div>
                    </div>
                    <AcademicStatusBadge status={s.status} />
                  </div>
                  <ul className="mt-2.5 space-y-1 rounded-xl bg-danger-soft/50 px-3 py-2 text-xs">
                    {s.signals.slice(0, 3).map((sig) => (
                      <li key={sig.code} className={sig.severity === "high" ? "font-medium text-danger" : "text-warn"}>
                        • {sig.label}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2.5 flex items-center justify-between text-xs text-muted">
                    <span className="num">
                      Att: <strong className="text-ink">{s.attendancePercent !== null ? `${s.attendancePercent}%` : "—"}</strong> · Exam:{" "}
                      <strong className="text-ink">{s.examAverage !== null ? `${s.examAverage}%` : "—"}</strong>
                    </span>
                    <span className="font-medium text-teal-700 dark:text-teal-400">Inspect →</span>
                  </div>
                </Link>
              ))}
            </div>

            <div className="hidden md:block">
              <TableWrap pin>
                <thead>
                  <tr className="border-b border-line bg-sunken/60">
                    <th className={th}>Student</th>
                    <th className={th}>Batch & Teacher</th>
                    <th className={th}>Status</th>
                    <th className={th}>Specific Reasons</th>
                    <th className={th}>Attendance</th>
                    <th className={th}>Exam Avg</th>
                    <th className={th} aria-label="Action" />
                  </tr>
                </thead>
                <tbody>
                  {attentionStudents.map((s) => (
                    <tr key={s.id}>
                      <td className={td}>
                        <Link href={`/management/students/${s.id}`} className="flex items-center gap-3 hover:text-teal-700 dark:hover:text-teal-300">
                          <Avatar name={s.name} photo={s.photo} className="size-8 text-xs" />
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{s.name}</span>
                            {s.rollNumber && <span className="block text-xs text-muted">{s.rollNumber}</span>}
                          </span>
                        </Link>
                      </td>
                      <td className={td}>
                        <span className="block text-sm">{s.batchNames[0] ?? "—"}</span>
                        <span className="block text-xs text-muted">{s.teacherNames[0] ?? "—"}</span>
                      </td>
                      <td className={td}>
                        <AcademicStatusBadge status={s.status} />
                      </td>
                      <td className={td}>
                        <ul className="space-y-0.5 text-xs">
                          {s.signals.slice(0, 3).map((sig) => (
                            <li
                              key={sig.code}
                              className={cx(
                                sig.severity === "high" ? "font-medium text-danger" : "text-warn",
                              )}
                            >
                              • {sig.label}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className={td}>
                        <MetricPct value={s.attendancePercent} />
                      </td>
                      <td className={td}>
                        <MetricPct value={s.examAverage} warnAt={65} dangerAt={50} />
                      </td>
                      <td className={cx(td, "text-right")}>
                        <Link href={`/management/students/${s.id}`} className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400">
                          Inspect →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </div>
          </>
        )}
      </Section>

      {/* Section B: Classroom Overview */}
      <Section
        title="Classroom Overview"
        end={
          <Link href={`/management/classrooms?days=${days}`} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
            All classrooms <ArrowRight className="size-4" />
          </Link>
        }
      >
        {classrooms.length === 0 ? (
          <Empty title="No active classrooms">Active classrooms and batches will appear here.</Empty>
        ) : (
          <TableWrap pin>
            <thead>
              <tr className="border-b border-line bg-sunken/60">
                <th className={th}>Classroom</th>
                <th className={th}>Teacher</th>
                <th className={th}>Students</th>
                <th className={th}>Today</th>
                <th className={th}>Conducted / Sched.</th>
                <th className={th}>Avg Attendance</th>
                <th className={th}>Avg Score</th>
              </tr>
            </thead>
            <tbody>
              {classrooms.slice(0, 10).map((c) => (
                <tr key={c.id}>
                  <td className={td}>
                    <Link href={`/management/classrooms/${c.id}?days=${days}`} className="font-medium hover:text-teal-700 dark:hover:text-teal-300">
                      {c.name}
                    </Link>
                    <span className="block text-xs text-muted">{c.subjectName}</span>
                  </td>
                  <td className={td}>
                    <Link href={`/management/teachers/${c.teacherId}?days=${days}`} className="text-sm text-muted hover:text-ink">
                      {c.teacherName}
                    </Link>
                  </td>
                  <td className={cx(td, "num text-sm")}>{c.studentCount}</td>
                  <td className={cx(td, "num text-sm")}>
                    {c.hasSchedule ? (c.todayScheduled > 0 ? `${c.todayScheduled} planned` : "Off today") : <span className="text-muted">Unscheduled</span>}
                  </td>
                  <td className={cx(td, "num text-sm")}>
                    <span className="font-medium">{c.conductedClasses}</span>
                    <span className="text-muted"> / {c.hasSchedule ? c.scheduledClasses : "—"}</span>
                  </td>
                  <td className={td}>
                    <MetricPct value={c.avgAttendancePercent} />
                  </td>
                  <td className={td}>
                    <MetricPct value={c.avgExamScore} warnAt={65} dangerAt={50} />
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      {/* Sections C & E: Teacher Activity + Recent Academic Activity */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Section
          title="Teacher Activity"
          end={
            <Link href={`/management/teachers?days=${days}`} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
              All teachers <ArrowRight className="size-4" />
            </Link>
          }
        >
          {teachers.length === 0 ? (
            <Empty title="No active teachers" />
          ) : (
            <TableWrap pin>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Teacher</th>
                  <th className={th}>Conducted</th>
                  <th className={th}>Teaching Hrs</th>
                  <th className={th}>Register %</th>
                  <th className={th}>Student Context</th>
                </tr>
              </thead>
              <tbody>
                {teachers.slice(0, 8).map((t) => (
                  <tr key={t.id}>
                    <td className={td}>
                      <Link href={`/management/teachers/${t.id}?days=${days}`} className="flex items-center gap-2.5 hover:text-teal-700 dark:hover:text-teal-300">
                        <Avatar name={t.name} photo={t.photo} className="size-8 text-xs" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{t.name}</span>
                          <span className="block text-xs text-muted">
                            {plural(t.batchCount, "batch", "batches")} · {plural(t.studentCount, "student")}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className={cx(td, "num text-sm")}>
                      <span className="font-medium">{t.conductedClasses}</span>
                      <span className="text-muted"> / {t.hasSchedule ? t.scheduledClasses : "—"}</span>
                    </td>
                    <td className={cx(td, "num text-sm font-medium")}>{fmtHours(t.conductedMinutes)}</td>
                    <td className={td}>
                      <MetricPct value={t.attendanceCompletionPercent} warnAt={80} dangerAt={60} unavailable="Untimed" />
                    </td>
                    <td className={td}>
                      <span className="num block text-xs">
                        Att: <strong>{t.avgAttendancePercent !== null ? `${t.avgAttendancePercent}%` : "—"}</strong> · Exam:{" "}
                        <strong>{t.avgExamScore !== null ? `${t.avgExamScore}%` : "—"}</strong>
                      </span>
                      {t.examDelta !== null && (
                        <span className={cx("num block text-xs", t.examDelta >= 0 ? "text-teal-700 dark:text-teal-400" : "text-danger")}>
                          {t.examDelta >= 0 ? `+${t.examDelta}` : t.examDelta} pts trend
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Section>

        <Section title="Recent Academic Activity">
          {recentActivity.length === 0 ? (
            <Empty title="No recent activity">Completed classes, attendance logs, exams, and feedback will show here.</Empty>
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {recentActivity.slice(0, 8).map((ev) => {
                const Icon = EVENT_ICON[ev.kind] ?? Clock;
                return (
                  <Link
                    key={ev.id}
                    href={ev.href}
                    className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-sunken/70"
                  >
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-sunken text-muted">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{ev.title}</span>
                      <span className="block truncate text-xs text-muted">{ev.detail}</span>
                    </span>
                    <span className="num shrink-0 text-xs text-muted">{fmtDateTime(new Date(ev.at))}</span>
                  </Link>
                );
              })}
            </Panel>
          )}
        </Section>
      </div>
    </div>
  );
}
