import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LetterReply, SawAnswer } from "@/components/letter-form";
import { LetterTags, LetterTalk, LetterWay } from "@/components/letters";
import { Path } from "@/components/institute";
import { Panel } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { LETTER_KINDS } from "@/lib/letters";
import { requirePageUser } from "@/lib/session";
import { myLetter } from "@/server/letters";

export const metadata: Metadata = { title: "Suggestion box" };

export default async function OneLetter({ params }: PageProps<"/suggestions/[id]">) {
  const user = await requirePageUser("student");
  await connectDb();
  const l = await myLetter(user, (await params).id);
  if (!l) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {l.news && <SawAnswer id={l.id} />}
      <Path steps={[["Suggestion box", "/suggestions"], [LETTER_KINDS[l.kind], `/suggestions/${l.id}`]]} />
      <Panel className="p-5 sm:p-7"><LetterWay state={l.state} /></Panel>
      <Panel className="p-5 sm:p-7"><h1 className="text-2xl break-words">{l.title}</h1><p className="mt-1 text-sm text-muted"><LetterTags l={l} />, sent {fmtDateTime(l.at)}</p><p className="prose-text mt-4">{l.text}</p></Panel>
      {l.steps.length > 0 && <Panel className="p-5 sm:p-7"><h2 className="mb-5 text-base!">What happened since</h2><LetterTalk l={l} /></Panel>}
      <LetterReply key={l.state} id={l.id} state={l.state} />
    </div>
  );
}
