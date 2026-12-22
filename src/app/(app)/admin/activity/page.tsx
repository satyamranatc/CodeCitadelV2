import type { Metadata } from "next";
import { Empty, List, PageHeader, Row, Section } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDateTime, plural } from "@/lib/format";
import { Deed, Fault } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { DeedDoc, FaultDoc } from "@/lib/types";

export const metadata: Metadata = { title: "Activity log" };

/** For The Architect: what staff changed, and what broke. */
export default async function Activity() {
  await requirePageUser("admin");
  await connectDb();
  const [deeds, faults] = await Promise.all([Deed.find().sort({ at: -1 }).limit(100).lean<DeedDoc[]>(), Fault.find().sort({ last: -1 }).limit(30).lean<FaultDoc[]>()]);
  return (
    <>
      <PageHeader title="Activity log" lead="What staff changed, and anything that broke. Changes are kept for a year, problems for 30 days." />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
        <Section title="Changes">{deeds.length ? <List>{deeds.map((d) => <Row key={String(d._id)} title={d.did} sub={`${d.name}, ${fmtDateTime(d.at)}`} />)}</List> : <Empty title="No changes yet">Role changes, removed students, deleted exams and revoked certificates are written down here.</Empty>}</Section>
        <Section title="Problems">{faults.length ? <List>{faults.map((f) => <Row key={f._id} title={f.message} sub={`${f.place}, last ${fmtDateTime(f.last)}. Reference ${f._id}`} end={<span className="num text-muted">{plural(f.count, "time")}</span>} />)}</List> : <Empty title="Nothing has broken">If a page fails for someone, it shows up here with the reference they saw.</Empty>}</Section>
      </div>
    </>
  );
}
