import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Path } from "@/components/institute";
import { LetterMark, LetterTags, LetterTalk, StateBadge } from "@/components/letters";
import { OfficeAnswer, OfficeNote, OfficeSteps, OpenedLetter } from "@/components/office-letter";
import { Avatar, Badge, LinkButton, Panel } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { isUrgent, LETTER_KINDS } from "@/lib/letters";
import { seesInstitute } from "@/lib/rbac";
import { requirePagePermission } from "@/lib/session";
import { officeLetter } from "@/server/letters";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxLetter({ params }: PageProps<"/desk/inbox/[id]">) {
  const user = await requirePagePermission("letters:manage");
  await connectDb();
  const l = await officeLetter((await params).id);
  if (!l) notFound();
  return (
    <>
      {l.state === "sent" && <OpenedLetter id={l.id} />}
      <Path steps={[["Inbox", "/desk/inbox"], [LETTER_KINDS[l.kind], `/desk/inbox/${l.id}`]]} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-5">
          <Panel className="p-5 sm:p-7">
            <div className="flex items-start gap-4"><LetterMark kind={l.kind} className="size-12 max-sm:hidden" /><div className="min-w-0 flex-1"><h1 className="text-2xl break-words">{l.title}</h1><p className="mt-1 text-sm text-muted"><LetterTags l={l} />, sent {fmtDateTime(l.at)}</p></div></div>
            <p className="prose-text mt-5">{l.text}</p>
          </Panel>
          {l.steps.length > 0 && <Panel className="p-5 sm:p-7"><h2 className="mb-5 text-base!">What happened since</h2><LetterTalk l={l} office /></Panel>}
          <OfficeAnswer id={l.id} name={l.by.name.split(" ")[0]!} />
        </div>
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-9">
          <Panel className="p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-base!">Where it stands</h2><span className="flex gap-1.5">{isUrgent(l) && <Badge tone="danger">Urgent</Badge>}<StateBadge state={l.state} office /></span></div><OfficeSteps id={l.id} state={l.state} architect={user.role === "admin"} /></Panel>
          <Panel className="p-5"><div className="flex items-center gap-3"><Avatar name={l.by.name} photo={l.by.photo} className="size-11 text-sm" /><div className="min-w-0 leading-snug"><p className="font-semibold break-words">{l.by.name}</p><p className="text-sm text-muted">{l.by.classes.join(", ") || "In no class now"}</p></div></div>{seesInstitute(user) && <LinkButton variant="secondary" size="sm" className="mt-4 w-full pointer-coarse:min-h-11" href={`/management/students/${l.by.id}`}>Open their progress</LinkButton>}</Panel>
          <Panel className="p-5"><OfficeNote key={l.note} id={l.id} note={l.note} /></Panel>
        </aside>
      </div>
    </>
  );
}
