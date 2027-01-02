import type { Metadata } from "next";
import { DeskHead } from "@/components/desk";
import { InboxFilters } from "@/components/inbox-filters";
import { OfficeRows } from "@/components/office-rows";
import { Choices, Empty, LinkButton } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { LETTER_KIND_IDS, LETTER_TOPIC_IDS } from "@/lib/letters";
import { requirePagePermission } from "@/lib/session";
import { inbox, type InboxView } from "@/server/letters";

export const metadata: Metadata = { title: "Inbox" };
const VIEWS: [InboxView, string][] = [["waiting", "Waiting for us"], ["open", "Open"], ["done", "Done"], ["all", "All"]], PER = 30;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function Inbox({ searchParams }: PageProps<"/desk/inbox">) {
  const user = await requirePagePermission("letters:manage"), sp = await searchParams;
  await connectDb();
  const show = VIEWS.find(([v]) => v === sp.show)?.[0] ?? "waiting", kind = LETTER_KIND_IDS.find((k) => k === sp.kind), topic = LETTER_TOPIC_IDS.find((t) => t === sp.topic), q = one(sp.q).trim().slice(0, 80), most = Math.min(300, Math.max(PER, Number(one(sp.most)) || PER));
  const { rows, more, count } = await inbox({ show, kind, topic, q, most }), narrowed = Boolean(kind || topic || q);
  const url = (v: InboxView, n?: number) => { const u = new URLSearchParams({ ...(v !== "waiting" && { show: v }), ...(kind && { kind }), ...(topic && { topic }), ...(q && { q }), ...(n && { most: String(n) }) }).toString(); return `/desk/inbox${u ? `?${u}` : ""}`; };
  return (
    <>
      <DeskHead user={user} lead="Complaints, suggestions and feedback from students. Only The Architect and management can read them." />
      <div className="mb-6 max-w-4xl space-y-3"><div className="flex"><Choices label="Which ones" items={VIEWS.map(([v, name]) => ({ href: url(v), label: <>{name}<span className="num ml-1.5 text-sm text-muted">{count[v]}</span></>, on: v === show }))} /></div><InboxFilters key={q} show={show} kind={kind ?? ""} topic={topic ?? ""} q={q} /></div>
      <div className="max-w-4xl">
        {rows.length ? <OfficeRows rows={rows} /> : narrowed ? <Empty title="Nothing found" action={<LinkButton variant="secondary" href={show === "waiting" ? "/desk/inbox" : `/desk/inbox?show=${show}`}>Clear the filters</LinkButton>}>Try another word, or look under All.</Empty> : show === "waiting" ? <Empty title="Nobody is waiting">Every student has an answer. New letters show up here.</Empty> : <Empty title="Nothing here yet">Students write from the Suggestion box in their menu.</Empty>}
        {more && <p className="mt-4 text-center"><LinkButton variant="secondary" href={url(show, most + PER)} scroll={false}>Show more</LinkButton></p>}
      </div>
    </>
  );
}
