import Link from "@/components/link";
import { greeting } from "@/components/home";
import { DayBars } from "@/components/home-cards";
import { CopyCodeChip, ShareExamButton, SharePathButton } from "@/components/share-exam";
import { Avatar, Badge, Choices, DateTile, Empty, LinkButton, List, Meter, PageHeader, Panel, Ring, Row, Section, TableWrap, td, th } from "@/components/ui";
import { fmtDateTime, plural } from "@/lib/format";
import { spent } from "@/lib/labs";
import type { ReadyUser } from "@/lib/session";
import { managementHome } from "@/server/management";

export type ManagementTab = "teachers" | "students" | "share";

export async function ManagementHome({ user, tab }: { user: ReadyUser; tab: ManagementTab }) {
  const data = await managementHome(user);
  const { kpis } = data;

  const stats: [string, string | number, string, string][] = [
    ["Educators", kpis.educators, kpis.pendingEducators ? `${kpis.pendingEducators} pending approval` : "Active faculty", "/admin/people?role=teacher"],
    ["Learners", kpis.learners, `${kpis.activeLearnersWeek} practised this week`, "/students"],
    ["Exams taken (30d)", kpis.examsTaken30, `${kpis.totalShared} items shared`, "/exams"],
    ["Institute average", kpis.avgScore === null ? "—" : `${kpis.avgScore}%`, "Across recent exams", "/dashboard?view=students"],
  ];

  return (
    <>
      <PageHeader
        title={greeting(user.name)}
        lead="The Prime Step Management · Live overview of educator activity, student performance, and shareable student views."
      >
        {kpis.pendingEducators > 0 && (
          <LinkButton href="/admin/people" variant="secondary">
            {plural(kpis.pendingEducators, "educator")} waiting
          </LinkButton>
        )}
        <LinkButton href="/community">Post announcement</LinkButton>
      </PageHeader>

      {/* Top 4 KPI numbers */}
      <Panel className="mb-6 grid grid-cols-2 overflow-hidden md:grid-cols-4">
        {stats.map(([label, value, hint, href], i) => (
          <Link
            key={label}
            href={href}
            className={`border-line p-5 transition-colors hover:bg-sunken ${i % 2 ? "border-l" : ""} ${i > 1 ? "max-md:border-t" : ""} ${i === 2 ? "md:border-l" : ""}`}
          >
            <span className="num block text-3xl font-semibold [font-stretch:112%]">{value}</span>
            <span className="mt-0.5 block font-medium">{label}</span>
            <span className="block text-sm text-muted">{hint}</span>
          </Link>
        ))}
      </Panel>

      {/* 3 Dedicated Section Tabs */}
      <div className="mb-8">
        <Choices
          label="Management dashboard sections"
          items={[
            { href: "/dashboard?view=teachers", label: "1. Educator performance", on: tab === "teachers" },
            { href: "/dashboard?view=students", label: "2. Student performance", on: tab === "students" },
            { href: "/dashboard?view=share", label: "3. Student view & share", on: tab === "share" },
          ]}
        />
      </div>

      {/* SECTION 1: EDUCATOR PERFORMANCE */}
      {tab === "teachers" && (
        <div className="space-y-8">
          <div className="grid items-start gap-5 lg:grid-cols-12">
            <Panel className="p-5 sm:p-6 lg:col-span-8">
              <h2 className="mb-1">Exam activity across the institute</h2>
              <p className="mb-5 text-sm text-muted">Daily exams submitted by students over the last 14 days.</p>
              <DayBars days={data.days} />
            </Panel>
            <Panel className="p-5 sm:p-6 lg:col-span-4">
              <h2 className="mb-4">Faculty pulse</h2>
              <div className="flex items-center gap-4">
                <Ring
                  value={kpis.educators ? (data.educators.filter((e) => e.exams > 0 || e.sharedWork > 0).length / kpis.educators) * 100 : 0}
                  className="size-20 shrink-0 text-lg"
                />
                <div className="min-w-0 text-sm text-muted">
                  <p className="text-base font-semibold text-ink">
                    {data.educators.filter((e) => e.exams > 0 || e.sharedWork > 0).length} of {kpis.educators} active
                  </p>
                  <p className="mt-0.5">Educators who created exams or shared class material.</p>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
                <div>
                  <dt className="text-sm text-muted">Material shared</dt>
                  <dd className="num text-xl font-semibold">{kpis.totalShared}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Live classes (30d)</dt>
                  <dd className="num text-xl font-semibold">{data.educators.reduce((s, e) => s + e.liveSessions, 0)}</dd>
                </div>
              </dl>
            </Panel>
          </div>

          <Section title="Educator performance breakdown" end={<Link href="/admin/people?role=teacher" className="text-sm font-medium text-brand-strong hover:underline">Manage educators</Link>}>
            {data.educators.length ? (
              <TableWrap pin>
                <thead>
                  <tr>
                    {["Educator", "Batches", "Students", "Exams", "Attempts (30d)", "Shared material", "Live (30d)", "Avg score"].map((h) => (
                      <th key={h} className={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.educators.map((e) => (
                    <tr key={e.id}>
                      <th scope="row" className={`${td} text-left font-medium`}>
                        <div className="flex items-center gap-3">
                          <Avatar name={e.name} photo={e.photo} className="size-9 text-xs" />
                          <div className="min-w-0">
                            <span className="block truncate font-medium">{e.name}</span>
                            <span className="block truncate text-xs font-normal text-muted">{e.email}</span>
                          </div>
                        </div>
                      </th>
                      <td className={`${td} num`}>{e.classes}</td>
                      <td className={`${td} num`}>{e.students}</td>
                      <td className={`${td} num whitespace-nowrap`}>
                        {e.exams}
                        {e.openExams > 0 && <span className="ml-2"><Badge tone="brand">{e.openExams} open</Badge></span>}
                      </td>
                      <td className={`${td} num font-semibold`}>{e.attempts}</td>
                      <td className={`${td} num`}>{e.sharedWork}</td>
                      <td className={`${td} num`}>{e.liveSessions}</td>
                      <td className={td}>
                        {e.avgScore !== null ? (
                          <div className="min-w-28">
                            <div className="mb-1 flex justify-between text-xs">
                              <span className="num font-semibold">{e.avgScore}%</span>
                            </div>
                            <Meter value={e.avgScore} label={`${e.avgScore}% average`} />
                          </div>
                        ) : (
                          <span className="text-sm text-muted">No scores yet</span>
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
        </div>
      )}

      {/* SECTION 2: STUDENT PERFORMANCE */}
      {tab === "students" && (
        <div className="space-y-8">
          <div className="grid items-start gap-5 lg:grid-cols-12">
            <Panel className="p-5 sm:p-6 lg:col-span-5">
              <h2 className="mb-1">Score distribution (30 days)</h2>
              <p className="mb-5 text-sm text-muted">How students are scoring across recent exams.</p>
              {kpis.examsTaken30 > 0 ? (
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
                  <h2>Recent exam averages</h2>
                  <p className="text-sm text-muted">Average score per exam across the institute.</p>
                </div>
                <Link href="/exams" className="text-sm font-medium text-brand-strong hover:underline">All exams</Link>
              </div>
              {data.examAverages.length ? (
                <ul className="space-y-4">
                  {data.examAverages.map((e) => (
                    <li key={e.id}>
                      <Link href={`/exams/${e.id}/results`} className="group block">
                        <span className="mb-1.5 flex justify-between gap-4">
                          <span className="min-w-0 truncate font-medium group-hover:text-brand-strong">
                            {e.title}
                            <span className="font-normal text-muted">, {plural(e.count, "student")}</span>
                          </span>
                          <span className="num font-semibold">{e.average}%</span>
                        </span>
                        <Meter value={e.average} label={`${e.average}% average`} />
                      </Link>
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
                  {data.quietLearners.slice(0, 4).map((s) => (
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
            title="Open & upcoming exams (student links)"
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
                    sub={`${e.subject} · ${plural(e.questions, "question")} · ${e.duration} min · ${e.phase === "open" ? (e.endDate ? `Closes ${fmtDateTime(e.endDate)}` : "Open now") : `Opens ${fmtDateTime(e.startDate)}`}`}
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
            <Section title="Active batches & join codes" end={<Link href="/classes" className="text-sm font-medium text-brand-strong hover:underline">All classes</Link>}>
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
                <Empty title="No published courses yet">Published courses will appear here so you can share them with students.</Empty>
              )}
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
