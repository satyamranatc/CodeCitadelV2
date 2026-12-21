import Link from "@/components/link";
import { greeting } from "@/components/home";
import { DayBars } from "@/components/home-cards";
import { CopyCodeChip, ShareExamButton, SharePathButton } from "@/components/share-exam";
import { Avatar, Badge, Choices, cx, DateTile, Empty, LinkButton, List, Meter, PageHeader, Panel, Ring, Row, Section, TableWrap, td, th } from "@/components/ui";
import { fmtDate, fmtDateTime, plural } from "@/lib/format";
import { spent } from "@/lib/labs";
import type { ReadyUser } from "@/lib/session";
import { managementHome } from "@/server/management";

export type ManagementTab = "teachers" | "students" | "share";

export async function ManagementHome({ user, tab, teacherId }: { user: ReadyUser; tab: ManagementTab; teacherId?: string }) {
  const data = await managementHome(user, teacherId);
  const { kpis, selectedTeacher } = data;
  const activeId = selectedTeacher?.id ?? "";

  const urlFor = (nextTab: ManagementTab, nextTeacher = activeId) => {
    const p = new URLSearchParams({ view: nextTab });
    if (nextTeacher) p.set("teacher", nextTeacher);
    return `/dashboard?${p.toString()}`;
  };

  const stats: [string, string | number, string][] = [
    [
      "Exams created",
      kpis.examsCreated,
      `${kpis.openExams} open · ${kpis.closedExams} closed${kpis.draftExams ? ` · ${kpis.draftExams} draft` : ""}`,
    ],
    [
      "Student attempts",
      kpis.totalAttempts,
      `${kpis.examsTaken30} in last 30d · ${kpis.totalQuestions} questions`,
    ],
    [
      "Average & pass rate",
      kpis.avgScore === null ? "—" : `${kpis.avgScore}%`,
      kpis.passRate === null ? "No graded attempts yet" : `${kpis.passRate}% pass rate`,
    ],
    [
      "Learners & batches",
      kpis.learners,
      `${plural(kpis.batches, "batch")} · ${kpis.activeLearnersWeek} active this wk`,
    ],
  ];

  return (
    <>
      <PageHeader
        title={selectedTeacher ? selectedTeacher.name : greeting(user.name)}
        lead={
          selectedTeacher
            ? `Viewing teacher report for ${selectedTeacher.name} (${selectedTeacher.email}) across all sections.`
            : "The Prime Step Management · Filter any section by teacher for clear exam and student progress stats."
        }
      >
        {kpis.pendingEducators > 0 && (
          <LinkButton href="/admin/people" variant="secondary">
            {plural(kpis.pendingEducators, "educator")} waiting
          </LinkButton>
        )}
        <LinkButton href="/community?tab=placement">Post placement</LinkButton>
      </PageHeader>

      {/* Global Teacher Filter Strip (applies to every section) */}
      <Panel className="mb-5 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold tracking-wide text-muted uppercase">Filter by teacher</span>
          <Link
            href={urlFor(tab, "")}
            scroll={false}
            className={cx(
              "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors",
              !activeId ? "bg-ink text-bg shadow-2xs" : "bg-sunken text-muted hover:text-ink",
            )}
          >
            All teachers
            <span className={cx("num text-xs", !activeId ? "text-bg/80" : "text-muted")}>({data.teacherFilterList.length})</span>
          </Link>
          {data.teacherFilterList.map((t) => {
            const on = activeId === t.id;
            return (
              <Link
                key={t.id}
                href={urlFor(tab, t.id)}
                scroll={false}
                className={cx(
                  "inline-flex min-h-9 items-center gap-2 rounded-full pr-3.5 pl-1.5 text-sm font-medium transition-colors",
                  on ? "bg-brand text-on-brand shadow-2xs" : "bg-sunken text-ink hover:bg-brand-soft hover:text-brand-strong",
                )}
              >
                <Avatar name={t.name} photo={t.photo} className="size-6 text-[0.65rem]" />
                <span>{t.name.split(" ")[0]}</span>
                <span className={cx("num text-xs", on ? "text-on-brand/85" : "text-muted")}>{t.exams}</span>
              </Link>
            );
          })}
        </div>
      </Panel>

      {/* Top 4 Clean KPI Cards */}
      <Panel className="mb-6 grid grid-cols-2 overflow-hidden md:grid-cols-4">
        {stats.map(([label, value, hint], i) => (
          <div
            key={label}
            className={`border-line p-5 ${i % 2 ? "border-l" : ""} ${i > 1 ? "max-md:border-t" : ""} ${i === 2 ? "md:border-l" : ""}`}
          >
            <span className="num block text-3xl font-semibold [font-stretch:112%]">{value}</span>
            <span className="mt-0.5 block font-medium">{label}</span>
            <span className="mt-0.5 block text-xs text-muted sm:text-sm">{hint}</span>
          </div>
        ))}
      </Panel>

      {/* 3 Dedicated Section Tabs (preserving selected teacher) */}
      <div className="mb-8">
        <Choices
          label="Management dashboard sections"
          items={[
            { href: urlFor("teachers"), label: "1. Educator & Exams", on: tab === "teachers" },
            { href: urlFor("students"), label: "2. Student Progress", on: tab === "students" },
            { href: urlFor("share"), label: "3. Student View & Share", on: tab === "share" },
          ]}
        />
      </div>

      {/* SECTION 1: EDUCATOR & EXAM DEPTH */}
      {tab === "teachers" && (
        <div className="space-y-8">
          <div className="grid items-start gap-5 lg:grid-cols-12">
            <Panel className="p-5 sm:p-6 lg:col-span-8">
              <h2 className="mb-1">Exam submissions (14 days)</h2>
              <p className="mb-5 text-sm text-muted">
                {selectedTeacher ? `Daily exams submitted by ${selectedTeacher.name}'s students.` : "Daily exams submitted across all teachers."}
              </p>
              <DayBars days={data.days} />
            </Panel>
            <Panel className="p-5 sm:p-6 lg:col-span-4">
              <h2 className="mb-4">{selectedTeacher ? "Teaching summary" : "Faculty pulse"}</h2>
              <div className="flex items-center gap-4">
                <Ring
                  value={
                    selectedTeacher
                      ? (kpis.passRate ?? 0)
                      : kpis.educators
                        ? (data.educators.filter((e) => e.exams > 0 || e.sharedWork > 0).length / kpis.educators) * 100
                        : 0
                  }
                  className="size-20 shrink-0 text-lg"
                />
                <div className="min-w-0 text-sm text-muted">
                  <p className="text-base font-semibold text-ink">
                    {selectedTeacher
                      ? `${kpis.passRate ?? 0}% pass rate`
                      : `${data.educators.filter((e) => e.exams > 0 || e.sharedWork > 0).length} of ${kpis.educators} active`}
                  </p>
                  <p className="mt-0.5">
                    {selectedTeacher
                      ? `${plural(kpis.examsCreated, "exam")} · ${kpis.totalQuestions} questions authored`
                      : "Teachers who created exams or shared material."}
                  </p>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
                <div>
                  <dt className="text-xs text-muted">Lectures & work</dt>
                  <dd className="num text-xl font-semibold">{kpis.totalShared}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Live classes (30d)</dt>
                  <dd className="num text-xl font-semibold">{kpis.liveSessions30}</dd>
                </div>
              </dl>
            </Panel>
          </div>

          <Section
            title={selectedTeacher ? `${selectedTeacher.name}'s summary` : "Teachers overview (click a teacher to filter)"}
            end={selectedTeacher ? <Link href={urlFor("teachers", "")} className="text-sm font-medium text-brand-strong hover:underline">Show all teachers</Link> : <Link href="/admin/people?role=teacher" className="text-sm font-medium text-brand-strong hover:underline">Manage educators</Link>}
          >
            {data.educators.length ? (
              <TableWrap pin>
                <thead>
                  <tr>
                    {["Teacher", "Batches", "Students", "Exams created", "Questions", "Attempts", "Pass rate", "Shared", "Live (30d)", "Avg score"].map((h) => (
                      <th key={h} className={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.educators.map((e) => (
                    <tr key={e.id}>
                      <th scope="row" className={`${td} text-left font-medium`}>
                        <Link href={urlFor(tab, activeId === e.id ? "" : e.id)} className="group flex items-center gap-3">
                          <Avatar name={e.name} photo={e.photo} className="size-9 text-xs" />
                          <div className="min-w-0">
                            <span className="block truncate font-medium group-hover:text-brand-strong">{e.name}</span>
                            <span className="block truncate text-xs font-normal text-muted">{e.email}</span>
                          </div>
                        </Link>
                      </th>
                      <td className={`${td} num`}>{e.classes}</td>
                      <td className={`${td} num`}>{e.students}</td>
                      <td className={`${td} num whitespace-nowrap`}>
                        <span className="font-semibold">{e.exams}</span>
                        {e.openExams > 0 && <span className="ml-1.5"><Badge tone="brand">{e.openExams} open</Badge></span>}
                      </td>
                      <td className={`${td} num text-muted`}>{e.totalQuestions}</td>
                      <td className={`${td} num font-semibold`}>{e.attempts}</td>
                      <td className={`${td} num`}>{e.passRate !== null ? `${e.passRate}%` : "—"}</td>
                      <td className={`${td} num`}>{e.sharedWork}</td>
                      <td className={`${td} num`}>{e.liveSessions}</td>
                      <td className={td}>
                        {e.avgScore !== null ? (
                          <div className="min-w-24">
                            <span className="num mb-1 block text-xs font-semibold">{e.avgScore}%</span>
                            <Meter value={e.avgScore} label={`${e.avgScore}% average`} />
                          </div>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            ) : (
              <Empty title="No educators yet">Approved educators and their teaching metrics will appear here.</Empty>
            )}
          </Section>

          <Section
            title={selectedTeacher ? `Exams created by ${selectedTeacher.name}` : "Recent exams created"}
            end={<Link href="/exams" className="text-sm font-medium text-brand-strong hover:underline">All exams</Link>}
          >
            {data.examDepth.length ? (
              <TableWrap pin>
                <thead>
                  <tr>
                    {["Exam", ...(selectedTeacher ? [] : ["Teacher"]), "Status", "Questions", "Attempts", "Pass rate", "Avg score", "Date"].map((h) => (
                      <th key={h} className={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.examDepth.map((ex) => (
                    <tr key={ex.id}>
                      <th scope="row" className={`${td} text-left font-medium`}>
                        <span className="block font-medium">{ex.title}</span>
                        <span className="block text-xs font-normal text-muted">{ex.subject} · {ex.duration} min</span>
                      </th>
                      {!selectedTeacher && (
                        <td className={td}>
                          <Link href={urlFor(tab, ex.teacherId)} className="text-sm font-medium text-brand-strong hover:underline">
                            {ex.teacherName}
                          </Link>
                        </td>
                      )}
                      <td className={td}>
                        <Badge tone={ex.phase === "open" ? "brand" : ex.phase === "upcoming" ? "gold" : "neutral"}>
                          {ex.phase}
                        </Badge>
                      </td>
                      <td className={`${td} num`}>{ex.questions}</td>
                      <td className={`${td} num font-semibold`}>{ex.attempts}</td>
                      <td className={`${td} num`}>{ex.passRate !== null ? `${ex.passRate}%` : "—"}</td>
                      <td className={`${td} num font-semibold`}>{ex.avgScore !== null ? `${ex.avgScore}%` : "—"}</td>
                      <td className={`${td} whitespace-nowrap text-xs text-muted`}>{fmtDate(ex.startDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            ) : (
              <Empty title="No exams created yet">Exams created by this teacher will appear here with attempt and score depth.</Empty>
            )}
          </Section>
        </div>
      )}

      {/* SECTION 2: STUDENT PROGRESS */}
      {tab === "students" && (
        <div className="space-y-8">
          <div className="grid items-start gap-5 lg:grid-cols-12">
            <Panel className="p-5 sm:p-6 lg:col-span-5">
              <h2 className="mb-1">Score distribution</h2>
              <p className="mb-5 text-sm text-muted">
                {selectedTeacher ? `How ${selectedTeacher.name}'s students are scoring.` : "How students are scoring across recent exams."}
              </p>
              {kpis.totalAttempts > 0 ? (
                <ul className="space-y-4">
                  {data.distribution.map((d) => (
                    <li key={d.label}>
                      <div className="mb-1.5 flex justify-between gap-3 text-sm">
                        <span className="font-medium">{d.label}</span>
                        <span className="num text-muted">{d.count} ({d.percent}%)</span>
                      </div>
                      <Meter value={d.percent} label={d.label} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">Score bands will appear once students submit exams.</p>
              )}
            </Panel>

            <Panel className="p-5 sm:p-6 lg:col-span-7">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2>Exam averages</h2>
                  <p className="text-sm text-muted">Average score per exam{selectedTeacher ? ` by ${selectedTeacher.name}` : ""}.</p>
                </div>
                <Link href="/exams" className="text-sm font-medium text-brand-strong hover:underline">All exams</Link>
              </div>
              {data.examAverages.length ? (
                <ul className="space-y-4">
                  {data.examAverages.map((e) => (
                    <li key={e.id}>
                      <div className="mb-1.5 flex justify-between gap-4">
                        <span className="min-w-0 truncate font-medium">
                          {e.title}
                          <span className="font-normal text-muted">, {plural(e.count, "student")}</span>
                        </span>
                        <span className="num font-semibold">{e.average}%</span>
                      </div>
                      <Meter value={e.average} label={`${e.average}% average`} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">Exam averages show up here once exams are marked.</p>
              )}
            </Panel>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Section title="Top active learners" end={<Link href="/students" className="text-sm font-medium text-brand-strong hover:underline">Full progress</Link>}>
              {data.topLearners.length ? (
                <List>
                  {data.topLearners.map((s) => (
                    <Row
                      key={s.id}
                      href={`/classes/${s.classId}/people/${s.id}`}
                      lead={<Avatar name={s.name} photo={s.photo} className="size-10 text-xs" />}
                      title={s.name}
                      sub={`${s.className} · ${plural(s.solved, "question")} solved`}
                      end={<Badge tone="brand">{s.seconds ? spent(s.seconds) : `${s.week} this wk`}</Badge>}
                    />
                  ))}
                </List>
              ) : (
                <Empty title="No practice data yet">Student activity appears here as learners practice.</Empty>
              )}
            </Section>

            <Section title="Students needing support" end={<Link href="/students?show=quiet" className="text-sm font-medium text-brand-strong hover:underline">See all quiet</Link>}>
              {data.help.length > 0 || data.quietLearners.length > 0 ? (
                <List>
                  {data.help.slice(0, 4).map((s) => (
                    <Row
                      key={`low-${s.id}`}
                      href={`/attempts/${s.attemptId}`}
                      lead={<Avatar name={s.name} photo={s.photo} className="size-10 text-xs" />}
                      title={s.name}
                      sub={`${plural(s.count, "exam")} in last 30 days`}
                      end={<Badge tone="danger">{s.average}% avg</Badge>}
                    />
                  ))}
                  {data.quietLearners.slice(0, 6).map((s) => (
                    <Row
                      key={`quiet-${s.id}`}
                      href={`/classes/${s.classId}/people/${s.id}`}
                      lead={<Avatar name={s.name} photo={s.photo} className="size-10 text-xs" />}
                      title={s.name}
                      sub={s.className}
                      end={<Badge tone="warn">Quiet this week</Badge>}
                    />
                  ))}
                </List>
              ) : (
                <Panel className="p-5 text-muted">Everyone is on track right now.</Panel>
              )}
            </Section>
          </div>
        </div>
      )}

      {/* SECTION 3: STUDENT VIEW & SHARE */}
      {tab === "share" && (
        <div className="space-y-8">
          <Section
            title={selectedTeacher ? `${selectedTeacher.name}'s open & upcoming exams` : "Open & upcoming exams (student links)"}
            end={<Link href="/exams" className="text-sm font-medium text-brand-strong hover:underline">All exams</Link>}
          >
            {data.shareExams.length ? (
              <List>
                {data.shareExams.map((e) => (
                  <Row
                    key={e.id}
                    href={`/exams/${e.id}`}
                    lead={<DateTile date={e.phase === "open" ? e.endDate : e.startDate} tone={e.phase === "open" ? "brand" : "plain"} />}
                    title={e.title}
                    sub={`${e.subject} · ${e.teacher} · ${plural(e.questions, "question")} · ${e.duration} min · ${e.phase === "open" ? (e.endDate ? `Closes ${fmtDateTime(e.endDate)}` : "Open now") : `Opens ${fmtDateTime(e.startDate)}`}`}
                    end={<Badge tone={e.phase === "open" ? "brand" : "gold"}>{e.phase === "open" ? "Open" : "Upcoming"}</Badge>}
                    aside={<ShareExamButton examId={e.id} title={e.title} variant="ghost" />}
                  />
                ))}
              </List>
            ) : (
              <Empty title="No open or upcoming exams">Published exams appear here with one-click share links.</Empty>
            )}
          </Section>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Section title={selectedTeacher ? `${selectedTeacher.name}'s active batches` : "Active batches & join codes"} end={<Link href="/classes" className="text-sm font-medium text-brand-strong hover:underline">All classes</Link>}>
              {data.shareBatches.length ? (
                <List>
                  {data.shareBatches.map((b) => (
                    <Row
                      key={b.id}
                      href={`/classes/${b.id}`}
                      title={b.name}
                      sub={`${b.teacher} · ${plural(b.students, "student")}`}
                      aside={<CopyCodeChip code={b.code} />}
                    />
                  ))}
                </List>
              ) : (
                <Empty title="No active batches">Active classes and their 6-character join codes appear here.</Empty>
              )}
            </Section>

            <Section title="Published courses (shareable)" end={<Link href="/learn" className="text-sm font-medium text-brand-strong hover:underline">Browse courses</Link>}>
              {data.shareCourses.length ? (
                <List>
                  {data.shareCourses.map((c) => (
                    <Row
                      key={c.id}
                      href={`/learn/${c.id}`}
                      title={c.title}
                      sub={`${c.topic} · ${plural(c.lessons, "lesson")}`}
                      aside={<SharePathButton path={`/learn/${c.id}`} title={c.title} label="Course link copied" />}
                    />
                  ))}
                </List>
              ) : (
                <Empty title="No published courses">Published courses appear here for quick sharing.</Empty>
              )}
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
