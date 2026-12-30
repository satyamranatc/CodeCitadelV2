import { isValidObjectId } from "mongoose";
import type { Metadata } from "next";
import { Crown } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Avatar, Choices, cx, Empty, FIRST, PageHeader, Panel, ShowAll } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { plural } from "@/lib/format";
import { spent } from "@/lib/labs";
import { WORTH } from "@/lib/points";
import { seesInstitute } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { leaderboard, periodOf, type Period, type Standing } from "@/server/leaderboard";
export const metadata: Metadata = { title: "Leaderboard" };

/** Where points come from. The same four colours everywhere on this page. */
const FROM = [["Questions", "bg-brand", (r: Standing) => r.questions], ["Time", "bg-gold-mark", (r: Standing) => r.time], ["Attendance", "bg-[#0d9488]", (r: Standing) => r.attendance], ["Community", "bg-[#db2777]", (r: Standing) => r.community]] as const;
const Key = ({ tint }: { tint: string }) => <span aria-hidden className={cx("size-2.5 shrink-0 rounded-[3px]", tint)} />;

function Line({ r, me, max }: { r: Standing; me: boolean; max: number }) {
  const did = [r.solved ? `${plural(r.solved, "question")} solved` : "No questions yet", r.seconds >= 60 ? `${spent(r.seconds)} studied` : "No study time yet", r.days ? `${plural(r.days, "day")} in class` : "No class days yet", r.posts ? plural(r.posts, "post or reply", "posts and replies") : "No posts yet"];
  return (
    <li className={cx("border-t border-line first:border-0", me && "bg-brand-soft")}><details open={me}>
      <summary className="flex min-h-18 items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5">
        <span className={cx("num w-7 shrink-0 text-center text-lg font-semibold", r.rank > 3 && "text-muted")}>{r.rank}</span>
        <Avatar name={r.name} photo={r.photo} className="size-10 text-sm" />
        <span className="min-w-0 flex-1"><span className="flex items-baseline gap-3"><span className="min-w-0 truncate font-medium">{r.name}{me && " (you)"}</span><span className="num shrink-0 text-sm text-muted max-sm:hidden">{r.solved} solved</span></span>
          <span aria-hidden className="mt-1.5 flex h-2 gap-0.5" style={{ width: `${Math.max(4, (r.points / max) * 100)}%` }}>{FROM.filter(([, , of]) => of(r) > 0).map(([name, tint, of]) => <span key={name} className={cx("grow-x min-w-1 rounded-full", tint)} style={{ flexGrow: of(r), flexBasis: 0 }} />)}</span></span>
        <span className="num shrink-0 text-right leading-tight"><span className="block text-lg font-semibold">{r.points}</span><span className="text-sm text-muted">points</span></span>
      </summary>
      <div className="px-4 pb-4 sm:pr-5 sm:pl-[4.75rem]">
        <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">{FROM.map(([name, tint, of], i) => <li key={name} className="rounded-xl border border-line bg-surface p-3.5"><p className="flex items-center gap-2 text-sm text-muted"><Key tint={tint} /><span className="min-w-0 truncate">{name}</span><span className="num ml-auto font-semibold text-ink">{of(r)}</span></p><p className="mt-1.5 leading-snug">{did[i]}</p></li>)}</ul>
        {r.branches.length > 0 && <p className="mt-3 leading-snug"><span className="text-muted">Solved in</span> {r.branches.map((b) => `${b.name} (${b.n})`).join(", ")}.</p>}
        <p className="mt-1 leading-snug"><span className="text-muted">Exams, apart from the points:</span> {r.average === null ? "none marked yet" : `${r.average}% on average in ${plural(r.exams, "exam")}`}.</p>
        <Link href={me ? "/results" : `/community/people/${r.id}`} className="mt-1 inline-flex min-h-11 items-center font-medium text-brand-strong">{me ? "Open your report card" : "See what they share in the community"}</Link>
      </div>
    </details></li>
  );
}
const HOW: [string, string][] = [
  ["Questions", `10 points for an easy one and up to 30 for a hard one, in any subject: coding problems, SQL, pandas and charts, web design, DSA and course tests. Every right answer in a practice exam or a live class question is ${WORTH.quiz} points.`],
  ["Time", `${WORTH.hour} points for each hour spent in Labs, practice and notes, up to ${WORTH.hoursADay} hours a day.`],
  ["Attendance", `${WORTH.classDay} points for each day in class.`],
  ["Community", `${WORTH.post} points for a post and ${WORTH.reply} for a reply, up to ${WORTH.talkADay} a day.`],
];

export default async function Leaderboard({ searchParams }: PageProps<"/leaderboard">) {
  const user = await requirePageUser();
  await connectDb();
  const sp = await searchParams, classId = typeof sp.class === "string" && isValidObjectId(sp.class) ? sp.class : undefined, period = periodOf(sp.period);
  const { classes, rows } = await leaderboard(user, classId, period), url = (c: string | undefined, p: Period) => `/leaderboard?${new URLSearchParams({ ...(c && { class: c }), ...(p !== "all" && { period: p }) })}`;
  const shown = sp.all === "1" ? rows : rows.filter((r, i) => i < FIRST || r.id === user.id);
  const top = rows.filter((r) => r.rank <= 3).slice(0, 3), max = rows[0]?.points || 1, at = rows.findIndex((r) => r.id === user.id), mine = rows[at], ahead = mine && rows.slice(0, at).findLast((r) => r.points > mine.points);
  return (
    <>
      <PageHeader title="Leaderboard" art={<RoadArt name="trophy" />} lead="Solve more questions, climb higher. Open any name to see where the points came from." />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Choices label="Time" items={([["all", "All time"], ["month", "Last 30 days"], ["week", "Last 7 days"]] as const).map(([p, label]) => ({ href: url(classId, p), label, on: p === period }))} />
        {classes.length > 1 && <Choices label="Class" items={[{ href: url(undefined, period), label: seesInstitute(user) ? "All classes" : "All my classes", on: !classId }, ...classes.map((c) => ({ href: url(c.id, period), label: c.name, on: c.id === classId }))]} />}
      </div>
      {!rows.length ? <Empty title="No points yet">Points appear once someone solves a question, studies, comes to class or posts.</Empty> : <>
        {mine && <Panel className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-3 p-5 sm:p-6"><p><span className="num block text-3xl font-semibold [font-stretch:112%]">{mine.rank}<span className="text-lg font-normal text-muted"> of {rows.length}</span></span><span className="text-muted">your place</span></p><p className="min-w-0 flex-1 basis-60">{ahead ? <>{plural(ahead.points - mine.points, "more point")} and you reach {ahead.name.split(" ")[0]} in place {ahead.rank}. That is about {plural(Math.ceil((ahead.points - mine.points) / 10), "easy question")}.</> : "You’re at the top. Keep solving to stay there."}</p></Panel>}
        {/* The podium is the staircase from the logo, with heights drawn from real points. */}
        {top.length > 1 && <Panel className="mb-6 overflow-hidden px-4 pt-7 sm:px-8"><ol className="mx-auto flex max-w-2xl items-end gap-2 sm:gap-3" aria-label="Top three">{[...top].reverse().map((r) => <li key={r.id} className="min-w-0 flex-1 text-center">{r.rank === 1 && <Crown className="crowned mx-auto mb-1 size-6 text-gold-mark" aria-hidden />}<Avatar name={r.name} photo={r.photo} className={cx("mx-auto", r.rank === 1 ? "size-16 text-xl" : "size-12")} /><p className="mt-2 truncate px-1 font-medium">{r.name}</p><div className={cx("grow-y num mt-3 flex flex-col justify-end rounded-t-xl pb-4", r.rank === 1 ? "bg-gold-mark text-[#2b1f00]" : "bg-brand-pale text-ink")} style={{ height: `${5 + 5 * (r.points / max)}rem`, animationDelay: `${(3 - r.rank) * 140}ms` }}><span className="text-3xl font-semibold">{r.rank}</span><span>{r.points} points</span></div></li>)}</ol></Panel>}
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">{FROM.map(([name, tint]) => <span key={name} className="flex items-center gap-2"><Key tint={tint} />{name}</span>)}</div>
        <Panel className="overflow-hidden"><ol>{shown.map((r) => <Line key={r.id} r={r} me={r.id === user.id} max={max} />)}</ol></Panel>{shown.length < rows.length && <ShowAll n={rows.length} href={url(classId, period)} />}
        <details className="mt-4 rounded-2xl border border-line bg-surface"><summary className="min-h-12 px-5 py-3 font-medium">How points work</summary>
          <dl className="grid grid-cols-1 gap-x-10 gap-y-4 border-t border-line p-5 sm:grid-cols-2">{HOW.map(([name, text]) => <div key={name}><dt className="flex items-center gap-2 font-medium"><Key tint={FROM.find((f) => f[0] === name)![1]} />{name}</dt><dd className="text-muted">{text}</dd></div>)}</dl>
          <p className="max-w-[75ch] px-5 pb-5 text-muted">Points only add up. Nobody loses any for questions of a course they aren’t in. Exams, homework and interviews are in the report card and earn no points here.</p></details>
      </>}
    </>
  );
}
