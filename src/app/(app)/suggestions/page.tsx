import type { Metadata } from "next";
import { ChevronRight } from "@/components/icons";
import { LETTER_ICON, LetterMark, LetterTags, StateBadge } from "@/components/letters";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, List, PageHeader, Row, Section } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtAgo } from "@/lib/format";
import { LETTER_KINDS, type LetterKind } from "@/lib/letters";
import { requirePageUser } from "@/lib/session";
import { myLetters } from "@/server/letters";

export const metadata: Metadata = { title: "Suggestion box" };
const START: [LetterKind, string][] = [["complaint", "Something is wrong and should be fixed."], ["suggestion", "You have an idea that would help."], ["feedback", "Tell us what you like, or what you don’t."]];

/** Where a student writes to The Architect and management, and follows what became of it. */
export default async function Suggestions() {
  const user = await requirePageUser("student");
  await connectDb();
  const mine = await myLetters(user);
  return (
    <>
      <PageHeader title="Suggestion box" art={<RoadArt name="letterbox" />} lead="Write to The Architect and management. You can follow here what happens with it." />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-5">{START.map(([kind, about]) => { const Icon = LETTER_ICON[kind]; return (
        <li key={kind}><Link href={`/suggestions/new?kind=${kind}`} className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand/50 hover:bg-brand-soft/40 sm:flex-col sm:items-start sm:p-5"><span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Icon className="size-6" /></span><span className="min-w-0 flex-1"><span className="flex items-center gap-1 text-lg font-semibold">{kind === "feedback" ? "Give feedback" : `Make a ${LETTER_KINDS[kind].toLowerCase()}`}<ChevronRight aria-hidden className="size-4.5 text-line-strong transition-transform group-hover:translate-x-0.5 group-hover:text-brand" /></span><span className="block text-muted">{about}</span></span></Link></li>
      ); })}</ul>
      <Section title="What you sent" className="mt-10">
        {mine.length ? <List>{mine.map((l) => <Row key={l.id} href={`/suggestions/${l.id}`} lead={<LetterMark kind={l.kind} />} title={l.title} sub={<><LetterTags l={l} />, {fmtAgo(l.at)}</>} end={<span className="flex flex-col items-end gap-1">{l.news && <Badge tone="brand">New answer</Badge>}<StateBadge state={l.state} /></span>} />)}</List>
          : <p className="text-muted">Nothing yet. What you send shows up here, with every answer.</p>}
      </Section>
    </>
  );
}
