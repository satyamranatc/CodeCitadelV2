import type { Metadata } from "next";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { Empty, TableWrap, td, th } from "@/components/ui";
import { isPast } from "@/lib/format";
import { Attempt, Classwork, Exam, Submission, User } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { AttemptDoc, ClassworkDoc, ExamDoc, SubmissionDoc, UserDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
export const metadata: Metadata = { title: "Grades" };
const pending = (a: AttemptDoc) => a.answers.some((x) => x.needsReview);
/** Management reads the marks here. The papers and the homework behind them stay with the teacher. */
const Name = ({ href, children }: { href: string | null; children: string }) => (href ? <Link className="tap block w-max max-w-32 hover:underline" href={href}><span className="line-clamp-2">{children}</span></Link> : <span className="line-clamp-2 w-max max-w-32">{children}</span>);
export default async function Grades({ params }: PageProps<"/classes/[id]/grades">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach, looking } = await classForPage(id, user, true);
  if (!canTeach && !looking) redirect(`/classes/${id}`);
  const [students, work, [exams, attempts], subs] = await Promise.all([
    User.find({ _id: { $in: batch.students } }).select("name").sort({ name: 1 }).lean<UserDoc[]>(),
    Classwork.find({ batch: id, type: "assignment", status: "published", points: { $ne: null } }).sort({ createdAt: -1 }).lean<ClassworkDoc[]>(),
    Exam.find({ batches: id, status: { $ne: "draft" }, startDate: { $lte: new Date() } }).sort({ startDate: -1 }).lean<ExamDoc[]>().then(async (exams) => [exams, await Attempt.find({ examId: { $in: exams.map((e) => e._id) }, status: { $ne: "in-progress" } }).select("examId studentId score percentage answers.needsReview").lean<AttemptDoc[]>()] as const),
    Submission.find({ batch: id }).select("classwork student status grade").lean<SubmissionDoc[]>(),
  ]);
  if (!students.length || (!work.length && !exams.length)) return <Empty title="No grades yet">Marks from assignments and exams collect here, one row per student.</Empty>;
  const sub = new Map(subs.map((s) => [`${s.classwork}${s.student}`, s])), att = new Map(attempts.map((a) => [`${a.examId}${a.studentId}`, a]));
  return (
    <TableWrap pin>
      <thead><tr><th className={`${th} sticky left-0 bg-surface`}>Student</th><th className={th}>Average</th>
        {exams.map((e) => <th key={String(e._id)} className={th}><Name href={looking ? null : `/exams/${e._id}/results`}>{e.title}</Name><span className="font-normal whitespace-nowrap">out of {e.totalMarks}</span></th>)}
        {work.map((w) => <th key={String(w._id)} className={th}><Name href={looking ? null : `/classes/${id}/classwork/${w._id}`}>{w.title}</Name><span className="font-normal whitespace-nowrap">out of {w.points}</span></th>)}</tr></thead>
      <tbody>{students.map((s) => {
        const scores = [...exams.flatMap((e) => { const a = att.get(`${e._id}${s._id}`); return a && !pending(a) ? a.percentage : []; }), ...work.flatMap((w) => { const g = sub.get(`${w._id}${s._id}`)?.grade; return g == null ? [] : (g / w.points!) * 100; })];
        return <tr key={String(s._id)}><th scope="row" className={`${td} sticky left-0 bg-surface text-left font-medium whitespace-nowrap`}><Link className="tap hover:text-brand-strong hover:underline" href={`/classes/${id}/people/${s._id}`}>{s.name}</Link></th><td className={`${td} font-semibold`}>{scores.length ? `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%` : <span className="font-normal text-muted">No marks</span>}</td>
          {exams.map((e) => { const a = att.get(`${e._id}${s._id}`); return <td key={String(e._id)} className={`${td} whitespace-nowrap`}>{a ? <Link className={pending(a) ? "tap font-medium text-warn hover:underline" : "tap hover:underline"} href={`/attempts/${a._id}`}>{pending(a) ? "To mark" : a.score}</Link> : <span className="text-muted">Not taken</span>}</td>; })}
          {work.map((w) => { const x = sub.get(`${w._id}${s._id}`); return <td key={String(w._id)} className={`${td} whitespace-nowrap`}>{x?.grade ?? <span className={x?.status === "turned_in" ? "font-medium text-warn" : "text-muted"}>{x?.status === "turned_in" ? "To mark" : isPast(w.dueAt) ? "Missing" : "Not yet"}</span>}</td>; })}</tr>;
      })}</tbody>
    </TableWrap>
  );
}
