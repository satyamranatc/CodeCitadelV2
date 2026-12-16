import type { Metadata } from "next";
import { NewCourse } from "@/components/courses";
import { Check } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, Button, Choices, cx, Empty, LinkButton, Meter, PageHeader, Panel } from "@/components/ui";
import { COURSE_LEVELS, howLong, TOPICS } from "@/lib/courses";
import { connectDb } from "@/lib/db";
import { plural } from "@/lib/format";
import { isStaff, requirePageUser } from "@/lib/session";
import { courses, goOn, topicNames, type CourseCard } from "@/server/courses";
export const metadata: Metadata = { title: "Courses" };
const TINT = ["bg-brand-soft", "bg-gold-soft", "bg-[#dcf5ea] dark:bg-[#0a2c20]"];

export default async function Courses({ searchParams }: PageProps<"/learn">) {
  const user = await requirePageUser(); await connectDb();
  const staff = isStaff(user), [all, topics, sp] = await Promise.all([courses(user), staff ? topicNames(TOPICS) : [], searchParams]);
  const by = [...Map.groupBy(all, (c) => c.topic)].sort(([a], [b]) => a.localeCompare(b)), at = typeof sp.topic === "string" ? sp.topic : "", on = by.find(([t]) => t === at)?.[0] ?? "", now = goOn(all), mine = all.filter((c) => c.mine);
  const add = staff && <NewCourse topics={topics}><Button>Make a course</Button></NewCourse>, list = on ? all.filter((c) => c.topic === on) : all;
  return (
    <>
      <PageHeader title="Courses" art={<RoadArt name="rocket" />} lead={staff ? "Turn your YouTube videos into a course, with notes and diagrams beside every lesson." : "Watch a lesson, read its notes, tick it off. Every course is free and open to you, whichever class you are in."}>{add}</PageHeader>
      {!all.length ? <Empty title="No courses yet">{staff ? "Make the first one. Paste your YouTube links and write a few notes. It stays a draft until you publish it." : "Your teachers are recording them. Look again soon."}</Empty> : <>
        {now?.mine && <Panel className="mb-9 overflow-hidden"><div className="flex items-center gap-5 p-5 sm:gap-8 sm:p-7"><RoadArt name={now.art} className="size-24 shrink-0 max-sm:hidden sm:size-28" /><div className="min-w-0 flex-1"><p className="text-muted">{now.mine.done ? "Go on with" : "You started"} {now.title}</p><h2 className="mt-0.5 text-2xl break-words">{now.mine.title}</h2><p className="num mt-1 text-muted">{now.mine.done} of {now.count} lessons done</p><LinkButton href={`/learn/${now.id}/${now.mine.next}`} className="mt-4 max-sm:w-full">Continue</LinkButton></div></div><Meter value={now.mine.percent} label={`${now.mine.done} of ${now.count} lessons done`} /></Panel>}
        {by.length > 1 && <div className="mb-7"><Choices label="Topic" items={[{ href: "/learn", on: !on, label: <>All<Count n={all.length} /></> }, ...by.map(([t, l]) => ({ href: `/learn?topic=${encodeURIComponent(t)}`, on: t === on, label: <>{t}<Count n={l.length} /></> }))]} /></div>}
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.map((c) => <li key={c.id}><Card c={c} tint={TINT[by.findIndex(([t]) => t === c.topic) % TINT.length]!} /></li>)}</ul>
        {!staff && mine.length > 0 && <p className="num mt-8 text-muted">You have started {plural(mine.length, "course")} and finished {mine.filter((c) => c.mine!.percent === 100).length}.</p>}
      </>}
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
