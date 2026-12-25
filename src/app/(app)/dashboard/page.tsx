import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JoinClass, NewClass } from "@/components/class-forms";
import { ClassList } from "@/components/class-list";
import { Feed } from "@/components/community";
import { greeting, TodayCount, Week } from "@/components/home";
import { DayBars, FeedCard } from "@/components/home-cards";
import { InstagramCard } from "@/components/instagram";
import { ManagementHome } from "@/components/management-dashboard";
import Link from "@/components/link";
import { RollHome } from "@/components/roll-call";
import { CodingWeek, ComingUp, Courses, Hero, Month, NextStep } from "@/components/student-home";
import { Today } from "@/components/timetable";
import { Avatar, Badge, DateTile, Empty, LinkButton, List, Meter, PageHeader, Panel, Ring, Row, Section } from "@/components/ui";
import { ClosedPage } from "@/components/wrong-link";
import { fmtAgo, fmtDateTime, plural } from "@/lib/format";
import { isLearnerRole } from "@/lib/rbac";
import { requirePageUser, type ReadyUser } from "@/lib/session";
import { subjectOptions, teacherOptions } from "@/server/classes";
import { missing, today } from "@/server/attendance";
import { around, feed, inExam } from "@/server/community";
import { studentHome, teacherHome } from "@/server/dashboard";
import { insightsFor, studentCards } from "@/server/home";
import { readyPlans } from "@/server/plan";
import { studentBoard, teacherNext } from "@/server/student-home";
import { examsTaught } from "@/server/taught";

export const metadata: Metadata = { title: "Home" };
const more = (href: string, label: string) => <Link href={href} className="rounded-lg px-2 py-1.5 font-medium text-brand-strong hover:bg-brand-soft">{label}</Link>;

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const user = await requirePageUser(), { closed, view, teacher } = await searchParams;
  if (user.role === "fellowship") redirect("/community");
  // The Architect has a home of their own, and reaches this one from the menu.
  const looksOver = user.role === "management" || (user.role === "admin" && (view === "teachers" || view === "students"));
  if (isLearnerRole(user.role)) return <><ClosedPage who={closed} /><StudentHome user={user} /></>;
  return <><ClosedPage who={closed} />{looksOver ? <ManagementHome user={user} teacher={typeof teacher === "string" ? teacher : ""} /> : <StaffHome user={user} />}<InstagramCard className="mt-10 sm:max-w-sm" /></>;
}

async function StudentHome({ user }: { user: ReadyUser }) {
  // The community part doesn't need the classes, so both halves are read side by side.
  const [[closed, first, member], [home, board, cards]] = await Promise.all([
    inExam(user).then((closed) => Promise.all([closed, closed ? { posts: [], next: null } : feed(user, { tab: "all" }), closed ? null : around(user)] as const)),
    studentHome(user).then((home) => Promise.all([home, today(home.classes).then((now) => studentBoard(user, home, now)), studentCards(user, home)] as const)),
  ]), { classes, marked } = home;
  const average = marked.length ? marked.reduce((n, r) => n + r.attempt.percentage, 0) / marked.length : 0, side = "grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]";
  // Work and exams have their own place above, so the feed keeps to news, results and practice.
  const news = cards.filter((c) => c.kind !== "todo" && c.kind !== "opens");
  return (
    <>
      <PageHeader title={greeting(user.name)} lead={`${board.day}. ${board.lead}`}><JoinClass /></PageHeader>
      <RollHome live={classes.some((c) => c.live)} />
      {classes.length === 0 ? <div className="mb-10"><Empty title="Join your first class" action={<JoinClass />}>Ask your teacher for the six-character class code.</Empty><InstagramCard className="mt-5 sm:max-w-sm" /></div> : (
        <div className={`${side} mb-12`}>
          <div className="min-w-0 space-y-5">
            <NextStep next={board.next} blocks={board.blocks} />
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2"><Courses items={board.courses} /><CodingWeek {...board.coding} /></div>
          </div>
          <div className="space-y-5"><div className="max-lg:hidden"><Month {...board.month} /></div><ComingUp items={board.soon} /><InstagramCard /></div>
        </div>
      )}
      <div className={side}>
        <div className="min-w-0">
          <h2 className="mb-4">What&rsquo;s new</h2>
          {closed && <p className="mb-4 rounded-2xl border border-line bg-surface px-5 py-4">Community posts come back as soon as you submit your exam.</p>}
          <Feed first={first} query={{ tab: "all" }} name={user.name} photo={user.photo} canPost={!closed && !member?.paused} cards={news.map((c) => ({ key: c.key, node: <FeedCard card={c} /> }))} empty={<Empty title="Start the conversation">Share something you built, a doubt you solved or a photo from class.</Empty>} />
        </div>
        <aside className="space-y-5 max-lg:hidden lg:sticky lg:top-9 lg:mt-12">
          {marked.length > 0 && <Panel><Link href="/results" className="flex items-center gap-4 rounded-2xl p-5 transition-colors hover:bg-sunken"><Ring value={average} className="size-18 text-lg" /><span><span className="block font-semibold">Report card</span><span className="text-sm text-muted">{marked.length > 1 ? `Average of your last ${marked.length}` : "From your first result"}</span></span></Link></Panel>}
          {board.came && <Panel><Link href={classes.length === 1 ? `/classes/${classes[0]!.id}/attendance` : "/classes"} className="flex items-center gap-4 rounded-2xl p-5 transition-colors hover:bg-sunken"><Ring value={(board.came.attended / board.came.held) * 100} className="size-18 text-lg" /><span><span className="block font-semibold">Attendance</span><span className="text-sm text-muted">Came to {board.came.attended} of {board.came.held}</span></span></Link></Panel>}
          {member && member.tags.length > 0 && <Panel className="p-5"><h2 className="mb-3 text-base!">Popular topics</h2><ul className="flex flex-wrap gap-2">{member.tags.map((t) => <li key={t.tag}><Link href={`/community?tag=${encodeURIComponent(t.tag)}`} className="inline-flex min-h-9 items-center rounded-full bg-sunken px-3 font-medium transition-colors hover:bg-brand-soft hover:text-brand-strong">#{t.tag}</Link></li>)}</ul></Panel>}
        </aside>
      </div>
    </>
  );
}

async function StaffHome({ user }: { user: ReadyUser }) {
  const admin = user.role === "admin", [home, subjects, teachers, n] = await Promise.all([teacherHome(user), admin ? subjectOptions() : [], admin ? teacherOptions() : [], examsTaught(user).then((exams) => insightsFor(user, exams))]), { classes, review, running, liveCode, students, upcoming, week } = home;
  const [now, away] = await Promise.all([today(classes), missing(classes)]), timed = classes.some((c) => c.slots.length);
  const waiting = review.reduce((t, r) => t + r.count, 0);
  // Someone can be both away and behind. They get one row for each reason, worst attendance first.
  const care = [...away.map((s) => ({ key: `a${s.classId}${s.student}`, href: `/classes/${s.classId}/attendance`, name: s.name, photo: s.photo, sub: s.className, why: `Missed ${s.missed} in a row` })), ...n.help.map((s) => ({ key: `h${s.id}`, href: `/attempts/${s.attemptId}`, name: s.name, photo: s.photo, sub: `${plural(s.count, "exam")} in 30 days`, why: `${s.average}% average` }))];
  const stats: [string, string | number, string][] = [["Students", students, "/classes"], ["Waiting for you", waiting, "#waiting"], ["Exams taken, 30 days", n.taken, "/exams"], ["Average score", n.average === null ? "None yet" : `${n.average}%`, "/exams"]];
  const add = admin && <NewClass subjects={subjects} teachers={teachers} me={user.id} plans={readyPlans} />;
  const none = (text: string) => <p className="text-muted">{text}</p>;
  return (
    <>
      <PageHeader title={greeting(user.name)} lead={waiting ? `${plural(waiting, "item")} waiting for you.` : "Nothing is waiting for you."}><LinkButton href="/exams/new" variant="secondary">New exam</LinkButton>{add}</PageHeader>
      <div className="mb-10 grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          {classes.length > 0 && <Hero next={teacherNext(home, now)}><TodayCount items={now} students={students} /></Hero>}
          {classes.length > 0 && <Section title="Today" end={more("/timetable", "Timetable")}>{now.length ? <Today staff items={now} showTeacher={user.role === "admin"} /> : <Panel className="flex flex-wrap items-center justify-between gap-3 p-5">{timed ? none("No class is planned today.") : <><p className="text-muted">Add your batch timings to see your day here and take attendance in one tap.</p><LinkButton href="/timetable" variant="secondary">Add timings</LinkButton></>}</Panel>}</Section>}
        </div>
        <Panel id="waiting" className="scroll-mt-20 overflow-hidden"><h2 className="px-5 pt-5 pb-3">Waiting for you</h2>{review.length ? <ul>{review.slice(0, 5).map((r) => <Row key={r.href} href={r.href} lead={<span className="num grid size-11 shrink-0 place-items-center rounded-xl bg-warn-soft text-lg font-semibold text-warn">{r.count}</span>} title={r.title} sub={r.href.startsWith("/admin") ? "waiting" : "to mark"} />)}</ul> : <div className="px-5 pb-5">{none(`Nothing to mark.${liveCode > 0 ? ` ${plural(liveCode, "live answer")} still being checked.` : ""}`)}</div>}</Panel>
      </div>
      {care.length > 0 && <Section title="Students who need you" className="mb-10"><List>{care.map((s) => <Row key={s.key} href={s.href} lead={<Avatar name={s.name} photo={s.photo} className="size-11 text-sm" />} title={s.name} sub={s.sub} end={<Badge tone="danger">{s.why}</Badge>} />)}</List></Section>}
      <Section title="This week"><Week items={week} /></Section>
      <Section title={user.role === "admin" ? "All classes" : "Your classes"} className="mt-10" end={classes.length > 6 && more("/classes", "All classes")}>{classes.length ? <ClassList classes={classes.slice(0, 6)} showTeacher={user.role === "admin"} /> : <Empty title={admin ? "Create your first class" : "No classes yet"} action={add}>{admin ? "You’ll get a code to share. Students join with it." : "The admin makes a class and gives it to you. It shows up here."}</Empty>}</Section>
      <Section title="How it’s going" className="mt-10"><div className="space-y-5">
      <Panel className="grid grid-cols-2 overflow-hidden md:grid-cols-4">{stats.map(([label, value, href], i) => <Link key={label} href={href} className={`border-line p-5 transition-colors hover:bg-sunken ${i % 2 ? "border-l" : ""} ${i > 1 ? "max-md:border-t" : ""} ${i === 2 ? "md:border-l" : ""}`}><span className="num block text-3xl font-semibold [font-stretch:112%]">{value}</span><span className="text-muted">{label}</span></Link>)}</Panel>
      <div className="grid items-start gap-5 lg:grid-cols-12">
        <Panel className="p-5 sm:p-6 lg:col-span-7"><h2 className="mb-6">Exams handed in</h2><DayBars days={n.days} /></Panel>
        <Panel className="p-5 sm:p-6 lg:col-span-5"><h2 className="mb-5">How exams are going</h2>{n.exams.length ? <ul className="space-y-4">{n.exams.map((e) => <li key={e.id}><Link href={`/exams/${e.id}/results`} className="group block"><span className="mb-1.5 flex justify-between gap-4"><span className="min-w-0 truncate font-medium group-hover:text-brand-strong">{e.title}<span className="font-normal text-muted">, {plural(e.count, "student")}</span></span><span className="num font-medium">{e.average}%</span></span><Meter value={e.average} label={`${e.average}% average`} /></Link></li>)}</ul> : none("Averages show up here once an exam is marked.")}</Panel>
      </div></div></Section>
      <div className="mt-10 grid items-start gap-x-5 gap-y-10 lg:grid-cols-2">
        <Section title="Exams open and coming up" end={more("/exams", "All exams")}>{running.length + upcoming.length ? <List>{running.slice(0, 4).map((e) => <Row key={e.id} href={e.working ? `/exams/${e.id}/monitor` : `/exams/${e.id}`} lead={<DateTile date={e.end} tone="brand" />} title={e.title} sub={e.end ? `Closes ${fmtDateTime(e.end)}` : "No closing time"} end={<Badge tone="brand">{e.working ? `${e.working} writing now` : "Open"}</Badge>} />)}{upcoming.slice(0, 4).map((e) => <Row key={String(e._id)} href={`/exams/${e._id}`} lead={<DateTile date={e.startDate} />} title={e.title} sub={`Opens ${fmtDateTime(e.startDate)}`} />)}</List> : <Panel className="p-5">{none("No exam is open or planned.")}</Panel>}</Section>
        <Section title="In the community" end={n.reported > 0 ? <Link href="/community/reports"><Badge tone="warn">{n.reported} reported</Badge></Link> : more("/community", "See all")}>{n.posts.length ? <List>{n.posts.map((p) => <Row key={p.id} href={`/community/${p.id}`} lead={<Avatar name={p.author} photo={p.face} className="size-11 text-sm" />} title={p.author} sub={p.text || (p.photo ? "Shared a photo" : "Shared some code")} end={<span className="text-sm text-muted">{fmtAgo(p.at)}</span>} />)}</List> : <Panel className="p-5">{none("Nobody has posted yet.")}</Panel>}</Section>
      </div>
    </>
  );
}
