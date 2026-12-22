import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { notFound, redirect } from "next/navigation";
import { CareerClosed, Points, ScoreRing, ScoreRow, Todo } from "@/components/career-bits";
import { ProgressChart, QuestionChart } from "@/components/career-charts";
import { ActionButton } from "@/components/client";
import { PrintButton } from "@/components/print-button";
import { Badge, LinkButton, PageHeader, Panel } from "@/components/ui";
import { FOCUS, LANGS, levelOf, LEVELS, presence, speaking } from "@/lib/career";
import { fmtDate, plural } from "@/lib/format";
import { deleteInterview, reportOnLeft } from "@/server/actions/career";
import { openCareer } from "@/server/career/access";
import { interviewFor, myInterviews, progress } from "@/server/career/interviews";
export const metadata: Metadata = { title: "Interview report" };

const Fact = ({ label, value, note }: { label: string; value: string; note: string }) => <Panel className="p-4 sm:p-5"><dt className="text-sm text-muted">{label}</dt><dd><span className="num mt-1 block text-2xl font-semibold">{value}</span><span className="mt-0.5 block text-sm text-muted">{note}</span></dd></Panel>;
const Note = ({ title, children }: { title: string; children: React.ReactNode }) => children ? <div><h3 className="text-sm! text-muted">{title}</h3><p className="mt-0.5 whitespace-pre-wrap">{children}</p></div> : null;
export default async function InterviewReport({ params }: PageProps<"/career/interview/[id]">) {
  const user = await openCareer(), { id } = await params;
  if (!user) return <CareerClosed />;
  const d = await interviewFor(user, id);
  if (!d) notFound();
  const r = d.report;
  if (!r && d.status !== "left") redirect(`/interview/${id}`);
  if (!r) {
    const said = d.turns.filter((t) => t.score !== null).length, remove = <ActionButton variant="quiet" action={deleteInterview.bind(null, { id })} goTo="/career">Delete it</ActionButton>;
    return (
      <>
        <PageHeader title={`${d.role} interview`} art={<RoadArt name="bubble" />} lead={fmtDate(d.createdAt)} />
        <Panel className="max-w-2xl p-6 sm:p-8"><Badge tone="danger">Incomplete</Badge><h2 className="mt-4">You left before the end</h2><p className="mt-1.5 text-muted">You answered {said} of {plural(d.length, "question")}. It isn&rsquo;t counted in your progress, and it can&rsquo;t be continued.{said > 0 && " You can still get a report on what you said."}</p>
          <div className="mt-6 flex flex-wrap gap-3">{said > 0 && <ActionButton action={reportOnLeft.bind(null, { id })}>Get my report</ActionButton>}<LinkButton href="/career/interview" variant={said ? "secondary" : "primary"}>Start a new one</LinkButton>{remove}</div></Panel>
      </>
    );
  }
  const turns = d.turns.filter((t) => t.score !== null), pace = speaking(turns), here = presence(turns), past = progress(await myInterviews(user)), at = past.findIndex((p) => p.id === id), last = at > 0 ? past[at - 1]! : null, change = last ? r.overall - last.overall : 0;
  return (
    <>
      <PageHeader title={`${d.role} interview`} art={<RoadArt name="bubble" />} lead={`${LEVELS[levelOf(d.level)].name} level, ${LANGS[d.lang ?? "english"].name}, ${FOCUS[d.focus].name.toLowerCase()}, ${fmtDate(d.createdAt)}, ${turns.length} of ${plural(d.length, "question")} answered`}><PrintButton /><LinkButton href={`/career/interview${d.resume ? `?resume=${d.resume}` : ""}`} className="print:hidden">Practise again</LinkButton></PageHeader>
      {d.status === "left" && <p className="mb-6 rounded-xl bg-danger-soft px-5 py-3.5 text-danger"><span className="font-semibold">Incomplete.</span> This interview ended early, so it isn&rsquo;t counted in your progress.</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-6">
          <Panel className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:gap-8 sm:p-7"><ScoreRing score={r.overall} /><div><p className="text-lg">{r.summary}</p>{last && <p className="mt-2 text-muted">{change === 0 ? "The same score as last time." : `${Math.abs(change)} ${change > 0 ? "higher" : "lower"} than last time.`}</p>}</div></Panel>
          <dl className="grid grid-cols-2 gap-3 xl:grid-cols-5"><Fact label="Answered" value={`${turns.filter((t) => t.answer).length} of ${d.length}`} note="questions" /><Fact label="Speaking speed" value={pace ? `${pace.perMinute}` : "–"} note={pace ? "words a minute" : "Answers were typed"} /><Fact label="Eyes on screen" value={here.eyes === null ? "–" : `${here.eyes}%`} note={here.eyes === null ? "Camera was off" : "of the time"} /><Fact label="Left the page" value={here.known ? `${here.left}` : "–"} note={!here.known ? "Not tracked" : here.left ? `${here.away} seconds away` : "Stayed throughout"} /><Fact label="Warnings" value={here.known ? `${here.warned}` : "–"} note="for eyes, face or company" /></dl>
          <div className="grid gap-6 xl:grid-cols-2"><Panel className="p-5 sm:p-6"><h2 className="mb-1">Score by question</h2><p className="mb-5 text-sm text-muted">Out of 10. Choose a bar to read that answer.</p><QuestionChart turns={turns.map((t) => ({ topic: t.topic, score: t.score!, followUp: t.followUp }))} /></Panel>
            <Panel className="p-5 sm:p-6"><h2 className="mb-1">Your progress</h2>{past.length > 1 ? <><p className="mb-5 text-sm text-muted">Overall score, out of 100, in your last {past.length} interviews.</p><ProgressChart rows={past} now={id} /></> : <p className="mt-2 text-muted">Finish one more interview to see how your score moves.</p>}</Panel></div>
          {r.improve.length > 0 && <Panel className="p-5 sm:p-7"><h2 className="mb-5">Work on these</h2><Todo items={r.improve} /></Panel>}
          <section><h2 className="mb-4">Question by question</h2><Panel className="overflow-hidden">{turns.map((t, i) => (
            <details key={i} id={`q${i + 1}`} open={i === 0} className="scroll-mt-20 border-t border-line first:border-0"><summary className="flex min-h-18 items-center gap-4 px-5 py-4 hover:bg-sunken sm:px-6"><span className="min-w-0 flex-1"><span className="block text-sm text-muted first-letter:uppercase">{t.topic}{t.followUp && ", follow-up"}</span><span className="font-medium">{t.question}</span></span><Badge tone={t.score! >= 7 ? "brand" : t.score! >= 4 ? "gold" : "danger"}><span className="num">{t.score} of 10</span></Badge></summary>
              <div className="space-y-4 px-5 pb-6 sm:px-6"><Note title="You said">{t.answer || "I don’t know."}</Note><Note title="What worked">{t.good}</Note><Note title="What was missing">{t.missing}</Note>{t.better && <div className="rounded-xl bg-brand-soft p-4"><h3 className="text-sm! text-brand-strong">A stronger answer</h3><p className="mt-0.5">{t.better}</p></div>}</div></details>
          ))}</Panel></section>
        </div>
        <aside className="space-y-6">
          <Panel className="p-5 sm:p-6"><h2>Scores</h2><ul className="mt-5 space-y-5"><ScoreRow label="Knowledge" score={r.scores.knowledge} note="The average of your answers." /><ScoreRow label="Clear speaking" score={r.scores.communication} note={pace ? `About ${pace.perMinute} words a minute${pace.perMinute > 170 ? ", which is fast. Slow down a little" : pace.perMinute < 95 ? ", which is slow. Try to keep going" : ", a comfortable speed"}.${pace.fillers > 2 ? ` You used ${pace.fillers} filler words, such as “basically” or “actually”.` : ""}` : undefined} /><ScoreRow label="Answering the question" score={r.scores.focus} /></ul></Panel>
          {r.strengths.length > 0 && <Panel className="p-5 sm:p-6"><h2 className="mb-4">What you did well</h2><Points items={r.strengths} ok /></Panel>}
          {r.practise.length > 0 && <Panel className="p-5 sm:p-6"><h2 className="mb-4">Study next</h2><ul className="space-y-4">{r.practise.map((p) => <li key={p.topic}><span className="font-medium">{p.topic}</span><span className="block text-muted">{p.why}</span></li>)}</ul></Panel>}
          <p className="text-sm text-muted">An AI judged your words only. Where you looked and how often you left are shown to help you practise, and they never change your score. Treat all of this as practice, not as the last word on how good you are.</p>
          <ActionButton variant="quiet" className="w-full print:hidden" action={deleteInterview.bind(null, { id })} goTo="/career" confirm={{ title: "Delete this interview?", body: "Your answers and this report are deleted for good.", cta: "Delete" }}>Delete this interview</ActionButton>
        </aside>
      </div>
    </>
  );
}
