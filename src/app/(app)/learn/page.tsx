import type { Metadata } from "next";
import { NewCourse } from "@/components/courses";
import { ArrowRight, Check } from "@/components/icons";
import Link from "@/components/link";
import { ShelfCard } from "@/components/path/shelf";
import { WORLD } from "@/components/path/world";
import { asStudent, BackToManage, ManageView, SeeAsStudent } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, Button, Choices, cx, Empty, LinkButton, List, Meter, PageHeader, Panel, Row, Section, TableWrap, td, th } from "@/components/ui";
import { COURSE_LEVELS, howLong, TOPICS } from "@/lib/courses";
import { connectDb } from "@/lib/db";
import { plural } from "@/lib/format";
import { EDITORS } from "@/lib/path/shelf";
import { isStaff, requirePageUser, type ReadyUser } from "@/lib/session";
import { courses, goOn, topicNames, type CourseCard } from "@/server/courses";
import { journeys, type JourneyCard } from "@/server/path";
export const metadata: Metadata = { title: "Courses" };
const TINT = ["bg-brand-soft", "bg-gold-soft", "bg-[#dcf5ea] dark:bg-[#0a2c20]"];

/** Courses with levels come first, each a world of its own. Below them is what the teachers here have made. They have nothing to do with the notes. */
export default async function Courses({ searchParams }: PageProps<"/learn">) {
  const user = await requirePageUser(); await connectDb();
  const staff = isStaff(user), sp = await searchParams;
  if (staff && !asStudent(sp)) return <Manage user={user} sp={sp} />;
  const [all, worlds] = await Promise.all([courses(user), journeys(user)]), now = worlds.filter((w) => w.started && w.next).sort((a, b) => b.at - a.at)[0];
  return (
    <>
      {staff && <BackToManage href="/learn" />}
      <PageHeader title="Courses" art={<RoadArt name="browser" />} lead="Pick a world and go through it level by level. You touch everything, a guide helps you, and a small test ends each chapter." />
      <ul className="grid grid-cols-1 gap-5 lg:grid-cols-3">{worlds.filter((w) => !EDITORS.has.includes(w.id)).map((w) => <li key={w.id}><World w={w} on={w.id === now?.id} /></li>)}<li><ShelfCard list={worlds.filter((w) => EDITORS.has.includes(w.id))} /></li></ul>
      <section id="teachers" className="mt-14 scroll-mt-6"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl">From your teachers</h2><p className="mt-1 text-muted">Lessons to watch or read, recorded at your institute.</p></div></div>
        <Videos list={all} topic={typeof sp.topic === "string" ? sp.topic : ""} staff={staff} /></section>
    </>
  );
}
/** The staff side: the courses made here, which only the admin changes, with who is watching, and how far the class is in the ones with levels. */
async function Manage({ user, sp }: { user: ReadyUser; sp: Awaited<PageProps<"/learn">["searchParams"]> }) {
  const admin = user.role === "admin", [all, topics] = await Promise.all([courses(user), admin ? topicNames(TOPICS) : []]), list = [...all].sort((a, b) => Number(b.canEdit) - Number(a.canEdit) || Number(a.published) - Number(b.published));
  const state = (c: CourseCard) => (c.published ? <Badge tone="brand">Published</Badge> : <Badge tone="warn">Draft</Badge>), make = admin && <NewCourse topics={topics}><Button>Make a course</Button></NewCourse>;
  return (
    <>
      <PageHeader title="Courses" art={<RoadArt name="rocket" />} lead={admin ? "Make lessons, publish them, and follow how far students are." : "See what your students can learn here, and how far they are."}>{make}<LinkButton variant="secondary" href="/roadmap">Roadmap</LinkButton><SeeAsStudent href="/learn" /></PageHeader>
      <Section title="Lessons made here" className="mb-12">{!list.length ? <Empty title="No lessons yet">{admin ? "Make the first one. Paste your YouTube links and write a few notes. It stays a draft until you publish it." : "The admin adds lessons here."}</Empty> : <>
        <List className="sm:hidden">{list.map((c) => <Row key={c.id} href={c.canEdit ? `/learn/${c.id}/edit` : `/learn/${c.id}`} title={c.title} sub={`${plural(c.count, "lesson")}, ${plural(c.students, "student")} watching`} end={state(c)} />)}</List>
        <div className="max-sm:hidden"><TableWrap pin><thead><tr>{["Course", "Status", "Lessons", "Students watching", "By"].map((h) => <th key={h} className={th}>{h}</th>)}<th className={th}><span className="sr-only">Actions</span></th></tr></thead><tbody>{list.map((c) => <tr key={c.id}><th scope="row" className={`${td} text-left font-medium`}><Link href={`/learn/${c.id}`} className="tap hover:text-brand-strong">{c.title}<span className="block text-sm font-normal text-muted">{c.topic}, {COURSE_LEVELS[c.level]}</span></Link></th><td className={td}>{state(c)}</td><td className={`${td} num`}>{c.count}</td><td className={`${td} num`}>{c.students}</td><td className={td}>{c.by}</td><td className={`${td} text-right`}>{c.canEdit && <LinkButton size="sm" variant="quiet" href={`/learn/${c.id}/edit`}>Edit</LinkButton>}</td></tr>)}</tbody></TableWrap></div></>}</Section>
      <h2 className="mb-5 text-2xl">Courses with levels</h2>
      <ManageView user={user} area="paths" path="/learn" sp={sp} thing="stop" />
    </>
  );
}
function World({ w, on }: { w: JourneyCard; on: boolean }) {
  const look = WORLD[w.id];
  return (
    <Link href={`/course/${w.id}`} className={cx("group flex h-full flex-col overflow-hidden rounded-3xl transition-shadow duration-300 hover:shadow-[0_24px_50px_-28px_rgb(15_23_42/0.45)]", look.ground)}>
      <div className="flex items-center gap-4 px-6 pt-6 lg:block lg:text-center"><RoadArt name={w.art} className="size-28 shrink-0 transition-transform duration-500 ease-out group-hover:-translate-y-2 max-lg:order-last lg:mx-auto lg:size-52" /><div className="min-w-0 flex-1 lg:mt-3 lg:min-h-32"><h2 className="text-2xl sm:text-3xl">{w.name}</h2><p className={cx("mt-1 text-lg font-medium", look.text)}>{w.line}</p></div></div>
      <ol className="mt-5 grid flex-1 content-start gap-2 px-6">{w.names.map((name, i) => <li key={name} className="flex min-h-11 items-center gap-3 rounded-xl bg-surface/75 px-3 py-2"><span className={cx("num grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold", i < w.levels ? "bg-brand text-on-brand" : "bg-surface")}>{i < w.levels ? <Check aria-label="Passed" className="size-4" /> : i + 1}</span>{name}</li>)}</ol>
      <div className="flex items-center justify-between gap-3 p-6"><span className="num text-base">{w.started ? `${w.got} of ${w.total} stops` : `${w.names.length} levels, ${plural(w.chapters, "chapter")}`}</span><span className={cx("inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-semibold", on || !w.started ? "bg-brand text-on-brand" : "bg-surface")}>{!w.next ? "Look back" : w.started ? "Go on" : "Begin"}<ArrowRight aria-hidden className="size-5 transition-transform group-hover:translate-x-1" /></span></div>
      <Meter value={w.percent} label={`${w.got} of ${w.total} stops done`} />
    </Link>
  );
}
function Videos({ list: all, topic, staff }: { list: CourseCard[]; topic: string; staff: boolean }) {
  const by = [...Map.groupBy(all, (c) => c.topic)].sort(([a], [b]) => a.localeCompare(b)), on = by.find(([t]) => t === topic)?.[0] ?? "", now = goOn(all), mine = all.filter((c) => c.mine), list = on ? all.filter((c) => c.topic === on) : all;
  if (!all.length) return <Empty title="No lessons yet">They are being recorded. Until then, pick one of the worlds above.</Empty>;
  return (
    <>
      {now?.mine && <Panel className="mb-9 overflow-hidden"><div className="flex items-center gap-5 p-5 sm:gap-8 sm:p-7"><RoadArt name={now.art} className="size-24 shrink-0 max-sm:hidden sm:size-28" /><div className="min-w-0 flex-1"><p className="text-muted">{now.mine.done ? "Go on with" : "You started"} {now.title}</p><h2 className="mt-0.5 text-2xl break-words">{now.mine.title}</h2><p className="num mt-1 text-muted">{now.mine.done} of {now.count} lessons done</p><LinkButton href={`/learn/${now.id}/${now.mine.next}`} className="mt-4 max-sm:w-full">Continue</LinkButton></div></div><Meter value={now.mine.percent} label={`${now.mine.done} of ${now.count} lessons done`} /></Panel>}
      {by.length > 1 && <div className="mb-7"><Choices label="Topic" items={[{ href: "/learn#teachers", on: !on, label: <>All<Count n={all.length} /></> }, ...by.map(([t, l]) => ({ href: `/learn?topic=${encodeURIComponent(t)}#teachers`, on: t === on, label: <>{t}<Count n={l.length} /></> }))]} /></div>}
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.map((c) => <li key={c.id}><Card c={c} tint={TINT[by.findIndex(([t]) => t === c.topic) % TINT.length]!} /></li>)}</ul>
      {!staff && mine.length > 0 && <p className="num mt-8 text-muted">You have started {plural(mine.length, "course")} and finished {mine.filter((c) => c.mine!.percent === 100).length}.</p>}
    </>
  );
}
const Count = ({ n }: { n: number }) => <span className="num ml-2 text-sm font-normal text-muted">{n}</span>;
function Card({ c, tint }: { c: CourseCard; tint: string }) {
  return (
    <Link href={`/learn/${c.id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-brand">
      <div className={cx("flex h-36 items-end justify-between gap-3 px-5 pt-4", tint)}><p className="self-start text-sm font-semibold">{c.topic}</p><RoadArt name={c.art} className="-mb-1 size-28 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-1.5" /></div>
      {c.mine && <Meter value={c.mine.percent} label={`${c.mine.done} of ${c.count} lessons done`} />}
      <div className="flex flex-1 flex-col p-5"><div className="flex items-start justify-between gap-3"><h3 className="text-lg leading-snug break-words group-hover:text-brand-strong">{c.title}</h3>{!c.published ? <Badge tone="warn">Draft</Badge> : c.mine?.percent === 100 ? <Check filled aria-label="Finished" className="size-6 shrink-0 text-brand" /> : null}</div>
        {c.summary && <p className="mt-1.5 line-clamp-2 text-muted">{c.summary}</p>}
        <p className="num mt-auto pt-4 text-sm text-muted"><span className="font-medium text-ink">{COURSE_LEVELS[c.level]}</span>, {plural(c.count, "lesson")}{c.seconds > 0 && `, ${howLong(c.seconds)}`}</p>
        <p className="num mt-0.5 text-sm text-muted">{c.mine && c.mine.percent < 100 ? <span className="text-brand-strong">{c.mine.done} of {c.count} done</span> : `By ${c.by}`}</p></div>
    </Link>
  );
}
