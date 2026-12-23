import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Avatar, Badge, Choices, cx, Empty, FIRST, LinkButton, List, PageHeader, Panel, Row, ShowAll, TableWrap, td, th } from "@/components/ui";
import { Cards, Path, PlaceCard } from "@/components/institute";
import { Share100 } from "@/components/management-dashboard";
import { pageUrl } from "@/components/teacher-picker";
import { connectDb } from "@/lib/db";
import { dayKey, fmtDay, plural } from "@/lib/format";
import { shiftDay, spent } from "@/lib/labs";
import { can, seesInstitute } from "@/lib/rbac";
import { requirePagePermission } from "@/lib/session";
import { teacherList } from "@/server/management";
import { trackStudents } from "@/server/track";
export const metadata: Metadata = { title: "Student progress" };

export default async function Students({ searchParams }: PageProps<"/students">) {
  const user = await requirePagePermission("reports:view:assigned", "reports:view:institute"), sp = await searchParams, asked = typeof sp.class === "string" && isValidObjectId(sp.class) ? sp.class : "", quiet = sp.show === "quiet";
  await connectDb();
  // Whoever looks after the whole institute goes teacher by teacher, and then into one of their classes.
  const looks = seesInstitute(user), teachers = looks ? await teacherList() : [], who = teachers.find((t) => t.id === sp.teacher)?.id ?? "", helps = can(user, "announcements:official");
  const { classes, rows: all } = await trackStudents(user, asked || undefined, who || undefined), cls = !looks || classes.some((c) => c.id === asked) ? asked : "", rows = quiet ? all.filter((r) => r.quiet) : all, today = dayKey(new Date()), away = all.filter((r) => r.quiet).length, shown = sp.all === "1" ? rows : rows.slice(0, FIRST);
  const when = (d: string | null) => (!d ? "Not yet" : d === today ? "Today" : d === shiftDay(today, -1) ? "Yesterday" : fmtDay(d)), url = (c: string, q: boolean, t = who, everyone = looks && !c) => pageUrl("/students", { teacher: t, class: c, show: q ? "quiet" : everyone && "all" });
  // Until a class is open, or a list is asked for, management sees one card for each teacher, and then for each of their classes.
  const cards = looks && !cls && !quiet && sp.show !== "all", up = pageUrl("/students", { teacher: who }), here = teachers.find((t) => t.id === who), inside = classes.find((c) => c.id === cls);
  const place = (ids: string[]) => { const own = all.filter((r) => r.classIds.some((c) => ids.includes(c))), busy = own.filter((r) => !r.quiet).length; return { students: own.length, busy, percent: own.length ? Math.round((busy / own.length) * 100) : null, solved: own.reduce((n, r) => n + r.week, 0) }; };
  const places = !cards ? [] : (who ? classes.map((c) => ({ ...c, photo: undefined, href: url(c.id, false), about: "", ...place([c.id]) })) : teachers.map((t) => { const own = classes.filter((c) => c.teacherId === t.id); return { ...t, href: pageUrl("/students", { teacher: t.id }), about: `${plural(own.length, "class", "classes")}, `, ...place(own.map((c) => c.id)) }; })).sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101) || a.name.localeCompare(b.name));
  const facts: [string, string | number][] = [["Practised this week", `${all.length - away} of ${all.length}`], ["Questions solved this week", all.reduce((n, r) => n + r.week, 0)], ["Coding time in 30 days", spent(all.reduce((n, r) => n + r.seconds, 0))]];
  return (
    <>
      <PageHeader title="Student progress" art={<RoadArt name="plant" />} lead="What each student has practised in Labs, the workbook and design practice. Open a name for their full report card.">{can(user, "certificates:manage") && <LinkButton variant="secondary" href="/certificates">Certificates</LinkButton>}</PageHeader>
      {here && <Path steps={[["All teachers", "/students"], [here.name, up], ...(inside ? [[inside.name, url(cls, false)] as [string, string]] : [])]} />}
      {!all.length && !cls ? <Empty title="No students yet">Share a class code, and everyone who joins shows up here.</Empty> : <>
        <Panel className="mb-6 p-5 sm:p-6"><dl className="grid gap-5 sm:grid-cols-3">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-muted">{k}</dt><dd className="num text-2xl font-semibold [font-stretch:112%]">{v}</dd></div>)}</dl></Panel>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {classes.length > 1 && !looks && <Choices label="Class" items={[{ href: url("", quiet), label: "All classes", on: !cls }, ...classes.map((c) => ({ href: url(c.id, quiet), label: c.name, on: c.id === cls }))]} />}
          <Choices label="Show" items={[...(looks && !cls ? [{ href: up, label: who ? "By class" : "By teacher", on: cards }] : []), { href: url(cls, false), label: "Everyone", on: !quiet && !cards }, { href: url(cls, true), label: `Quiet this week (${away})`, on: quiet }]} />
        </div>
        {cards ? <Cards>{places.map((p) => <PlaceCard key={p.id} person={!who} id={p.id} name={p.name} photo={p.photo} href={p.href} sub={p.about + plural(p.students, "student")} foot={`${plural(p.solved, "question")} solved this week`}><Share100 label="Practised this week" value={p.percent} /></PlaceCard>)}</Cards> : !rows.length ? <Empty title={quiet ? "Everyone practised this week" : "No students in this class yet"} /> : <>
          <List className="sm:hidden">{shown.map((r) => <Row key={r.id} href={`/classes/${r.classId}/people/${r.id}`} lead={<Avatar name={r.name} photo={r.photo} />} title={r.name} sub={`${plural(r.solved, "question")} solved, ${r.seconds ? spent(r.seconds) : "no"} coding`} end={<span className={cx("text-sm", r.quiet ? "text-warn" : "text-muted")}>{when(r.last)}</span>} />)}</List>
          <div className="max-sm:hidden"><TableWrap pin><thead><tr>{["Student", "Last practised", "Solved", "This week", "Reached", "Designs", "Coding time", "Days coded"].map((h) => <th key={h} className={th}>{h}</th>)}{helps && <th className={th}><span className="sr-only">Share</span></th>}</tr></thead><tbody>{shown.map((r) => <tr key={r.id}>
            <th scope="row" className={`${td} text-left font-medium`}><Link href={`/classes/${r.classId}/people/${r.id}`} className="flex min-h-11 items-center gap-3 hover:text-brand-strong"><Avatar name={r.name} photo={r.photo} className="size-9 text-sm" /><span className="leading-tight">{r.name}{!cls && classes.length > 1 && <span className="block text-sm font-normal text-muted">{r.className}</span>}</span></Link></th>
            <td className={`${td} whitespace-nowrap`}>{r.quiet ? <Badge tone="warn">{when(r.last)}</Badge> : when(r.last)}</td><td className={`${td} num font-semibold`}>{r.solved}</td><td className={`${td} num`}>{r.week}</td><td className={td}>{r.stage || <span className="text-muted">Not started</span>}</td><td className={`${td} num`}>{r.designs}</td><td className={`${td} num whitespace-nowrap`}>{r.seconds ? spent(r.seconds) : <span className="text-muted">None</span>}</td><td className={`${td} num whitespace-nowrap`}>{r.days} of 30</td>{helps && <td className={td}><LinkButton size="sm" variant="quiet" href={`/share?to=${r.id}`} aria-label={`Share something with ${r.name}`}>Share</LinkButton></td>}</tr>)}</tbody></TableWrap></div>{shown.length < rows.length && <ShowAll n={rows.length} href={url(cls, quiet)} />}</>}
      </>}
    </>
  );
}
