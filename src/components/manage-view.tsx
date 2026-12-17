import { isValidObjectId } from "mongoose";
import type { ReadyUser } from "@/lib/session";
import { connectDb } from "@/lib/db";
import { fmtAgo, plural } from "@/lib/format";
import { manage, type Area } from "@/server/manage";
import { ArrowRight } from "./icons";
import Link from "./link";
import { Avatar, Badge, Choices, cx, Empty, LinkButton, List, Meter, Panel, Row, Section, TableWrap, td, th } from "./ui";

type Query = Record<string, string | string[] | undefined>;
/** Teachers manage these pages. They can still open the students' side, to try it or to show it in class. */
export const asStudent = (sp: Query) => sp.as === "student";
export const SeeAsStudent = ({ href }: { href: string }) => <LinkButton variant="secondary" href={`${href}?as=student`}>See what students see</LinkButton>;
export const BackToManage = ({ href }: { href: string }) => <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gold-soft px-5 py-3"><p className="font-medium">This is what your students see. What you try here isn&rsquo;t counted for a class.</p><LinkButton size="sm" variant="secondary" href={href}>Back to managing</LinkButton></div>;

/** The class in one part of CodeCitadel: how far, and who needs a push. */
export async function ManageView({ user, area, path, sp, thing }: { user: ReadyUser; area: Area; path: string; sp: Query; /** What is counted: "question", "design". */ thing: string }) {
  await connectDb();
  const cls = typeof sp.class === "string" && isValidObjectId(sp.class) ? sp.class : "", idle = sp.show === "idle", m = await manage(user, area, cls);
  const url = (c: string, q: boolean) => { const s = new URLSearchParams({ ...(c && { class: c }), ...(q && { show: "idle" }) }).toString(); return s ? `${path}?${s}` : path; }, all = m.rows.length, rows = idle ? m.rows.filter((r) => !r.began) : m.rows;
  if (!all && !cls) return <Empty title="No students yet" action={<LinkButton href="/classes">Open your classes</LinkButton>}>Share a class code. When students join, you can follow them here.</Empty>;
  const facts: [string, string][] = [["Have begun", `${m.began} of ${all}`], ["Active this week", `${m.week} of ${all}`], [`Each has finished, on average`, `${all ? Math.round(m.rows.reduce((n, r) => n + r.done, 0) / all) : 0} of ${m.total}`]];
  return (
    <>
      {m.classes.length > 1 && <div className="mb-5"><Choices label="Class" items={[{ href: url("", idle), label: "All classes", on: !cls }, ...m.classes.map((c) => ({ href: url(c.id, idle), label: c.name, on: c.id === cls }))]} /></div>}
      <Panel className="mb-10 p-5 sm:p-6"><dl className="grid gap-5 sm:grid-cols-3">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-muted">{k}</dt><dd className="num text-2xl font-semibold [font-stretch:112%]">{v}</dd></div>)}</dl></Panel>
      <Section title="How far the class is" className="mb-12"><Panel><ol>{m.units.map((u) => <li key={u.name} className="border-t border-line first:border-0"><Link href={u.href} className="group grid gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-sunken sm:grid-cols-[minmax(0,1fr)_14rem_1.25rem] sm:items-center">
        <span className="min-w-0"><span className="block font-semibold group-hover:text-brand-strong">{u.name}</span><span className="line-clamp-1 text-sm text-muted">{u.about}</span></span>
        <span><Meter value={all ? (u.finished / all) * 100 : 0} label={`${u.finished} of ${all} students finished ${u.name}`} /><span className="num mt-1.5 block text-sm text-muted">{u.finished} of {all} finished{u.inside > 0 && `, ${u.inside} working on it`}</span></span><ArrowRight aria-hidden className="size-4 text-line-strong group-hover:text-brand max-sm:hidden" /></Link></li>)}</ol></Panel></Section>
      <Section title="Students" end={<Choices label="Show" items={[{ href: url(cls, false), label: "Everyone", on: !idle }, { href: url(cls, true), label: `Not begun (${all - m.began})`, on: idle }]} />}>
        {!rows.length ? <Empty title={idle ? "Everyone has begun" : "No students in this class yet"} /> : <>
          <List className="sm:hidden">{rows.map((r) => <Row key={r.id} href={`/classes/${r.classId}/people/${r.id}`} lead={<Avatar name={r.name} photo={r.photo} />} title={r.name} sub={r.began ? `${plural(r.done, thing)}, ${r.where || "just begun"}` : "Not begun"} end={r.at && <span className={cx("text-sm", r.week ? "text-muted" : "text-warn")}>{fmtAgo(r.at)}</span>} />)}</List>
          <div className="max-sm:hidden"><TableWrap pin><thead><tr>{["Student", "Finished", "Has reached", "Last active"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.id}>
            <th scope="row" className={`${td} text-left font-medium`}><Link href={`/classes/${r.classId}/people/${r.id}`} className="flex min-h-11 items-center gap-3 hover:text-brand-strong"><Avatar name={r.name} photo={r.photo} className="size-9 text-sm" />{r.name}</Link></th>
            <td className={`${td} num`}><span className="font-semibold">{r.done}</span> <span className="text-muted">of {m.total}</span></td><td className={td}>{r.where || <span className="text-muted">{r.began ? "Just begun" : "Not begun"}</span>}</td><td className={`${td} whitespace-nowrap`}>{!r.at ? <span className="text-muted">Never</span> : r.week ? fmtAgo(r.at) : <Badge tone="warn">{fmtAgo(r.at)}</Badge>}</td></tr>)}</tbody></TableWrap></div></>}
      </Section>
    </>
  );
}
