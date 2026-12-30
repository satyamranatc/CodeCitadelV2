import { isValidObjectId } from "mongoose";
import type { ReadyUser } from "@/lib/session";
import { connectDb } from "@/lib/db";
import { dayKey, fmtAgo, fmtDay, plural } from "@/lib/format";
import { langOf, spent } from "@/lib/labs";
import { isManagementRole } from "@/lib/rbac";
import { manage, manageLabs, type Area } from "@/server/manage";
import { ArrowRight, ChevronLeft } from "./icons";
import Link from "./link";
import { Avatar, Badge, Choices, cx, Empty, FIRST, LinkButton, List, Meter, Panel, Row, Section, ShowAll, TableWrap, td, th } from "./ui";

type Query = Record<string, string | string[] | undefined>;
/** Teachers manage these pages. They can still open the students' side, to try it or to show it in class. */
export const asStudent = (sp: Query) => sp.as === "student";
export const SeeAsStudent = ({ href }: { href: string }) => <LinkButton variant="secondary" href={`${href}?as=student`}>See what students see</LinkButton>;
export const BackToManage = ({ href }: { href: string }) => <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gold-soft px-5 py-3"><p className="font-medium">This is what your students see. What you try here isn&rsquo;t counted for a class.</p><LinkButton size="sm" variant="secondary" href={href}>Back to managing</LinkButton></div>;

const classIn = (sp: Query) => (typeof sp.class === "string" && isValidObjectId(sp.class) ? sp.class : "");
const Facts = ({ facts }: { facts: [string, string][] }) => <Panel className="mb-10 p-5 sm:p-6"><dl className="grid grid-cols-1 gap-5 sm:grid-cols-3">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-muted">{k}</dt><dd className="num text-2xl font-semibold [font-stretch:112%]">{v}</dd></div>)}</dl></Panel>;
const NoStudents = () => <Empty title="No students yet" action={<LinkButton href="/classes">Open your classes</LinkButton>}>Share a class code. When students join, you can follow them here.</Empty>;
const bar = "group grid grid-cols-1 gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-sunken sm:grid-cols-[minmax(0,1fr)_14rem_1.25rem] sm:items-center";
const Line = ({ href, name, about, part, label, say }: { href: string; name: string; about?: string; part: number; label: string; say: string }) => <li className="border-t border-line first:border-0"><Link href={href} className={bar}>
  <span className="min-w-0"><span className="block font-semibold group-hover:text-brand-strong">{name}</span>{about && <span className="line-clamp-1 text-sm text-muted">{about}</span>}</span>
  <span><Meter value={part} label={label} /><span className="num mt-1.5 block text-sm text-muted">{say}</span></span><ArrowRight aria-hidden className="size-4 text-line-strong group-hover:text-brand max-sm:hidden" /></Link></li>;
const Who = ({ r }: { r: { id: string; classId: string; name: string; photo?: string | undefined } }) => <Link href={`/classes/${r.classId}/people/${r.id}`} className="flex min-h-11 items-center gap-3 hover:text-brand-strong"><Avatar name={r.name} photo={r.photo} className="size-9 text-sm" />{r.name}</Link>;

/** The class in one part of CodeCitadel: how far, and who needs a push. One step of it opens as a report of its own, with every question in it. */
export async function ManageView({ user, area, path, sp, thing }: { user: ReadyUser; area: Area; path: string; sp: Query; /** What is counted: "question", "design". */ thing: string }) {
  await connectDb();
  const cls = classIn(sp), idle = sp.show === "idle", step = typeof sp.step === "string" && /^\d{1,3}$/.test(sp.step) ? Number(sp.step) - 1 : -1, m = await manage(user, area, cls, step), one = m.items && m.units[0]!;
  const url = (c: string, q: boolean, s = one ? step : -1) => { const x = new URLSearchParams({ ...(c && { class: c }), ...(q && { show: "idle" }), ...(s >= 0 && { step: String(s + 1) }) }).toString(); return x ? `${path}?${x}` : path; }, all = m.rows.length, rows = idle ? m.rows.filter((r) => !r.began) : m.rows, shown = sp.all === "1" ? rows : rows.slice(0, FIRST);
  if (!all && !cls) return <NoStudents />;
  const stuck = m.rows.filter((r) => r.stuck.length > 0).length, average = `${all ? Math.round(m.rows.reduce((n, r) => n + r.done, 0) / all) : 0} of ${m.total}`, word = area === "notes" ? "read" : "finished";
  const seen = (m.items ?? []).filter((x) => x.done + x.stuck > 0), fresh = (m.items ?? []).filter((x) => x.done + x.stuck === 0);
  const item = (x: (typeof seen)[number]) => <Line key={x.href + x.name} href={x.href} name={x.name} part={all ? (x.done / all) * 100 : 0} label={`${x.done} of ${all} students have ${word} ${x.name}`} say={`${x.done} of ${all} ${word}${x.stuck ? `, ${x.stuck} ${area === "notes" ? "only opened it" : "not there yet"}` : ""}`} />;
  return (
    <>
      {one && <div className="mb-5"><Link href={url(cls, false, -1)} className="inline-flex min-h-11 items-center gap-1.5 text-muted hover:text-ink"><ChevronLeft aria-hidden className="size-4" />All of it</Link><h2 className="text-2xl">{one.name}</h2><p className="text-muted">{one.about}</p></div>}
      {m.classes.length > 1 && <div className="mb-5"><Choices label="Class" items={[{ href: url("", idle), label: "All classes", on: !cls }, ...m.classes.map((c) => ({ href: url(c.id, idle), label: c.name, on: c.id === cls }))]} /></div>}
      <Facts facts={[["Have begun", `${m.began} of ${all}`], one ? ["Finished all they need", `${one.finished} of ${all}`] : ["Active this week", `${m.week} of ${all}`], [`Each has ${word}, on average`, average]]} />
      {!m.items && <Section title="How far the class is" className="mb-12"><Panel><ol>{m.units.map((u, i) => <Line key={u.name} href={url(cls, false, i)} name={u.name} about={u.about} part={all ? (u.finished / all) * 100 : 0} label={`${u.finished} of ${all} students finished ${u.name}`} say={`${u.finished} of ${all} finished${u.inside > 0 ? `, ${u.inside} working on it` : ""}`} />)}</ol></Panel></Section>}
      <Section title="Students" className="mb-12" end={<Choices label="Show" items={[{ href: url(cls, false), label: "Everyone", on: !idle }, { href: url(cls, true), label: `Not begun (${all - m.began})`, on: idle }]} />}>
        {!rows.length ? <Empty title={idle ? "Everyone has begun" : "No students in this class yet"} /> : <>
          <List className="sm:hidden">{shown.map((r) => <Row key={r.id} href={`/classes/${r.classId}/people/${r.id}`} lead={<Avatar name={r.name} photo={r.photo} />} title={r.name} sub={r.began ? `${plural(r.done, thing)} ${word}${one ? "" : r.where && `, ${r.where}`}` : "Not begun"} end={r.at && <span className={cx("text-sm", r.week ? "text-muted" : "text-warn")}>{fmtAgo(r.at)}</span>} />)}</List>
          <div className="max-sm:hidden"><TableWrap pin><thead><tr>{["Student", area === "notes" ? "Read" : "Finished", one ? (area === "notes" ? "Only opened" : "Not there yet") : "Has reached", "Last active"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{shown.map((r) => <tr key={r.id}>
            <th scope="row" className={`${td} text-left font-medium`}><Who r={r} /></th>
            <td className={`${td} num`}><span className="font-semibold">{r.done}</span> <span className="text-muted">of {m.total}</span></td>
            <td className={td}>{!r.began ? <span className="text-muted">Not begun</span> : one ? (r.stuck.length ? <>{r.stuck.slice(0, 2).join(", ")}{r.stuck.length > 2 && <span className="text-muted"> and {r.stuck.length - 2} more</span>}</> : <span className="text-muted">Nothing</span>) : r.where || <span className="text-muted">Just begun</span>}</td>
            <td className={`${td} whitespace-nowrap`}>{!r.at ? <span className="text-muted">Never</span> : r.week ? fmtAgo(r.at) : <Badge tone="warn">{fmtAgo(r.at)}</Badge>}</td></tr>)}</tbody></TableWrap></div>{shown.length < rows.length && <ShowAll n={rows.length} href={url(cls, idle)} />}</>}
        {one && stuck > 0 && area !== "notes" && <p className="mt-4 text-muted">{plural(stuck, "student")} tried something here and {stuck === 1 ? "hasn't" : "haven't"} got it right yet. A good place to begin the next class.</p>}
      </Section>
      {m.items ? <Section title={`Every ${thing} in it`}>
        {seen.length > 0 && <Panel><ol>{seen.map(item)}</ol></Panel>}
        {fresh.length > 0 && (seen.length ? <details className="mt-3"><summary className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2 font-medium text-brand-strong hover:bg-brand-soft">{plural(fresh.length, thing)} nobody has reached yet</summary><Panel className="mt-2"><ol>{fresh.map(item)}</ol></Panel></details> : <Panel><ol>{fresh.map(item)}</ol></Panel>)}
      </Section> : null}
    </>
  );
}

/** Labs for teachers: the last 30 days of coding, and the coding problems they gave. */
export async function LabsReport({ user, sp }: { user: ReadyUser; sp: Query }) {
  await connectDb();
  const cls = classIn(sp), looks = isManagementRole(user.role), idle = sp.show === "idle", m = await manageLabs(user, cls), all = m.rows.length, today = dayKey(new Date()), coded = m.rows.filter((r) => r.days > 0).length, rows = idle ? m.rows.filter((r) => !r.days) : m.rows, most = Math.max(1, ...m.langs.map((l) => l.seconds)), shown = sp.all === "1" ? rows : rows.slice(0, FIRST);
  const url = (c: string, q: boolean) => { const x = new URLSearchParams({ ...(c && { class: c }), ...(q && { show: "idle" }) }).toString(); return x ? `/labs?${x}` : "/labs"; }, when = (d: string | null) => (!d ? "Not in 30 days" : d === today ? "Today" : fmtDay(d));
  if (!all && !cls) return <NoStudents />;
  return (
    <>
      {m.classes.length > 1 && <div className="mb-5"><Choices label="Class" items={[{ href: url("", idle), label: "All classes", on: !cls }, ...m.classes.map((c) => ({ href: url(c.id, idle), label: c.name, on: c.id === cls }))]} /></div>}
      <Facts facts={[["Wrote code in 30 days", `${coded} of ${all}`], ["Coding time together", spent(m.rows.reduce((n, r) => n + r.seconds, 0))], ["Programs run", m.rows.reduce((n, r) => n + r.runs, 0).toLocaleString("en-IN")]]} />
      <Section title={looks ? "Coding problems teachers gave" : "Coding problems you gave"} className="mb-12">{!m.work.length ? <Empty title="No coding problems yet" action={!looks && <LinkButton href={cls ? `/classes/${cls}/classwork` : "/classes"}>Open {cls ? "classwork" : "your classes"}</LinkButton>}>{looks ? "They show up here once a teacher adds an assignment with code." : "Add an assignment with code in a class. Students solve it in Labs, and the tests check it."}</Empty>
        : <Panel><ol>{m.work.map((w) => <Line key={w.id} href={`/classes/${w.classId}/classwork/${w.id}`} name={w.title} about={[langOf(w.lang)?.name, w.where, w.due && `due ${fmtDay(w.due)}`].filter(Boolean).join(", ")} part={w.of ? (w.in / w.of) * 100 : 0} label={`${w.in} of ${w.of} handed in ${w.title}`} say={`${w.in} of ${w.of} handed in${w.in ? `, ${w.right} passed every test` : ""}`} />)}</ol></Panel>}</Section>
      {m.langs.length > 0 && <Section title="Languages they write" className="mb-12"><Panel className="p-5 sm:p-6"><ul className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">{m.langs.slice(0, 8).map((l) => <li key={l.key}><span className="mb-1.5 flex justify-between gap-3"><span className="font-medium">{langOf(l.key)?.name ?? l.key}</span><span className="num text-sm text-muted">{plural(l.people, "student")}, {spent(l.seconds)}</span></span><Meter value={(l.seconds / most) * 100} label={`${langOf(l.key)?.name ?? l.key}, ${spent(l.seconds)}`} /></li>)}</ul></Panel></Section>}
      <Section title="Students" end={<Choices label="Show" items={[{ href: url(cls, false), label: "Everyone", on: !idle }, { href: url(cls, true), label: `No code (${all - coded})`, on: idle }]} />}>
        {!rows.length ? <Empty title={idle ? "Everyone wrote code" : "No students in this class yet"} /> : <>
          <List className="sm:hidden">{shown.map((r) => <Row key={r.id} href={`/classes/${r.classId}/people/${r.id}`} lead={<Avatar name={r.name} photo={r.photo} />} title={r.name} sub={r.seconds ? `${spent(r.seconds)} on ${plural(r.days, "day")}` : "No code yet"} end={<span className={cx("text-sm", r.last ? "text-muted" : "text-warn")}>{when(r.last)}</span>} />)}</List>
          <div className="max-sm:hidden"><TableWrap pin><thead><tr>{["Student", "Coding time", "Days coded", "Programs run", "Mostly in", "Last coded"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{shown.map((r) => <tr key={r.id}>
            <th scope="row" className={`${td} text-left font-medium`}><Who r={r} /></th><td className={`${td} num font-semibold whitespace-nowrap`}>{r.seconds ? spent(r.seconds) : <span className="font-normal text-muted">None</span>}</td><td className={`${td} num`}>{r.days}</td><td className={`${td} num`}>{r.runs}</td><td className={td}>{r.lang ? (langOf(r.lang)?.name ?? r.lang) : <span className="text-muted">Nothing yet</span>}</td><td className={`${td} whitespace-nowrap`}>{r.last ? when(r.last) : <Badge tone="warn">{when(null)}</Badge>}</td></tr>)}</tbody></TableWrap></div>{shown.length < rows.length && <ShowAll n={rows.length} href={url(cls, idle)} />}</>}
      </Section>
    </>
  );
}
