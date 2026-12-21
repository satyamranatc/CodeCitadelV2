import type { Metadata } from "next";
import { CareerClosed } from "@/components/career-bits";
import { ProgressChart } from "@/components/career-charts";
import { Sparkle } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, buttonClass, Empty, LinkButton, List, PageHeader, Panel, Row, Section } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { fmtAgo, plural } from "@/lib/format";
import { openCareer } from "@/server/career/access";
import { myInterviews, progress } from "@/server/career/interviews";
import { myResumes } from "@/server/career/resumes";
export const metadata: Metadata = { title: "Career" };

const Score = ({ value }: { value: number }) => <span className="num text-xl font-semibold">{value}<span className="text-sm font-normal text-muted"> / 100</span></span>;

export default async function Career() {
  const user = await openCareer();
  if (!user) return <CareerClosed />;
  const [resumes, interviews] = await Promise.all([myResumes(user), myInterviews(user)]), open = interviews.find((i) => !i.done && !i.left), past = progress(interviews);
  const prepButton = (
    <LinkButton href="/interview-prep" variant="secondary">
      <Sparkle className="size-4" aria-hidden />
      Interview Q&amp;A bank
    </LinkButton>
  );
  if (!groqConfigured()) return <><PageHeader title="Career" art={<RoadArt name="rocket" />}>{prepButton}</PageHeader><Empty title="Career isn’t switched on yet">The admin needs to add a Groq key on the server.</Empty></>;
  const doors = [
    { art: "robot" as const, title: "Resume check", text: "See if hiring software can read your resume, how it fits a job, and what to fix first.", href: "/career/resume", cta: "Check my resume" },
    { art: "bubble" as const, title: "Practice interview", text: "Talk with an interviewer in English or Hinglish, at easy, medium or hard. It follows what you say.", href: open ? `/interview/${open.id}` : "/career/interview", cta: open ? "Continue interview" : "Start an interview" },
  ];
  return (
    <>
      <PageHeader title="Career" art={<RoadArt name="rocket" />} lead="Get your resume ready, then practise talking about it.">{prepButton}</PageHeader>
      <ul className="grid gap-4 md:grid-cols-2">{doors.map((d) => <li key={d.title} className="flex flex-col items-start rounded-2xl border border-line bg-surface p-6 sm:p-7"><RoadArt name={d.art} className="mb-4 -ml-1 size-20" /><h2>{d.title}</h2><p className="mt-1.5 mb-6 flex-1 text-muted">{d.text}</p><Link href={d.href} className={buttonClass()}>{d.cta}</Link></li>)}</ul>
      {past.length > 1 && <Section title="Your progress" className="mt-12"><Panel className="p-5 sm:p-7"><p className="mb-5 text-muted">Overall interview score out of 100. Best so far: <span className="num font-semibold text-ink">{Math.max(...past.map((p) => p.overall))}</span></p><ProgressChart rows={past} /></Panel></Section>}
      <div className="mt-12 grid items-start gap-10 lg:grid-cols-2">
        <Section title="Your resumes">{resumes.length ? <List>{resumes.map((r) => <Row key={r.id} href={`/career/resume/${r.id}`} title={r.role} sub={`${r.file}, ${fmtAgo(r.at)}`} end={<Score value={r.overall} />} />)}</List> : <p className="text-muted">Reports on the resumes you check show up here.</p>}</Section>
        <Section title="Your interviews" end={open && <Link href="/career/interview" className="font-medium text-brand-strong">Start another</Link>}>{interviews.length ? <List>{interviews.map((i) => <Row key={i.id} href={i.done || i.left ? `/career/interview/${i.id}` : `/interview/${i.id}`} title={i.role} sub={`${i.level}, ${i.lang}, ${fmtAgo(i.at)}`} end={i.left ? <Badge tone="danger">Incomplete</Badge> : i.overall !== null ? <Score value={i.overall} /> : <Badge tone="gold">{i.answered} of {plural(i.length, "answer")}</Badge>} />)}</List> : <p className="text-muted">Your interviews and how they went show up here.</p>}</Section>
      </div>
    </>
  );
}
