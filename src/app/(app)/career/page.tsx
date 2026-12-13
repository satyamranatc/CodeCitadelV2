import type { Metadata } from "next";
import { CareerClosed } from "@/components/career-bits";
import { Briefcase, Mic } from "@/components/icons";
import Link from "@/components/link";
import { Badge, buttonClass, Empty, List, PageHeader, Row, Section } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { fmtAgo, plural } from "@/lib/format";
import { openCareer } from "@/server/career/access";
import { myInterviews } from "@/server/career/interviews";
import { myResumes } from "@/server/career/resumes";
export const metadata: Metadata = { title: "Career" };

const Score = ({ value }: { value: number }) => <span className="num text-xl font-semibold">{value}<span className="text-sm font-normal text-muted"> / 100</span></span>;

export default async function Career() {
  const user = await openCareer();
  if (!user) return <CareerClosed />;
  const [resumes, interviews] = await Promise.all([myResumes(user), myInterviews(user)]), open = interviews.find((i) => !i.done);
  if (!groqConfigured()) return <><PageHeader title="Career" /><Empty title="Career isn’t switched on yet">The admin needs to add a Groq key on the server.</Empty></>;
  const doors = [
    { icon: Briefcase, title: "Resume check", text: "See if hiring software can read your resume, how it fits a job, and what to fix first.", href: "/career/resume", cta: "Check my resume" },
    { icon: Mic, title: "Practice interview", text: "Answer out loud or by typing. The questions come from your resume and follow what you say.", href: open ? `/interview/${open.id}` : "/career/interview", cta: open ? "Continue interview" : "Start an interview" },
  ];
  return (
    <>
      <PageHeader title="Career" lead="Get your resume ready, then practise talking about it." />
      <ul className="grid gap-4 md:grid-cols-2">{doors.map(({ icon: Icon, ...d }) => <li key={d.title} className="flex flex-col items-start rounded-2xl border border-line bg-surface p-6 sm:p-7"><span className="mb-5 grid size-12 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Icon className="size-6" aria-hidden /></span><h2>{d.title}</h2><p className="mt-1.5 mb-6 flex-1 text-muted">{d.text}</p><Link href={d.href} className={buttonClass()}>{d.cta}</Link></li>)}</ul>
      <div className="mt-12 grid items-start gap-10 lg:grid-cols-2">
        <Section title="Your resumes">{resumes.length ? <List>{resumes.map((r) => <Row key={r.id} href={`/career/resume/${r.id}`} title={r.role} sub={`${r.file}, ${fmtAgo(r.at)}`} end={<Score value={r.overall} />} />)}</List> : <p className="text-muted">Reports on the resumes you check show up here.</p>}</Section>
        <Section title="Your interviews" end={open && <Link href="/career/interview" className="font-medium text-brand-strong">Start another</Link>}>{interviews.length ? <List>{interviews.map((i) => <Row key={i.id} href={i.done ? `/career/interview/${i.id}` : `/interview/${i.id}`} title={i.role} sub={`${i.focus}, ${fmtAgo(i.at)}`} end={i.overall !== null ? <Score value={i.overall} /> : <Badge tone="gold">{i.answered} of {plural(i.length, "answer")}</Badge>} />)}</List> : <p className="text-muted">Your interviews and how they went show up here.</p>}</Section>
      </div>
    </>
  );
}
