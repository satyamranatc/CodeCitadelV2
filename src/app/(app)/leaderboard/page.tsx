import { Crown } from "@/components/icons";
import { isValidObjectId } from "mongoose";
import type { Metadata } from "next";
import Form from "next/form";
import { Avatar, Button, cx, Empty, PageHeader, Panel, TableWrap, td, th } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { leaderboard } from "@/server/leaderboard";
export const metadata: Metadata = { title: "Leaderboard" };
export default async function Leaderboard({ searchParams }: PageProps<"/leaderboard">) {
  const user = await requirePageUser();
  await connectDb();
  const sp = await searchParams, classId = typeof sp.class === "string" && isValidObjectId(sp.class) ? sp.class : undefined, month = sp.period === "month";
  const { classes, rows } = await leaderboard(user, classId, month);
  const top = rows.filter((r) => r.rank <= 3).slice(0, 3), max = top[0]?.points || 1;
  return (
    <>
      <PageHeader title="Leaderboard" lead="Points are the marks from your best attempt at each exam and quiz, plus marks from live class questions and one point for every practice question solved." />
      <Form action="/leaderboard" className="mb-10 flex flex-wrap items-end gap-3"><label><span className="mb-1.5 block text-sm font-medium">Class</span><select name="class" defaultValue={classId ?? ""} className="field w-60"><option value="">{user.role === "admin" ? "All classes" : "All my classes"}</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label><span className="mb-1.5 block text-sm font-medium">Period</span><select name="period" defaultValue={month ? "month" : ""} className="field w-44"><option value="">All time</option><option value="month">Last 30 days</option></select></label><Button type="submit" variant="secondary">Show</Button></Form>
      {!rows.length ? <Empty title="No points yet">Ranks appear once someone finishes an exam, answers a live question or solves a practice question.</Empty> : <>
        {/* The podium is the staircase from the logo, with heights drawn from real points. */}
        <Panel className="mb-8 overflow-hidden px-4 pt-7 sm:px-8"><ol className="mx-auto flex max-w-2xl items-end gap-2 sm:gap-3" aria-label="Top three">{[...top].reverse().map((r) => <li key={r.id} className="min-w-0 flex-1 text-center">{r.rank === 1 && <Crown className="mx-auto mb-1 size-6 text-gold-mark" aria-hidden />}<Avatar name={r.name} photo={r.photo} className={cx("mx-auto", r.rank === 1 ? "size-16 text-xl" : "size-12")} /><p className="mt-2 truncate px-1 font-medium">{r.name}</p><div className={cx("grow-y num mt-3 flex flex-col justify-end rounded-t-xl pb-4", r.rank === 1 ? "bg-gold-mark text-[#2b1f00]" : "bg-brand-pale text-ink")} style={{ height: `${5 + 7 * (r.points / max)}rem`, animationDelay: `${(3 - r.rank) * 140}ms` }}><span className="text-3xl font-semibold">{r.rank}</span><span>{r.points} points</span></div></li>)}</ol></Panel>
        <TableWrap><thead><tr>{["Rank", "Student", "Points", "Exams taken", "Average", "Live class", "Practice"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.id} className={cx(r.id === user.id && "bg-brand-soft")}><td className={td}>{r.rank}</td><th scope="row" className={`${td} text-left font-medium`}><span className="flex items-center gap-3"><Avatar name={r.name} photo={r.photo} className="size-8 text-xs" />{r.name}{r.id === user.id && " (you)"}</span></th><td className={`${td} font-semibold`}>{r.points}</td><td className={td}>{r.exams}</td><td className={td}>{r.average === null ? "None yet" : `${r.average}%`}</td><td className={td}>{r.live}</td><td className={td}>{r.practice}</td></tr>)}</tbody></TableWrap></>}
    </>
  );
}
