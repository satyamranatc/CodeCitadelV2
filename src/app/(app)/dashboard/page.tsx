import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { AethriaDesk } from "@/components/aethria-desk";
import { JoinClass, NewClass } from "@/components/class-forms";
import { ClassList } from "@/components/class-list";
import { Feed } from "@/components/community";
import { greeting, TodayCount, Week } from "@/components/home";
import { FeedCard } from "@/components/home-cards";
import { InstagramCard } from "@/components/instagram";
import { ManagementHome } from "@/components/management-dashboard";
import Link from "@/components/link";
import { PraiseSpotlight } from "@/components/praise-spotlight";
import { RollHome } from "@/components/roll-call";
import { Shortcuts } from "@/components/shortcuts";
import { ComingUp, Courses, Hero, Month, NewsOfTheHour, NextStep, Progress } from "@/components/student-home";
import { Today } from "@/components/timetable";
import { Avatar, Badge, DateTile, Empty, LinkButton, List, Meter, PageHeader, Panel, Row, Section } from "@/components/ui";
import { ClosedPage } from "@/components/wrong-link";
import { readSeen, SEEN_COOKIE } from "@/lib/citadel";
import { fmtDateTime, plural } from "@/lib/format";
import { vibeForNews } from "@/lib/news-vibe";
import { isLearnerRole, isManagementRole } from "@/lib/rbac";
import { requirePageUser, type ReadyUser } from "@/lib/session";
import { subjectOptions, teacherOptions } from "@/server/classes";
import { missing, today } from "@/server/attendance";
import { around, feed, inExam } from "@/server/community";
import { studentHome, teacherHome } from "@/server/dashboard";
import { insightsFor, studentCards } from "@/server/home";
import { maybeRefreshHourlyNews, newsOfTheHour } from "@/server/news";
import { needsClass } from "@/server/once";
import { readyPlans } from "@/server/plan";
import { activePraisesForHome } from "@/server/praise";
import { studentBoard, teacherNext } from "@/server/student-home";
import { examsTaught } from "@/server/taught";

export const metadata: Metadata = { title: "Home" };
const more = (href: string, label: string) => <Link href={href} className="rounded-lg px-2 py-1.5 font-medium text-brand-strong hover:bg-brand-soft">{label}</Link>;

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const user = await requirePageUser(), { closed, view, teacher, days } = await searchParams;
  if (user.role === "fellowship") redirect("/community");
  // The Architect has a home of their own, and reaches this one from the menu.
  const looksOver = isManagementRole(user.role) || (user.role === "admin" && (view === "teachers" || view === "students"));
  if (isLearnerRole(user.role)) return <><ClosedPage who={closed} /><StudentHome user={user} /></>;
  if (looksOver) {
    return (
      <>
        <ClosedPage who={closed} />
        <ManagementHome
          user={user}
          teacher={typeof teacher === "string" ? teacher : ""}
          days={typeof days === "string" ? days : undefined}
          view={typeof view === "string" ? view : undefined}
        />
      </>
    );
  }
  return <><ClosedPage who={closed} /><StaffHome user={user} /><InstagramCard className="mt-10 sm:max-w-sm" /></>;
}

async function StudentHome({ user }: { user: ReadyUser }) {
  // The community part doesn't need the classes, so all sections load side by side.
  const [[closed, first, member], [home, board, cards, praises], hourlyNews, noClass] = await Promise.all([
    inExam(user).then((closed) => Promise.all([closed, closed ? { posts: [], next: null } : feed(user, { tab: "all" }), closed ? null : around(user)] as const)),
    studentHome(user).then((home) => Promise.all([
      home,
      today(home.classes).then((now) => studentBoard(user, home, now)),
      studentCards(user, home),
      activePraisesForHome(user, home.classes.map((c) => c.id)),
    ] as const)),
    newsOfTheHour(),
    needsClass(user),
  ]), { classes, marked } = home;
  after(() => maybeRefreshHourlyNews());
  const marks = marked.length ? { average: marked.reduce((n, r) => n + r.attempt.percentage, 0) / marked.length, of: marked.length } : null;
  const seen = readSeen((await cookies()).get(SEEN_COOKIE)?.value, user.id);
  const side = "grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]";
  // Work and exams have their own place above, so the feed keeps to news, results and practice.
  const news = cards.filter((c) => c.kind !== "todo" && c.kind !== "opens");
  return (
    <>
      <PageHeader title={greeting(user.name)} lead={`${board.day}. ${board.lead}`}>{classes.length > 0 && <JoinClass variant="secondary" />}</PageHeader>
      <RollHome live={classes.some((c) => c.live)} />
      <div className={praises.length > 0 ? `${side} items-start` : side}>
        {classes.length === 0 ? <Empty title="Join your first class" action={<JoinClass />}>Ask your teacher for the six-character class code.</Empty> : <NextStep next={board.next} blocks={board.blocks} seen={seen} me={user.id} vibe={hourlyNews ? vibeForNews(hourlyNews.story) : null} />}
        {praises.length > 0 ? <PraiseSpotlight items={praises} me={user.id} /> : <NewsOfTheHour item={hourlyNews} />}
      </div>
      <Shortcuts role={user.role} className="mt-5" />
      {/* On a wide screen the news moves up beside the right column. On a phone, classes and progress come before it. */}
      <div className={`${side} mt-5 lg:grid-rows-[auto_1fr]`}>
        {classes.length > 0 && <Courses items={board.courses} />}
        <div className="space-y-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {praises.length > 0 && <NewsOfTheHour item={hourlyNews} />}
          {classes.length > 0 && <ComingUp items={board.soon} />}
          <Progress marks={marks} came={board.came} attendance={classes.length === 1 ? `/classes/${classes[0]!.id}/attendance` : "/classes"} coding={board.coding} />
          <InstagramCard />
          <aside className="space-y-5 max-lg:hidden lg:sticky lg:top-9">
            {classes.length > 0 && <Month {...board.month} />}
            {member && member.tags.length > 0 && <Panel className="p-5"><h2 className="mb-3 text-base!">Popular topics</h2><ul className="flex flex-wrap gap-2">{member.tags.map((t) => <li key={t.tag}><Link href={`/community?tag=${encodeURIComponent(t.tag)}`} className="inline-flex min-h-9 items-center rounded-full bg-sunken px-3 font-medium transition-colors hover:bg-brand-soft hover:text-brand-strong">#{t.tag}</Link></li>)}</ul></Panel>}
          </aside>
        </div>
        <div className={`min-w-0 lg:col-start-1 ${classes.length ? "mt-5" : "lg:row-span-2 lg:row-start-1"}`}>
          <h2 className="mb-4">What&rsquo;s new</h2>
          {closed && <p className="mb-4 rounded-2xl border border-line bg-surface px-5 py-4">Community posts come back as soon as you submit your exam.</p>}
          <Feed first={first} query={{ tab: "all" }} name={user.name} photo={user.photo} canPost={!closed && !member?.paused && !noClass} cards={news.map((c) => ({ key: c.key, node: <FeedCard card={c} /> }))} empty={<Empty title="Start the conversation">Share something you built, a doubt you solved or a photo from class.</Empty>} />
        </div>
      </div>
    </>
  );
}

async function StaffHome({ user }: { user: ReadyUser }) {
  const admin = user.role === "admin", [home, subjects, teachers, n] = await Promise.all([teacherHome(user), admin ? subjectOptions() : [], admin ? teacherOptions() : [], examsTaught(user).then((exams) => insightsFor(user, exams))]), { classes, review, running, liveCode, students, upcoming, week } = home;
  const [now, away, praises] = await Promise.all([today(classes), missing(classes), activePraisesForHome(user, classes.map((c) => c.id))]), timed = classes.some((c) => c.slots.length);
  // A reported post waits for somebody too, so it stands with the marking.
  const pile = [...(n.reported ? [{ href: "/community/reports", title: "Reported posts", count: n.reported }] : []), ...review], waiting = pile.reduce((t, r) => t + r.count, 0);
  // Someone can be both away and behind. They get one row for each reason, worst attendance first.
  const care = [...away.map((s) => ({ key: `a${s.classId}${s.student}`, href: `/classes/${s.classId}/attendance`, name: s.name, photo: s.photo, sub: s.className, why: `Missed ${s.missed} in a row` })), ...n.help.map((s) => ({ key: `h${s.id}`, href: `/attempts/${s.attemptId}`, name: s.name, photo: s.photo, sub: `${plural(s.count, "exam")} in 30 days`, why: `${s.average}% average` }))];
  const stats: [string, string | number, string][] = [["Students", students, "/students"], ["Classes", classes.length, "/classes"], ["Exams taken, 30 days", n.taken, "/exams"], ["Average score", n.average === null ? "None yet" : `${n.average}%`, "/exams"]];
  const add = admin && <NewClass subjects={subjects} teachers={teachers} me={user.id} plans={readyPlans} />;
  const job = (r: (typeof pile)[number]) => <Row key={r.href} href={r.href} lead={<span className="num grid size-11 shrink-0 place-items-center rounded-xl bg-warn-soft text-lg font-semibold text-warn">{r.count}</span>} title={r.title} sub={/^\/(admin|community)/.test(r.href) ? "waiting" : "to mark"} />;
  const none = (text: string) => <p className="text-muted">{text}</p>, two = "grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]";
  return (
    <>
      <PageHeader title={greeting(user.name)} lead={waiting ? `${plural(waiting, "item")} waiting for you.` : "Nothing is waiting for you."}><LinkButton href="/exams/new" variant="secondary">New exam</LinkButton>{classes.length > 0 && add}</PageHeader>
      {praises.length > 0 ? (
        <div className={`${two} items-start`}>
          <div className="space-y-5">
            {classes.length ? <Hero next={teacherNext(home, now)}><TodayCount items={now} students={students} /></Hero> : <Empty title={admin ? "Create your first class" : "No classes yet"} action={add}>{admin ? "You’ll get a code to share. Students join with it." : "The admin makes a class and gives it to you. It shows up here."}</Empty>}
            <AethriaDesk name={user.name} />
          </div>
          <div className="space-y-5">
            <PraiseSpotlight items={praises} me={user.id} />
            <Panel id="waiting" className="scroll-mt-20 overflow-hidden"><h2 className="px-5 pt-5 pb-3 text-base!">Waiting for you</h2>{pile.length ? <ul>{pile.slice(0, 4).map(job)}</ul> : <div className="px-5 pb-5">{none(`Nothing to mark.${liveCode > 0 ? ` ${plural(liveCode, "live answer")} still being checked.` : ""}`)}</div>}{pile.length > 4 && <details className="border-t border-line"><summary className="flex min-h-13 items-center px-5 font-medium text-brand-strong">{pile.length - 4} more</summary><ul className="border-t border-line">{pile.slice(4).map(job)}</ul></details>}</Panel>
          </div>
        </div>
      ) : (
        <>
          <div className={two}>
            {classes.length ? <Hero next={teacherNext(home, now)}><TodayCount items={now} students={students} /></Hero> : <Empty title={admin ? "Create your first class" : "No classes yet"} action={add}>{admin ? "You’ll get a code to share. Students join with it." : "The admin makes a class and gives it to you. It shows up here."}</Empty>}
            <Panel id="waiting" className="scroll-mt-20 overflow-hidden"><h2 className="px-5 pt-5 pb-3 text-base!">Waiting for you</h2>{pile.length ? <ul>{pile.slice(0, 4).map(job)}</ul> : <div className="px-5 pb-5">{none(`Nothing to mark.${liveCode > 0 ? ` ${plural(liveCode, "live answer")} still being checked.` : ""}`)}</div>}{pile.length > 4 && <details className="border-t border-line"><summary className="flex min-h-13 items-center px-5 font-medium text-brand-strong">{pile.length - 4} more</summary><ul className="border-t border-line">{pile.slice(4).map(job)}</ul></details>}</Panel>
          </div>
          <AethriaDesk name={user.name} className="mt-5" />
        </>
      )}
      <Shortcuts role={user.role} className="mt-5 mb-10" />
      {classes.length > 0 && <div className={`mb-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-5 gap-y-10 ${care.length ? "xl:grid-cols-[minmax(0,1fr)_20rem]" : ""}`}>
        <Section title="Today" end={more("/timetable", "Timetable")}>{now.length ? <Today staff items={now} showTeacher={admin} /> : <Panel className="flex flex-wrap items-center justify-between gap-3 p-5">{timed ? none("No class is planned today.") : <><p className="text-muted">Add your batch timings to see your day here and take attendance in one tap.</p><LinkButton href="/timetable" variant="secondary">Add timings</LinkButton></>}</Panel>}</Section>
        {care.length > 0 && <Section title="Students who need you" end={care.length > 4 && more("/students", "All")}><List>{care.slice(0, 4).map((s) => <Row key={s.key} href={s.href} lead={<Avatar name={s.name} photo={s.photo} className="size-11 text-sm" />} title={s.name} sub={<><span className="font-medium text-danger">{s.why}</span>, {s.sub}</>} />)}</List></Section>}
      </div>}
      <Section title="This week"><Week items={week} /></Section>
      {classes.length > 0 && <Section title={admin ? "All classes" : "Your classes"} className="mt-10" end={classes.length > 6 && more("/classes", "All classes")}><ClassList classes={classes.slice(0, 6)} showTeacher={admin} /></Section>}
      <Section title="How it’s going" className="mt-10">
        <Panel className="grid grid-cols-2 overflow-hidden md:grid-cols-4">{stats.map(([label, value, href], i) => <Link key={label} href={href} className={`border-line p-5 transition-colors hover:bg-sunken ${i % 2 ? "border-l" : ""} ${i > 1 ? "max-md:border-t" : ""} ${i === 2 ? "md:border-l" : ""}`}><span className="num block text-3xl font-semibold [font-stretch:112%]">{value}</span><span className="text-muted">{label}</span></Link>)}</Panel>
        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-2">
          <Panel className="overflow-hidden"><div className="flex items-center justify-between gap-4 px-5 pt-4 pb-2"><h2 className="text-base!">Exams open and coming up</h2>{more("/exams", "All")}</div>{running.length + upcoming.length ? <ul>{running.slice(0, 4).map((e) => <Row key={e.id} href={e.working ? `/exams/${e.id}/monitor` : `/exams/${e.id}`} lead={<DateTile date={e.end} tone="brand" />} title={e.title} sub={e.end ? `Closes ${fmtDateTime(e.end)}` : "No closing time"} end={<Badge tone="brand">{e.working ? `${e.working} writing now` : "Open"}</Badge>} />)}{upcoming.slice(0, 3).map((e) => <Row key={String(e._id)} href={`/exams/${e._id}`} lead={<DateTile date={e.startDate} />} title={e.title} sub={`Opens ${fmtDateTime(e.startDate)}`} />)}</ul> : <div className="px-5 pb-5">{none("No exam is open or planned.")}</div>}</Panel>
          <Panel className="p-5"><h2 className="mb-4 text-base!">How exams are going</h2>{n.exams.length ? <ul className="space-y-4">{n.exams.map((e) => <li key={e.id}><Link href={`/exams/${e.id}/results`} className="group block"><span className="mb-1.5 flex justify-between gap-4"><span className="min-w-0 truncate font-medium group-hover:text-brand-strong">{e.title}<span className="font-normal text-muted">, {plural(e.count, "student")}</span></span><span className="num font-medium">{e.average}%</span></span><Meter value={e.average} label={`${e.average}% average`} /></Link></li>)}</ul> : none("Averages show up here once an exam is marked.")}</Panel>
        </div>
      </Section>
    </>
  );
}
