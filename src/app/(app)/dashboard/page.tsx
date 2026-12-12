import type { Metadata } from "next";
import { JoinClass, NewClass } from "@/components/class-forms";
import { ClassList } from "@/components/class-list";
import { Focus, greeting, ScoreBars, Week } from "@/components/home";
import Link from "@/components/link";
import { Badge, DateTile, Empty, LinkButton, List, PageHeader, Panel, Ring, Row, Section } from "@/components/ui";
import { fmtDateTime, plural } from "@/lib/format";
import { requirePageUser, type ReadyUser } from "@/lib/session";
import { subjectOptions } from "@/server/classes";
import { studentHome, teacherHome } from "@/server/dashboard";

export const metadata: Metadata = { title: "Home" };
const more = (href: string, label: string) => <Link href={href} className="rounded-lg px-2 py-1.5 font-medium text-brand-strong hover:bg-brand-soft">{label}</Link>;

export default async function Dashboard() {
  const user = await requirePageUser();
  return user.role === "student" ? <StudentHome user={user} /> : <StaffHome user={user} />;
}

async function StudentHome({ user }: { user: ReadyUser }) {
  const { classes, todo, results, marked, upcoming, week } = await studentHome(user);
  const live = classes.find((c) => c.live), next = todo[0], average = marked.length ? marked.reduce((n, r) => n + r.attempt.percentage, 0) / marked.length : 0;
  return (
    <>
      <PageHeader title={greeting(user.name)} lead={todo.length ? `You have ${plural(todo.length, "thing")} to do.` : "You're all caught up."}><JoinClass /></PageHeader>
      {live ? <Focus live id={live.id} title={live.name} action={{ href: `/classes/${live.id}/live`, label: "Join class" }}>Join to be marked present and answer questions.</Focus>
        : next ? <Focus title={next.title} action={{ href: next.href, label: next.urgent === "In progress" ? "Continue" : next.kind === "Assignment" ? "Open assignment" : `Go to ${next.kind.toLowerCase()}` }}>{next.urgent === "In progress" ? "You've already started this, and the timer is running." : next.due ? `${next.kind}, ${next.urgent === "Late" ? "was due" : "due"} ${fmtDateTime(next.due)}` : `${next.kind} in ${next.where}`}</Focus>
        : classes.length > 0 && <Focus title="Nothing is due" action={{ href: "/classes", label: "Open your classes" }}>A good time to revise, or to help someone in the community.</Focus>}
      {!classes.length && <div className="mt-8"><Empty title="Join your first class" action={<JoinClass />}>Ask your teacher for the six-character class code.</Empty></div>}
      <Section title="This week" className="mt-10"><Week items={week} /></Section>
      <div className="mt-10 grid items-start gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Section title="To do">{todo.length ? <List>{todo.slice(0, 6).map((t) => <Row key={t.key} href={t.href} lead={<DateTile date={t.due} tone={t.urgent === "Late" ? "danger" : "plain"} />} title={t.title} sub={`${t.kind} in ${t.where}`} end={t.urgent ? <Badge tone={t.urgent === "Late" ? "danger" : "warn"}>{t.urgent}</Badge> : <span className="text-sm text-muted max-sm:hidden">{t.due ? `Due ${fmtDateTime(t.due)}` : "No due date"}</span>} />)}</List> : <Panel className="p-5 text-muted">Nothing due. New assignments and exams will show up here.</Panel>}</Section>
        <Section title="Your scores" end={marked.length > 0 && more("/results", "All results")}>
          <Panel className="p-5">{marked.length ? <><div className="flex items-center gap-4"><Ring value={average} className="size-20 text-lg" /><p className="text-muted">{marked.length > 1 ? `Average of your last ${marked.length} results` : "From your first result"}</p></div>{marked.length > 2 && <div className="mt-8"><ScoreBars scores={[...marked].reverse().map(({ attempt, exam }) => ({ href: `/attempts/${attempt._id}`, title: exam?.title ?? "Removed exam", value: Math.round(attempt.percentage) }))} /></div>}</> : <p className="text-muted">Your marks will build up here after your first exam or quiz.</p>}</Panel>
        </Section>
      </div>
      {classes.length > 0 && <Section title="Your classes" className="mt-10" end={more("/classes", "All classes")}><ClassList classes={classes.slice(0, 6)} showTeacher /></Section>}
      <div className="grid gap-x-8 lg:grid-cols-2">
        {upcoming.length > 0 && <Section title="Coming up" className="mt-10"><List>{upcoming.slice(0, 5).map(({ exam }) => <Row key={String(exam._id)} href={`/exams/${exam._id}`} lead={<DateTile date={exam.startDate} />} title={exam.title} sub={`Opens ${fmtDateTime(exam.startDate)}`} />)}</List></Section>}
        {results.length > 0 && <Section title="Recent results" className="mt-10"><List>{results.map(({ attempt, exam, pending }) => <Row key={String(attempt._id)} href={exam ? `/attempts/${attempt._id}` : undefined} lead={pending ? <DateTile date={attempt.submittedAt} /> : <Ring value={attempt.percentage} className="size-12 text-sm" />} title={exam?.title ?? "Removed exam"} sub={exam?.subject} end={pending ? <Badge tone="warn">Being marked</Badge> : <span className="num text-sm text-muted">{attempt.score} of {attempt.totalMarks}</span>} />)}</List></Section>}
      </div>
    </>
  );
}

async function StaffHome({ user }: { user: ReadyUser }) {
  const [{ classes, review, running, liveCode, students, upcoming, week }, subjects] = await Promise.all([teacherHome(user), subjectOptions()]);
  const waiting = review.reduce((n, r) => n + r.count, 0), live = classes.find((c) => c.live), busy = running.find((e) => e.working), first = review[0];
  const stats: [string, number, string][] = [["Students", students, "/classes"], ["Classes", classes.length, "/classes"], ["Waiting for you", waiting, "#waiting"], ["Open exams", running.length, "/exams"]];
  return (
    <>
      <PageHeader title={greeting(user.name)} lead={waiting ? `${plural(waiting, "item")} waiting for you.` : "Nothing is waiting for you."}><LinkButton href="/exams/new" variant="secondary">New exam</LinkButton><NewClass subjects={subjects} /></PageHeader>
      {live ? <Focus live id={live.id} title={live.name} action={{ href: `/classes/${live.id}/live`, label: "Go to live class" }}>Your class is running. Ask a question or check who&rsquo;s here.</Focus>
        : busy ? <Focus title={busy.title} action={{ href: `/exams/${busy.id}/monitor`, label: "Open monitor" }}>{plural(busy.working, "student is", "students are")} writing right now.</Focus>
        : first ? <Focus title={first.title} action={{ href: first.href, label: first.href.startsWith("/admin") ? "Open" : "Start marking" }}>{first.count} waiting for you.</Focus>
        : classes.length > 0 && <Focus title="Everything is marked" action={{ href: "/classes", label: "Open your classes" }}>Pick a class to start a live lesson or post something new.</Focus>}
      <Panel className="mt-5 grid grid-cols-2 overflow-hidden md:grid-cols-4">{stats.map(([label, value, href], i) => <Link key={label} href={href} className={`border-line p-5 transition-colors hover:bg-sunken ${i % 2 ? "border-l" : ""} ${i > 1 ? "max-md:border-t" : ""} ${i === 2 ? "md:border-l" : ""}`}><span className="num block text-3xl font-semibold [font-stretch:112%]">{value}</span><span className="text-muted">{label}</span></Link>)}</Panel>
      <Section title="This week" className="mt-10"><Week items={week} /></Section>
      {(review.length > 0 || running.length > 0) && <div id="waiting" className="mt-10 grid scroll-mt-20 items-start gap-x-8 gap-y-10 lg:grid-cols-2">
        <Section title="Waiting for you">{review.length ? <List>{review.slice(0, 8).map((r) => <Row key={r.href} href={r.href} lead={<span className="num grid size-12 shrink-0 place-items-center rounded-xl bg-warn-soft text-lg font-semibold text-warn">{r.count}</span>} title={r.title} sub={r.href.startsWith("/admin") ? "waiting" : "to mark"} />)}</List> : <Panel className="p-5 text-muted">Nothing to mark.{liveCode > 0 && ` ${plural(liveCode, "live answer")} still being checked.`}</Panel>}</Section>
        <Section title="Open exams">{running.length ? <List>{running.map((e) => <Row key={e.id} href={e.working ? `/exams/${e.id}/monitor` : `/exams/${e.id}`} lead={<DateTile date={e.end} />} title={e.title} sub={e.end ? `Closes ${fmtDateTime(e.end)}` : "No closing time"} end={e.working ? <Badge tone="brand">{e.working} writing now</Badge> : undefined} />)}</List> : <Panel className="p-5 text-muted">No exam is open.</Panel>}</Section>
      </div>}
      <Section title={user.role === "admin" ? "All classes" : "Your classes"} className="mt-10">{classes.length ? <ClassList classes={classes} showTeacher={user.role === "admin"} /> : <Empty title="Create your first class" action={<NewClass subjects={subjects} />}>You&rsquo;ll get a code to share. Students join with it.</Empty>}</Section>
      {upcoming.length > 0 && <Section title="Scheduled exams" className="mt-10"><List>{upcoming.map((e) => <Row key={String(e._id)} href={`/exams/${e._id}`} lead={<DateTile date={e.startDate} />} title={e.title} sub={e.class} end={<span className="text-sm text-muted max-sm:hidden">Opens {fmtDateTime(e.startDate)}</span>} />)}</List></Section>}
    </>
  );
}
