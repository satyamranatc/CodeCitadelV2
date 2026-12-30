import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lessons } from "@/components/courses";
import { ArrowRight, Check } from "@/components/icons";
import { RoadArt } from "@/components/roadmap-art";
import { Avatar, Badge, Empty, LinkButton, List, Meter, Panel, Row, Section } from "@/components/ui";
import { COURSE_LEVELS, howLong } from "@/lib/courses";
import { connectDb } from "@/lib/db";
import { fmtAgo, plural } from "@/lib/format";
import { isStaff, requirePageUser } from "@/lib/session";
import { courseFor, learnersOf } from "@/server/courses";

export async function generateMetadata({ params }: PageProps<"/learn/[id]">): Promise<Metadata> { const user = await requirePageUser(); await connectDb(); return { title: (await courseFor(user, (await params).id))?.title ?? "Course" }; }
export default async function CoursePage({ params }: PageProps<"/learn/[id]">) {
  const user = await requirePageUser(), { id } = await params; await connectDb();
  const c = await courseFor(user, id); if (!c) notFound();
  const staff = isStaff(user), who = staff ? await learnersOf(user, id) : [], first = c.sections[0]?.items[0]?.id, finished = c.mine?.percent === 100;
  return (
    <>
      <header className="relative mb-8 overflow-hidden rounded-3xl bg-brand-soft px-5 py-7 sm:px-9 sm:py-10">
        <div className="flex items-center gap-8"><div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-2 font-medium text-brand-strong">{c.topic}{!c.published && <Badge tone="warn">Draft, hidden from students</Badge>}</p><h1 className="mt-1.5 max-w-[22ch] text-3xl break-words sm:text-4xl">{c.title}</h1>{c.summary && <p className="prose-text mt-3 text-lg">{c.summary}</p>}
          <p className="num mt-4 text-muted">{COURSE_LEVELS[c.level]}, {plural(c.count, "lesson")}{c.seconds > 0 && `, ${howLong(c.seconds)} of video`}{c.students > 0 && `, ${plural(c.students, "student")}`}. Made by {c.by}.</p>
          <div className="mt-6 flex flex-wrap gap-2">{first && <LinkButton href={`/learn/${id}/${c.mine?.next || first}`} className="max-w-full max-sm:w-full"><span className="truncate">{staff ? "Open the first lesson" : finished ? "Watch it again" : c.mine ? `Continue: ${c.mine.title}` : "Start the course"}</span><ArrowRight aria-hidden /></LinkButton>}{c.canEdit && <LinkButton variant="secondary" href={`/learn/${id}/edit`}>{c.published ? "Edit course" : "Edit or publish"}</LinkButton>}</div></div>
          <RoadArt name={finished ? "trophy" : c.art} className="size-52 shrink-0 max-md:hidden" /></div>
        {c.mine && <div className="mt-7"><p className="num mb-2 flex justify-between gap-4 font-medium"><span>{finished ? "Finished. Well done!" : `${c.mine.done} of ${c.count} lessons done`}</span><span>{c.mine.percent}%</span></p><div className="overflow-hidden rounded-full"><Meter value={c.mine.percent} label={`${c.mine.done} of ${c.count} lessons done`} /></div></div>}
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section><h2 className="mb-4">Lessons</h2>{c.count ? <Panel className="overflow-hidden"><Lessons course={id} sections={c.sections} done={c.done} /></Panel> : <Empty title="No lessons yet">{c.canEdit ? "Press Edit, then paste your YouTube links." : "They are on their way."}</Empty>}</section>
        {c.learn.length > 0 && <section className="max-lg:order-first"><h2 className="mb-4">After this, you can</h2><ul className="space-y-3">{c.learn.map((l) => <li key={l} className="flex gap-3"><Check filled aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />{l}</li>)}</ul></section>}
      </div>
      {staff && c.published && <Section title={user.role === "admin" ? "Who is watching" : "Your students"} end={<span className="num text-sm text-muted">{plural(who.length, "student")}</span>} className="mt-10">{who.length ? <List>{who.map((p) => <Row key={p.id} lead={<Avatar name={p.name} photo={p.photo} />} title={p.name} sub={`${p.done} of ${c.count} lessons, ${fmtAgo(p.at)}${p.last && p.percent < 100 ? `. Last open: ${p.last}` : ""}`} end={<span className="num font-semibold">{p.percent}%</span>} />)}</List> : <Empty title="Nobody has started yet">Share this page’s address with your class.</Empty>}</Section>}
    </>
  );
}
