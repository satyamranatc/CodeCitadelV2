import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { notFound } from "next/navigation";
import { CareerClosed, Change, Checks, Mark, Points, ScoreRing, ScoreRow, Todo } from "@/components/career-bits";
import { ActionButton } from "@/components/client";
import { PrintButton } from "@/components/print-button";
import { Badge, LinkButton, Meter, PageHeader, Panel } from "@/components/ui";
import { tone } from "@/components/career-bits";
import { fmtDate } from "@/lib/format";
import { deleteResume } from "@/server/actions/career";
import { openCareer } from "@/server/career/access";
import { resumeFor } from "@/server/career/resumes";
export const metadata: Metadata = { title: "Resume report" };

const Card = ({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) => <Panel className="p-5 sm:p-7 print:break-inside-avoid"><h2>{title}</h2>{lead && <p className="mt-1 text-muted">{lead}</p>}<div className="mt-5">{children}</div></Panel>;
const Tags = ({ items, tone }: { items: string[]; tone: "brand" | "gold" }) => <ul className="flex flex-wrap gap-2">{items.map((s) => <li key={s}><Badge tone={tone}>{s}</Badge></li>)}</ul>;

export default async function ResumeReport({ params }: PageProps<"/career/resume/[id]">) {
  const user = await openCareer(), { id } = await params;
  if (!user) return <CareerClosed />;
  const doc = await resumeFor(user, id);
  if (!doc) notFound();
  const r = doc.report, s = r.scores, failed = r.checks.filter((c) => !c.ok).length;
  return (
    <>
      <PageHeader title={doc.role} art={<RoadArt name="books" />} lead={`${doc.file}, checked on ${fmtDate(doc.createdAt)}`}><PrintButton /><LinkButton href="/career/resume" variant="secondary" className="print:hidden">Check another</LinkButton></PageHeader>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-6">
          <Panel className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:gap-8 sm:p-7"><ScoreRing score={r.overall} /><p className="text-lg">{r.summary}</p></Panel>
          {r.steps.length > 0 && <Card title="Fix these first"><Todo items={r.steps} /></Card>}
          {s.match !== null && <Card title="Match with the job" lead={`Your resume shows ${r.needs.filter((n) => n.found).length} of the ${r.needs.length} things this job asks for.`}>
            <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{[...r.needs].sort((a, b) => Number(b.must) - Number(a.must)).map((n) => <li key={n.skill} className="flex gap-3"><Mark ok={n.found} /><span>{n.skill}{!n.must && <span className="text-muted"> (a bonus)</span>}</span></li>)}</ul>{r.matchAdvice && <p className="mt-5 border-t border-line pt-5">{r.matchAdvice}</p>}
          </Card>}
          {r.rewrites.length > 0 && <Card title="Stronger lines" lead="Fill in anything in [brackets], and keep only what’s true for you."><ul className="space-y-3">{r.rewrites.map((c) => <Change key={c.before} {...c} />)}</ul></Card>}
          <Card title="Spelling and grammar">{r.grammar.length ? <ul className="space-y-3">{r.grammar.map((c) => <Change key={c.before} {...c} />)}</ul> : <p className="text-muted">No mistakes found. Ask a friend to read it once too.</p>}</Card>
          {r.projects.length > 0 && <Card title="Your projects and work"><ul className="divide-y divide-line">{r.projects.map((p) => <li key={p.name} className="py-5 first:pt-0 last:pb-0"><p className="flex items-center justify-between gap-4"><span className="font-semibold">{p.name}</span><span className="flex w-32 shrink-0 items-center gap-3"><Meter value={p.score} tone={tone(p.score)} label={`${p.score} out of 100`} /><span className="num font-semibold">{p.score}</span></span></p><p className="mt-2">{p.good}</p><p className="mt-1 text-muted">{p.improve}</p></li>)}</ul></Card>}
        </div>
        <aside className="space-y-6">
          <Panel className="p-5 sm:p-6"><h2>Scores</h2><ul className="mt-5 space-y-5"><ScoreRow label="Read by hiring software" score={s.ats} note={failed ? undefined : "Everything it looks for is here."} />{s.match !== null && <ScoreRow label="Match with the job" score={s.match} />}<ScoreRow label="Skills" score={s.skills} note={r.notes.skills} /><ScoreRow label="Projects" score={s.projects} note={r.notes.projects} /><ScoreRow label="Results" score={s.impact} note={r.notes.impact} /><ScoreRow label="Writing" score={s.writing} note={r.notes.writing} /></ul></Panel>
          <Panel className="p-5 sm:p-6"><h2 className="mb-4">Hiring software checks</h2><Checks checks={r.checks} /></Panel>
          {r.strengths.length > 0 && <Panel className="p-5 sm:p-6"><h2 className="mb-4">What works</h2><Points items={r.strengths} ok /></Panel>}
          {r.weaknesses.length > 0 && <Panel className="p-5 sm:p-6"><h2 className="mb-4">What holds it back</h2><Points items={r.weaknesses} ok={false} /></Panel>}
          <Panel className="space-y-5 p-5 sm:p-6"><h2>Skills</h2>{r.skills.shown.length > 0 && <div><h3 className="mb-2 text-sm! text-muted">On your resume</h3><Tags items={r.skills.shown} tone="brand" /></div>}{r.skills.add.length > 0 && <div><h3 className="mb-2 text-sm! text-muted">Worth learning for this job</h3><Tags items={r.skills.add} tone="gold" /></div>}</Panel>
          <Panel className="p-5 sm:p-6 print:hidden"><h2>Practise talking about it</h2><p className="mt-1 mb-4 text-muted">An interview with questions from this resume.</p><LinkButton href={`/career/interview?resume=${id}`} className="w-full">Start an interview</LinkButton><ActionButton variant="quiet" className="mt-2 w-full" action={deleteResume.bind(null, { id })} goTo="/career" confirm={{ title: "Delete this resume?", body: "Its text and this report are deleted for good. Interviews you already finished stay.", cta: "Delete" }}>Delete this report</ActionButton></Panel>
        </aside>
      </div>
      <p className="mt-8 text-sm text-muted">The scores are advice from an AI and a set of checks, not a promise. Different companies use different software.</p>
    </>
  );
}
