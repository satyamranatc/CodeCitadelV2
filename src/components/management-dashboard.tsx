import { redirect } from "next/navigation";
import { after } from "next/server";
import { greeting } from "@/components/home";
import { Share } from "@/components/icons";
import Link from "@/components/link";
import { ManagerDashboardView } from "@/components/management/dashboard-view";
import { RoadArt } from "@/components/roadmap-art";
import { Cards, Path, PlaceCard } from "@/components/institute";
import { pageUrl } from "@/components/teacher-picker";
import { Avatar, Badge, DateTile, Empty, List, Meter, PageHeader, Panel, Ring, Row, Section, type Tone } from "@/components/ui";
import { plural } from "@/lib/format";
import type { ReadyUser } from "@/lib/session";
import { lettersNews } from "@/server/letters";
import { examsReport, photosOf } from "@/server/management";
import { getManagerDashboardData, normalizeDays } from "@/server/management-ops";
import { maybeRefreshHourlyNews, newsOfTheHour } from "@/server/news";

const PHASE = { open: ["brand", "Open"], upcoming: ["gold", "Coming up"], closed: ["neutral", "Finished"], draft: ["neutral", "Draft"] } as const;

/** One share out of a hundred, with its name and its number beside the bar. Every management page draws a share this way. */
export function Share100({ label, value }: { label: string; value: number | null }) {
  return <div><p className="mb-1.5 flex justify-between gap-3 text-sm"><span className="text-muted">{label}</span><span className="num font-semibold">{value === null ? <span className="font-normal text-muted">None yet</span> : `${value}%`}</span></p><Meter value={value ?? 0} label={`${label}: ${value === null ? "none yet" : `${value}%`}`} /></div>;
}
const HelpList = ({ people, empty, about, tone }: { people: { id: string; name: string; photo?: string; classId: string; sub: string; mark?: string }[]; empty: string; about?: string; tone?: Tone }) => people.length
  ? <List>{people.map((s) => <Row key={s.id + s.classId} href={`/classes/${s.classId}/people/${s.id}`} lead={<Avatar name={s.name} photo={s.photo} />} title={s.name} sub={s.sub} end={s.mark && <Badge tone={tone}>{s.mark}</Badge>} aside={<Link href={`/share?to=${s.id}`} aria-label={`Share something with ${s.name}`} title="Share something useful" className="grid size-11 place-items-center rounded-lg text-brand-strong hover:bg-brand-soft"><Share className="size-5" /></Link>} />)}</List>
  : <Empty title={empty}>{about}</Empty>;

/** Management's redesigned Academic Performance & Operations dashboard. */
export async function ManagementHome({
  user,
  teacher,
  days,
  view,
}: {
  user: ReadyUser;
  teacher: string;
  days?: string;
  view?: string;
}) {
  // Backward compatibility: deep links to a specific teacher now open the dedicated Teacher Profile.
  if (teacher) redirect(`/management/teachers/${encodeURIComponent(teacher)}`);
  const windowDays = normalizeDays(days, 30);
  const [data, letters, news] = await Promise.all([getManagerDashboardData(user, windowDays), lettersNews(user).catch(() => 0), /* A home page without the news is still a home page. */ newsOfTheHour().catch(() => null)]);
  after(() => maybeRefreshHourlyNews());
  return (
    <ManagerDashboardView
      data={data}
      name={user.name}
      news={news}
      letters={letters}
      greetingText={greeting(user.name)}
      extraParams={view ? { view } : undefined}
    />
  );
}

type Exams = Awaited<ReturnType<typeof examsReport>>;
const ExamList = ({ exams }: { exams: Exams["exams"] }) => exams.length
  ? <List>{exams.map((e) => <Row key={e.id} lead={<DateTile date={new Date(e.at)} />} title={e.title} sub={[e.subject, e.papers ? plural(e.papers, "paper") : e.phase !== "upcoming" && "no papers in 30 days"].filter(Boolean).join(", ")} end={e.average === null ? <Badge tone={PHASE[e.phase][0]}>{PHASE[e.phase][1]}</Badge> : <Score value={e.average} />} />)}</List>
  : <Empty title="No exams yet" />;
const Score = ({ value }: { value: number }) => <span className="flex w-24 items-center gap-3 sm:w-40"><span className="flex-1 max-sm:hidden"><Meter value={value} tone={value < 50 ? "danger" : "brand"} label={`${value}% average`} /></span><span className={`num w-full text-right font-semibold sm:w-10 ${value < 50 ? "text-danger" : ""}`}>{value}%</span></span>;

/** Exams for management, one step at a time: every teacher, their classes, then one class with its exams and students. How they went, never the papers themselves. */
export async function ManagementExams({ teacher, cls }: { teacher: string; cls: string }) {
  const d = await examsReport(teacher, cls), share = (n: number) => (d.papers ? Math.round((n / d.papers) * 100) : 0), url = (t?: string, c?: string) => pageUrl("/exams", { teacher: t, class: c });
  const foot = (p: { papers: number; open: number }) => `${p.papers ? `${plural(p.papers, "paper")} handed in` : "No papers yet"}${p.open ? `, ${p.open} open now` : ""}`;
  const photos = await photosOf([...d.students, ...d.low.slice(0, 6)].map((s) => s.id));
  return (
    <>
      <PageHeader title="Exams" art={<RoadArt name="target" />} lead="How exams went in the last 30 days. Open a teacher, then a class." />
      {d.teacher && <Path steps={[["All teachers", url()], [d.teacher.name, url(d.teacher.id)], ...(d.cls ? [[d.cls.name, url(d.teacher.id, d.cls.id)] as [string, string]] : [])]} />}
      <Panel className="mb-10 grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-12">
        <div className="flex items-center gap-5"><Ring value={d.average ?? 0} className="size-24 text-xl">{d.average === null ? <span className="text-muted">–</span> : undefined}</Ring><div><p className="font-medium">{d.average === null ? "No scores yet" : "Average score"}</p><p className="num text-sm text-muted">{plural(d.papers, "paper")} from {plural(d.given, "exam")}</p>{d.open > 0 && <p className="num text-sm text-brand-strong">{d.open} open now</p>}</div></div>
        {d.papers > 0 && <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">{d.bands.map((b) => <li key={b.label}><p className="mb-1.5 flex justify-between gap-3 text-sm"><span>{b.label}</span><span className="num text-muted">{plural(b.count, "paper")}</span></p><Meter value={share(b.count)} label={`${b.label}: ${share(b.count)}%`} /></li>)}</ul>}
      </Panel>
      {!d.teacher ? <Section title="Teachers" className="mb-10">{d.teachers.length ? <Cards>{d.teachers.map((t) => <PlaceCard key={t.id} person id={t.id} name={t.name} photo={t.photo} href={url(t.id)} sub={`${plural(t.exams, "exam")} in 30 days`} foot={foot(t)}><Share100 label="Average score" value={t.average} /></PlaceCard>)}</Cards> : <Empty title="No teachers yet" />}</Section>
        : !d.cls ? <>
          <Section title="Classes" className="mb-10">{d.classes.length ? <Cards>{d.classes.map((c) => <PlaceCard key={c.id} id={c.id} name={c.name} href={url(d.teacher!.id, c.id)} sub={`${plural(c.students, "student")}, ${plural(c.exams, "exam")}`} foot={foot(c)}><Share100 label="Average score" value={c.average} /></PlaceCard>)}</Cards> : <Empty title="No classes yet" />}</Section>
          {d.others.length > 0 && <Section title="Not for one class" className="mb-10"><ExamList exams={d.others} /></Section>}
        </> : <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <Section title="Exams">{d.exams.length ? <ExamList exams={d.exams} /> : <Empty title="No exams for this class yet" />}</Section>
          <Section title="Students">{d.students.length ? <List>{d.students.map((s) => <Row key={s.id} href={`/classes/${d.cls!.id}/people/${s.id}`} lead={<Avatar name={s.name} photo={photos.get(s.id)} />} title={s.name} sub={d.given ? `Took ${s.taken} of ${plural(d.given, "exam")}` : "No exam in 30 days"} end={s.average === null ? <span className="text-sm text-muted">No score</span> : <Score value={s.average} />} />)}</List> : <Empty title="No students yet" />}</Section>
        </div>}
      {!d.cls && <Section title="Low in exams"><HelpList people={d.low.slice(0, 6).map((s) => ({ ...s, photo: photos.get(s.id), sub: `${s.className}, ${plural(s.exams, "exam")}`, mark: `${s.average}% average` }))} tone="danger" empty="Nobody is falling behind" about="A student shows up here when two or more exams average below 50%." /></Section>}
    </>
  );
}
