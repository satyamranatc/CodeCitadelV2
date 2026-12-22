import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ChevronLeft, Lock } from "@/components/icons";
import { BackToManage } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { cx, PageHeader } from "@/components/ui";
import { COURSES, isCourse, isOpen, keyOf, nextUp, percentOf } from "@/lib/speaking";
import { isStaffRole } from "@/lib/rbac";
import { passedOf, progressOf } from "@/server/speaking";
import { coachUser } from "../open";

type Props = { params: Promise<{ course: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { course } = await params; return { title: isCourse(course) ? COURSES[course].title : "Communication" }; }

export default async function SpeakingCoursePage({ params }: Props) {
  const { course } = await params; if (!isCourse(course)) notFound();
  const { user, closed } = await coachUser(); if (closed) return closed;
  const doc = await progressOf(user.id), passed = passedOf(doc), { title, about, levels } = COURSES[course], next = nextUp(course, passed), staff = isStaffRole(user.role);
  return (
    <div className="mx-auto max-w-4xl">
      {staff && <BackToManage href="/communication" />}
      <Link href="/communication" className="inline-flex min-h-11 items-center gap-1.5 text-muted hover:text-ink"><ChevronLeft aria-hidden className="size-4" />Communication</Link>
      <PageHeader title={title} art={<RoadArt name="bubble" />} lead={about} />
      <ol className="space-y-5">{levels.map((l, i) => {
        const shut = !staff && !isOpen(course, l.chapters[0]!.id, passed), count = l.chapters.filter((c) => passed.has(keyOf(course, c.id))).length;
        return <li key={l.title} className={cx("overflow-hidden rounded-3xl border border-line bg-surface", shut && "opacity-75")}>
          <div className={cx("flex items-center gap-4 px-5 py-4 sm:px-7", shut ? "bg-sunken" : "bg-brand-soft")}><RoadArt name={l.art} className={cx("size-20 shrink-0", shut && "grayscale")} /><div className="min-w-0 flex-1"><p className="text-sm text-muted">Level {i + 1}</p><h2 className="text-xl! sm:text-2xl!">{l.title}</h2><p className="mt-0.5">{l.about}</p></div><span className="num shrink-0 text-sm font-medium">{count} / {l.chapters.length}</span></div>
          <ul className="divide-y divide-line">{l.chapters.map((c, n) => {
            const key = keyOf(course, c.id), done = passed.has(key), open = staff || isOpen(course, c.id, passed), place = doc?.at?.[key], now = next?.chapter.id === c.id;
            const body = <><span aria-hidden className={cx("num grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold", done ? "bg-brand text-on-brand" : now ? "bg-brand-soft text-brand-strong ring-2 ring-brand" : "bg-sunken text-muted")}>{done ? <Check className="size-5" /> : open ? n + 1 : <Lock className="size-4" />}</span><span className="min-w-0 flex-1"><span className={cx("block font-medium", !open && "text-muted")}>{c.title}</span><span className="text-sm text-muted">{done ? `Done${doc?.passed?.[key]?.score ? `, ${doc.passed[key].score} out of 10` : ""}` : place ? `${percentOf(place.hits)}% there` : c.final ? "Know this level already? Take this talk and skip ahead." : c.goals.map((g) => g.short).join(", ")}</span></span>{open && <ArrowRight aria-hidden className="size-5 shrink-0 text-muted" />}</>;
            return <li key={c.id}>{open ? <Link href={`/communication/${course}/${c.id}`} className="flex min-h-18 items-center gap-4 px-5 py-3 transition-colors hover:bg-sunken sm:px-7">{body}</Link> : <div className="flex min-h-18 items-center gap-4 px-5 py-3 sm:px-7">{body}<span className="sr-only">Opens after the chapter before it</span></div>}</li>;
          })}</ul>
        </li>;
      })}</ol>
    </div>
  );
}
