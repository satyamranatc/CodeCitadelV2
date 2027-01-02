import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KindMark } from "@/components/bulletins";
import { DeskHead } from "@/components/desk";
import { Plus } from "@/components/icons";
import Link from "@/components/link";
import { More, Stats, Trend, WindowSwitch } from "@/components/management/charts";
import { OfficeRows } from "@/components/office-rows";
import { Empty, LinkButton, List, Meter, Panel, Row, Section } from "@/components/ui";
import { windowWords } from "@/lib/bulletins";
import { connectDb } from "@/lib/db";
import { fmtDay, plural } from "@/lib/format";
import { hoursInWords, LETTER_KINDS, LETTER_TOPICS } from "@/lib/letters";
import { can } from "@/lib/rbac";
import { requirePagePermission } from "@/lib/session";
import { activeStudents, bulletinRows } from "@/server/bulletins";
import { deskNumbers } from "@/server/letters";
import { normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Student desk" };

/** What students write to the office, and what the office tells students, in one look. First what somebody has to do, then the numbers. */
export default async function Desk({ searchParams }: PageProps<"/desk">) {
  const user = await requirePagePermission("letters:manage", "announcements:institute");
  if (!can(user, "letters:manage")) redirect("/desk/announcements");
  await connectDb();
  const sp = await searchParams, days = normalizeDays(typeof sp.days === "string" ? sp.days : undefined, 30);
  const [n, bulletins, students] = await Promise.all([deskNumbers(days), bulletinRows(user), activeStudents()]);
  const shown = bulletins.filter((b) => b.phase === "live").sort((a, b) => b.from.localeCompare(a.from)), next = bulletins.filter((b) => b.phase === "planned").sort((a, b) => a.from.localeCompare(b.from)), most = Math.max(...n.topics.map((t) => t.n), 1);
  return (
    <>
      <DeskHead user={user} lead={n.urgent ? `${plural(n.urgent, "student")} wrote about safety. Please look at that first.` : n.waiting ? `${plural(n.waiting, "student letter")} ${n.waiting === 1 ? "waits" : "wait"} for an answer.` : "Every student has an answer."}><WindowSwitch days={days} basePath="/desk" /></DeskHead>
      <Stats items={[
        { label: "Waiting for an answer", value: n.waiting, sub: n.fresh ? `${n.fresh} not opened yet` : "All of them opened", href: "/desk/inbox", bad: n.urgent > 0 },
        { label: "Open", value: n.open, sub: "New and in progress", href: "/desk/inbox?show=open" },
        { label: "Solved", value: n.solved, sub: `In the last ${days} days`, href: "/desk/inbox?show=done" },
        { label: "Time to first answer", value: n.hours === null ? "None yet" : hoursInWords(n.hours), sub: "Half of them were faster" },
      ]} />
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-5 gap-y-10 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Section title="Waiting longest" end={n.waiting > 0 && <More href="/desk/inbox">Open the inbox</More>}>{n.oldest.length ? <OfficeRows rows={n.oldest} /> : <Empty title="Nobody is waiting">New complaints, suggestions and feedback show up here.</Empty>}</Section>
        <Section title="What they write about">
          <Panel className="p-5">{n.topics.length ? <>
            <ul className="space-y-4">{n.topics.slice(0, 6).map((t) => <li key={t.id}><LinkRow href={`/desk/inbox?show=all&topic=${t.id}`} name={LETTER_TOPICS[t.id]} n={t.n} open={t.open} share={(t.n / most) * 100} /></li>)}</ul>
            <p className="mt-5 border-t border-line pt-4 text-sm text-muted">{n.kinds.filter((k) => k.n).map((k) => `${k.n} ${LETTER_KINDS[k.id].toLowerCase()}${k.n === 1 || k.id === "feedback" ? "" : "s"}`).join(", ") || "Nothing new"} in the last {days} days</p>
          </> : <p className="text-muted">Topics show up here once students write.</p>}</Panel>
        </Section>
      </div>
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-5 gap-y-10 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Section title="Announcements" end={<LinkButton size="sm" variant="secondary" className="pointer-coarse:min-h-11" href="/desk/announcements/new"><Plus aria-hidden />New</LinkButton>}>
          {shown.length + next.length ? <List>{[...shown, ...next].slice(0, 5).map((b) => <Row key={b.id} href={b.mine ? `/desk/announcements/${b.id}` : "/desk/announcements"} lead={<KindMark kind={b.kind} />} title={b.title} sub={windowWords(b)} end={b.phase === "live" ? <span className="num text-sm"><span className="block font-semibold">{Math.min(b.reads, students)} of {students}</span><span className="text-muted">read it</span></span> : undefined} />)}</List> : <Empty title="Nothing is showing now">Tell every student about a holiday, an event or news. It goes away by itself.</Empty>}
        </Section>
        <Trend title="Letters by week" value={plural(n.came, "letter")} note={<span className="text-sm text-muted">In the last {days} days</span>} points={n.bars.map((b) => ({ label: `${fmtDay(b.start)} to ${fmtDay(b.start + 7 * 86_400_000)}`, value: b.n || null }))} unit="" max={Math.max(...n.bars.map((b) => b.n), 1)} empty="Bars show up once students write." />
      </div>
    </>
  );
}
const LinkRow = ({ href, name, n, open, share }: { href: string; name: string; n: number; open: number; share: number }) => <Link href={href} className="group block"><span className="mb-1.5 flex justify-between gap-3"><span className="min-w-0 font-medium group-hover:text-brand-strong">{name}{open > 0 && <span className="font-normal text-muted">, {open} open</span>}</span><span className="num font-semibold">{n}</span></span><Meter value={share} label={`${name}: ${n}`} /></Link>;
