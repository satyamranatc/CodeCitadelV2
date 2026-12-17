import type { Metadata } from "next";
import { NewCourse } from "@/components/courses";
import { BookOpen, Check, Play } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { SelfCourses, type SelfCourse } from "@/components/self-courses";
import { Badge, Button, Choices, cx, Empty, LinkButton, Meter, PageHeader, Panel } from "@/components/ui";
import { COURSE_LEVELS, howLong, TOPICS } from "@/lib/courses";
import { connectDb } from "@/lib/db";
import { plural } from "@/lib/format";
import { FOUNDATIONS, GROUPS, isReady, LOOKS, notesFor } from "@/lib/notes";
import { isStaff, requirePageUser } from "@/lib/session";
import { courses, goOn, topicNames, type CourseCard } from "@/server/courses";
export const metadata: Metadata = { title: "Courses" };
const TINT = ["bg-brand-soft", "bg-gold-soft", "bg-[#dcf5ea] dark:bg-[#0a2c20]"];

/** The written subjects, as courses to read. The whole list never changes while the site runs. */
const SELF: SelfCourse[] = GROUPS.flatMap(([topic, slugs], g) => slugs.map((x) => notesFor(x)!).filter(isReady).map((s) => ({ slug: s.slug, name: s.name, about: LOOKS[s.slug]![1], art: LOOKS[s.slug]![0], topic, tint: TINT[g % TINT.length]!, minutes: s.minutes ?? 0, chapters: s.chapters.filter((c) => c.body).map((c): [string, string] => [c.slug, c.title]) })));
const SOON = FOUNDATIONS.map((x) => notesFor(x)!).filter((s) => !isReady(s));

export default async function Courses({ searchParams }: PageProps<"/learn">) {
  const user = await requirePageUser(); await connectDb();
  const staff = isStaff(user), [all, topics, sp] = await Promise.all([courses(user), staff ? topicNames(TOPICS) : [], searchParams]);
  // Links to a topic are older than the tabs, and always meant the videos.
  const videos = sp.tab === "videos" || typeof sp.topic === "string", written = all.filter((c) => c.reading), filmed = all.filter((c) => !c.reading);
  return (
    <>
      <PageHeader title="Courses" art={<RoadArt name={videos ? "rocket" : "books"} />} lead="Read at your own speed, or watch your teacher explain it. Every course is free and open to you.">{staff && <NewCourse topics={topics}><Button>Make a course</Button></NewCourse>}</PageHeader>
      <nav aria-label="Kind of course" className="mb-8 grid grid-cols-2 gap-1.5 rounded-2xl bg-sunken p-1.5 sm:max-w-xl"><Tab href="/learn" on={!videos} Icon={BookOpen} name="Self learning" about="Read, with diagrams" n={SELF.length + written.length} /><Tab href="/learn?tab=videos" on={videos} Icon={Play} name="Video courses" about="Watch on YouTube" n={filmed.length} /></nav>
      {videos ? <Videos list={filmed} topic={typeof sp.topic === "string" ? sp.topic : ""} staff={staff} /> : <>
        <SelfCourses items={SELF} />
        {written.length > 0 && <section className="mt-12"><h2 className="mb-5">Written by your teachers</h2><ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{written.map((c) => <li key={c.id}><Card c={c} tint={TINT[0]!} /></li>)}</ul></section>}
        {SOON.length > 0 && <section className="mt-12"><h2>Coming soon</h2><p className="mt-1.5 max-w-[60ch] text-muted">What every programmer should know, in any language. Open one to see its chapters.</p>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{SOON.map((s) => <li key={s.slug}><Link href={`/notes/${s.slug}`} className="group flex h-full items-center gap-4 rounded-2xl border border-dashed border-line-strong p-4 transition-colors hover:border-brand sm:p-5"><RoadArt name={LOOKS[s.slug]![0]} className="size-18 shrink-0" /><span className="min-w-0"><span className="block text-lg leading-snug font-semibold group-hover:text-brand-strong">{s.name}</span><span className="mt-1 block text-sm text-muted">{LOOKS[s.slug]![1]}</span><span className="num mt-2 block text-sm font-medium">{plural(s.chapters.length, "chapter")} planned</span></span></Link></li>)}</ul></section>}
        <p className="mt-8 text-muted">More subjects are being written. <Link href="/notes" className="font-medium text-brand-strong underline underline-offset-4">See what is on the way</Link></p>
      </>}
    </>
  );
}
function Tab({ href, on, Icon, name, about, n }: { href: string; on: boolean; Icon: typeof Play; name: string; about: string; n: number }) {
  return <Link href={href} scroll={false} aria-current={on ? "page" : undefined} className={cx("flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 transition-colors sm:px-4", on ? "bg-surface shadow-sm" : "text-muted hover:text-ink")}>
    <span aria-hidden className={cx("grid size-10 shrink-0 place-items-center rounded-lg transition-colors max-sm:hidden", on ? "bg-brand text-on-brand" : "bg-line")}><Icon className="size-5" /></span>
    <span className="min-w-0"><span className="block font-semibold">{name}<span className="num ml-1.5 text-sm font-normal text-muted">{n}</span></span><span className="block text-sm text-muted">{about}</span></span></Link>;
}
function Videos({ list: all, topic, staff }: { list: CourseCard[]; topic: string; staff: boolean }) {
  const by = [...Map.groupBy(all, (c) => c.topic)].sort(([a], [b]) => a.localeCompare(b)), on = by.find(([t]) => t === topic)?.[0] ?? "", now = goOn(all), mine = all.filter((c) => c.mine), list = on ? all.filter((c) => c.topic === on) : all;
  if (!all.length) return <Empty title="No video courses yet">{staff ? "Make the first one. Paste your YouTube links and write a few notes. It stays a draft until you publish it." : "Your teachers are recording them. Until then, pick a course under Self learning."}</Empty>;
  return (
    <>
      {now?.mine && <Panel className="mb-9 overflow-hidden"><div className="flex items-center gap-5 p-5 sm:gap-8 sm:p-7"><RoadArt name={now.art} className="size-24 shrink-0 max-sm:hidden sm:size-28" /><div className="min-w-0 flex-1"><p className="text-muted">{now.mine.done ? "Go on with" : "You started"} {now.title}</p><h2 className="mt-0.5 text-2xl break-words">{now.mine.title}</h2><p className="num mt-1 text-muted">{now.mine.done} of {now.count} lessons done</p><LinkButton href={`/learn/${now.id}/${now.mine.next}`} className="mt-4 max-sm:w-full">Continue</LinkButton></div></div><Meter value={now.mine.percent} label={`${now.mine.done} of ${now.count} lessons done`} /></Panel>}
      {by.length > 1 && <div className="mb-7"><Choices label="Topic" items={[{ href: "/learn?tab=videos", on: !on, label: <>All<Count n={all.length} /></> }, ...by.map(([t, l]) => ({ href: `/learn?tab=videos&topic=${encodeURIComponent(t)}`, on: t === on, label: <>{t}<Count n={l.length} /></> }))]} /></div>}
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.map((c) => <li key={c.id}><Card c={c} tint={TINT[by.findIndex(([t]) => t === c.topic) % TINT.length]!} /></li>)}</ul>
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
