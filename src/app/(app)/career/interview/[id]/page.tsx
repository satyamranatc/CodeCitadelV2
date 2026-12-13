import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CareerClosed, Points, ScoreRing, ScoreRow, Todo } from "@/components/career-bits";
import { ActionButton } from "@/components/client";
import { PrintButton } from "@/components/print-button";
import { Badge, LinkButton, PageHeader, Panel } from "@/components/ui";
import { FOCUS, speaking } from "@/lib/career";
import { fmtDate, plural } from "@/lib/format";
import { deleteInterview } from "@/server/actions/career";
import { openCareer } from "@/server/career/access";
import { interviewFor } from "@/server/career/interviews";
export const metadata: Metadata = { title: "Interview report" };

const Note = ({ title, children }: { title: string; children: React.ReactNode }) => children ? <div><h3 className="text-sm! text-muted">{title}</h3><p className="mt-0.5 whitespace-pre-wrap">{children}</p></div> : null;
export default async function InterviewReport({ params }: PageProps<"/career/interview/[id]">) {
  const user = await openCareer(), { id } = await params;
  if (!user) return <CareerClosed />;
  const d = await interviewFor(user, id);
  if (!d) notFound();
  const r = d.report;
  if (!r) redirect(`/interview/${id}`);
  const turns = d.turns.filter((t) => t.score !== null), pace = speaking(turns);
  return (
    <>
      <PageHeader title={`${d.role} interview`} lead={`${FOCUS[d.focus].name}, ${fmtDate(d.createdAt)}, ${turns.length} of ${plural(d.length, "question")} answered`}><PrintButton /><LinkButton href={`/career/interview${d.resume ? `?resume=${d.resume}` : ""}`} className="print:hidden">Practise again</LinkButton></PageHeader>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-6">
          <Panel className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:gap-8 sm:p-7"><ScoreRing score={r.overall} /><p className="text-lg">{r.summary}</p></Panel>
          {r.improve.length > 0 && <Panel className="p-5 sm:p-7"><h2 className="mb-5">Work on these</h2><Todo items={r.improve} /></Panel>}
          <section><h2 className="mb-4">Question by question</h2><Panel className="overflow-hidden">{turns.map((t, i) => (
            <details key={i} open={i === 0} className="border-t border-line first:border-0"><summary className="flex min-h-18 items-center gap-4 px-5 py-4 hover:bg-sunken sm:px-6"><span className="min-w-0 flex-1"><span className="block text-sm text-muted first-letter:uppercase">{t.topic}{t.followUp && ", follow-up"}</span><span className="font-medium">{t.question}</span></span><Badge tone={t.score! >= 7 ? "brand" : t.score! >= 4 ? "gold" : "danger"}><span className="num">{t.score} of 10</span></Badge></summary>
              <div className="space-y-4 px-5 pb-6 sm:px-6"><Note title="You said">{t.answer || "I don’t know."}</Note><Note title="What worked">{t.good}</Note><Note title="What was missing">{t.missing}</Note>{t.better && <div className="rounded-xl bg-brand-soft p-4"><h3 className="text-sm! text-brand-strong">A stronger answer</h3><p className="mt-0.5">{t.better}</p></div>}</div></details>
          ))}</Panel></section>
        </div>
        <aside className="space-y-6">
          <Panel className="p-5 sm:p-6"><h2>Scores</h2><ul className="mt-5 space-y-5"><ScoreRow label="Knowledge" score={r.scores.knowledge} note="The average of your answers." /><ScoreRow label="Clear speaking" score={r.scores.communication} note={pace ? `About ${pace.perMinute} words a minute${pace.perMinute > 170 ? ", which is fast. Slow down a little" : pace.perMinute < 95 ? ", which is slow. Try to keep going" : ", a comfortable speed"}.${pace.fillers > 2 ? ` You used ${pace.fillers} filler words, such as “basically” or “actually”.` : ""}` : undefined} /><ScoreRow label="Answering the question" score={r.scores.focus} /></ul></Panel>
          {r.strengths.length > 0 && <Panel className="p-5 sm:p-6"><h2 className="mb-4">What you did well</h2><Points items={r.strengths} ok /></Panel>}
          {r.practise.length > 0 && <Panel className="p-5 sm:p-6"><h2 className="mb-4">Study next</h2><ul className="space-y-4">{r.practise.map((p) => <li key={p.topic}><span className="font-medium">{p.topic}</span><span className="block text-muted">{p.why}</span></li>)}</ul></Panel>}
          <p className="text-sm text-muted">An AI judged your words only. Use it to practise, not as the last word on how good you are.</p>
          <ActionButton variant="quiet" className="w-full print:hidden" action={deleteInterview.bind(null, { id })} goTo="/career" confirm={{ title: "Delete this interview?", body: "Your answers and this report are deleted for good.", cta: "Delete" }}>Delete this interview</ActionButton>
        </aside>
      </div>
    </>
  );
}
