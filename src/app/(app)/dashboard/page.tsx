import type { Metadata } from "next";
import Link from "@/components/link";
import { ClassList } from "@/components/class-list";
import { Badge, Empty, LinkButton, PageHeader, Panel } from "@/components/ui";
import { JoinClass, NewClass } from "@/components/class-forms";
import { fmtDateTime, plural } from "@/lib/format";
import { requirePageUser, type ReadyUser } from "@/lib/session";
import { subjectOptions } from "@/server/classes";
import { studentHome, teacherHome } from "@/server/dashboard";

export const metadata: Metadata = { title: "Home" };

const Row = ({ href, title, sub, end }: { href: string; title: string; sub?: React.ReactNode; end?: React.ReactNode }) => (
  <li className="border-t border-line first:border-0"><Link href={href} className="flex min-h-16 items-center justify-between gap-4 px-5 py-3 hover:bg-sunken"><span className="min-w-0"><span className="block font-medium break-words">{title}</span>{sub && <span className="block text-sm text-muted">{sub}</span>}</span><span className="shrink-0 text-right">{end}</span></Link></li>
);
const Section = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="mt-10"><h2 className="mb-4">{title}</h2>{children}</section>;

export default async function Dashboard() {
  const user = await requirePageUser();
  return user.role === "student" ? <StudentHome user={user} /> : <StaffHome user={user} />;
}

async function StudentHome({ user }: { user: ReadyUser }) {
  const { classes, todo, results, upcoming } = await studentHome(user);
  const live = classes.find((c) => c.live);
  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} lead={todo.length ? `You have ${plural(todo.length, "thing")} to do.` : "You're all caught up."}><JoinClass /></PageHeader>
      {live && <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#4338ca] px-6 py-5 text-white"><div><p className="text-lg font-semibold">{live.name} is live now</p><p className="text-[#e0e7ff]">Join to be marked present and answer questions.</p></div><LinkButton href={`/classes/${live.id}/live`} className="bg-white! text-[#3730a3]! hover:bg-[#eef2ff]!">Join class</LinkButton></div>}
      {!classes.length ? <Empty title="Join your first class" action={<JoinClass />}>Ask your teacher for the six-character class code.</Empty> : (
        <>
          <Section title="To do">{todo.length ? <Panel><ul>{todo.slice(0, 8).map((t) => <Row key={t.key} href={t.href} title={t.title} sub={`${t.kind} in ${t.where}`} end={<>{t.urgent && <Badge tone={t.urgent === "Late" ? "danger" : "warn"}>{t.urgent}</Badge>}<span className="block text-sm text-muted">{t.due ? `Due ${fmtDateTime(t.due)}` : "No due date"}</span></>} />)}</ul></Panel> : <p className="text-muted">Nothing due. New assignments and exams will show up here.</p>}</Section>
          <Section title="Your classes"><ClassList classes={classes} showTeacher /></Section>
        </>
      )}
      <div className="grid gap-x-8 lg:grid-cols-2">
        {upcoming.length > 0 && <Section title="Coming up"><Panel><ul>{upcoming.map(({ exam }) => <Row key={String(exam._id)} href={`/exams/${exam._id}`} title={exam.title} sub={exam.subject} end={<span className="text-sm text-muted">Opens {fmtDateTime(exam.startDate)}</span>} />)}</ul></Panel></Section>}
        {results.length > 0 && <Section title="Recent results"><Panel><ul>{results.map(({ attempt, exam, pending }) => <Row key={String(attempt._id)} href={`/attempts/${attempt._id}`} title={exam?.title ?? "Removed exam"} sub={exam?.subject} end={pending ? <Badge tone="warn">Being marked</Badge> : <span className="num text-lg font-semibold">{Math.round(attempt.percentage)}%</span>} />)}</ul></Panel></Section>}
      </div>
    </>
  );
}

async function StaffHome({ user }: { user: ReadyUser }) {
  const [{ classes, review, running, liveCode, upcoming }, subjects] = await Promise.all([teacherHome(user), subjectOptions()]);
  const waiting = review.reduce((n, r) => n + r.count, 0);
  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} lead={waiting ? `${plural(waiting, "item")} waiting for you.` : "Nothing is waiting for you."}><LinkButton href="/exams/new" variant="secondary">New exam</LinkButton><NewClass subjects={subjects} /></PageHeader>
      {(review.length > 0 || liveCode > 0) && <Section title="Waiting for you"><Panel><ul>{review.map((r) => <Row key={r.href} href={r.href} title={r.title} end={<Badge tone="warn">{r.count} {r.href.startsWith("/admin") ? "waiting" : "to mark"}</Badge>} />)}</ul></Panel></Section>}
      {running.length > 0 && <Section title="Open exams"><Panel><ul>{running.map((e) => <Row key={e.id} href={e.working ? `/exams/${e.id}/monitor` : `/exams/${e.id}`} title={e.title} sub={e.end ? `Closes ${fmtDateTime(e.end)}` : "No closing time"} end={e.working ? <Badge tone="brand">{e.working} writing now</Badge> : <span className="text-sm text-muted">Nobody writing</span>} />)}</ul></Panel></Section>}
      <Section title={user.role === "admin" ? "All classes" : "Your classes"}>{classes.length ? <ClassList classes={classes} showTeacher={user.role === "admin"} /> : <Empty title="Create your first class" action={<NewClass subjects={subjects} />}>You&rsquo;ll get a code to share. Students join with it.</Empty>}</Section>
      {upcoming.length > 0 && <Section title="Scheduled exams"><Panel><ul>{upcoming.map((e) => <Row key={String(e._id)} href={`/exams/${e._id}`} title={e.title} sub={e.class} end={<span className="text-sm text-muted">Opens {fmtDateTime(e.startDate)}</span>} />)}</ul></Panel></Section>}
    </>
  );
}
