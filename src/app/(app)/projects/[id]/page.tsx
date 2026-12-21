import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "@/components/icons";
import { Build, DeleteIdea, IdeaForm } from "@/components/projects";
import { Avatar, Badge, Button, Empty, List, Panel, Row, Section } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { connectDb } from "@/lib/db";
import { fmtAgo, plural } from "@/lib/format";
import { isStaff, requirePageUser } from "@/lib/session";
import { buildersOf, ideaFor, subjectNames } from "@/server/projects";
export const metadata: Metadata = { title: "Project idea" };
const LEVEL = ["", "Beginner", "Medium", "Advanced"];

export default async function Project({ params }: PageProps<"/projects/[id]">) {
  const user = await requirePageUser(), { id } = await params; await connectDb();
  const i = await ideaFor(user, id);
  if (!i) notFound();
  const staff = isStaff(user), [who, names] = staff ? await Promise.all([buildersOf(user, id), subjectNames()]) : [[], []];
  return (
    <>
      <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-[65ch] min-w-0"><p className="flex items-center gap-2 text-muted">{i.subject}{!i.published && <Badge tone="warn">Draft, hidden from students</Badge>}</p><h1 className="mt-1 text-3xl break-words">{i.title}</h1><p className="prose-text mt-2 text-lg">{i.summary}</p></div>
        {i.canEdit && <div className="flex gap-2"><IdeaForm key={JSON.stringify(i)} idea={i} subjects={names} hasAi={groqConfigured()}><Button variant="secondary">{i.published ? "Change" : "Change or publish"}</Button></IdeaForm><DeleteIdea id={id} title={i.title} /></div>}
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Build key={i.mine ? "on" : "off"} id={id} steps={i.steps} mine={i.mine} isStudent={user.role === "student" || user.role === "tester" || user.role === "fellowship"} />
        <Panel className="divide-y divide-line px-5">
          <dl className="space-y-2 py-4">{([["Level", LEVEL[i.level]], ["Time", `About ${plural(i.days, "day")}`], ["Added by", i.by], ...(i.builders ? [["Building it", plural(i.builders, "student")]] : [])] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl>
          {i.skills.length > 0 && <div className="py-4"><h2 className="mb-2.5 text-base!">You will practise</h2><ul className="flex flex-wrap gap-1.5">{i.skills.map((s) => <li key={s} className="rounded-lg bg-sunken px-2.5 py-1 text-sm font-medium">{s}</li>)}</ul></div>}
          {i.links.length > 0 && <div className="py-4"><h2 className="mb-1 text-base!">Helpful links</h2><ul>{i.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2 font-medium text-brand-strong hover:underline"><ExternalLink aria-hidden className="size-4 shrink-0" /><span className="min-w-0 truncate">{l.label || l.url.replace(/^https?:\/\/(www\.)?/, "")}</span></a></li>)}</ul></div>}
        </Panel>
      </div>
      {staff && i.published && <Section title={user.role === "admin" ? "Who is building it" : "Your students building it"} className="mt-10">{who.length ? <List>{who.map((p) => <Row key={p.id} lead={<Avatar name={p.name} photo={p.photo} />} title={p.name} sub={p.finished ? `Finished ${fmtAgo(p.at)}` : `${p.done.filter((s) => s < i.steps.length).length} of ${i.steps.length} steps, ${fmtAgo(p.at)}`} end={p.link ? <a href={p.link} target="_blank" rel="noopener noreferrer nofollow ugc" className="inline-flex min-h-11 items-center font-medium text-brand-strong hover:underline">Open project</a> : p.finished && <Badge tone="brand">Finished</Badge>} />)}</List> : <Empty title="Nobody has started yet">Students see it under Project ideas.</Empty>}</Section>}
    </>
  );
}
