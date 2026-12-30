import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, List, PageHeader, Row, Section } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { dayKey, fmtDateTime, plural } from "@/lib/format";
import { REFUSED } from "@/lib/log";
import { AiUse, Deed, Fault } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { DeedDoc, FaultDoc } from "@/lib/types";

export const metadata: Metadata = { title: "Activity log" };

/** For The Architect: what staff changed, and what broke. */
export default async function Activity() {
  await requirePageUser("admin");
  await connectDb();
  const today = dayKey(new Date()), [ai, deeds, faults, doors] = await Promise.all([AiUse.find({ day: today }).sort({ calls: -1 }).lean(), Deed.find().sort({ at: -1 }).limit(100).lean<DeedDoc[]>(), Fault.find({ place: { $ne: REFUSED } }).sort({ last: -1 }).limit(30).lean<FaultDoc[]>(), Fault.find({ place: REFUSED }).sort({ last: -1 }).limit(20).lean<FaultDoc[]>()]);
  const asked = ai.reduce((n, a) => n + a.calls, 0), saved = ai.reduce((n, a) => n + a.saved, 0), spent = (a: (typeof ai)[number]) => Math.max(0, a.input - a.cached) + a.output;
  return (
    <>
      <PageHeader title="Activity log" art={<RoadArt name="server" />} lead="What staff changed, and anything that broke. Changes are kept for a year, problems for 30 days." />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
        <Section title="Changes">{deeds.length ? <List>{deeds.map((d) => <Row key={String(d._id)} title={d.did} sub={`${d.name}, ${fmtDateTime(d.at)}`} />)}</List> : <Empty title="No changes yet">Role changes, changed marks, removed students, deleted exams and revoked certificates are written down here.</Empty>}</Section>
        <Section title="AI used today">{ai.length ? <><p className="num -mt-2 mb-4 text-muted">Asked {plural(asked, "time")}.{saved > 0 && ` ${plural(saved, "answer")} came from memory and cost nothing.`} Tokens that count towards the limit are shown.</p><List>{ai.map((a) => <Row key={a._id} title={a.job} sub={`${plural(a.calls, "request")}${a.saved ? `, ${a.saved} from memory` : ""}`} end={<span className="num text-muted">{spent(a).toLocaleString("en-IN")}</span>} />)}</List></> : <Empty title="Nothing yet today">Marking, practice help and Aethria are counted here as they use the AI.</Empty>}</Section>
        <Section title="Problems">{faults.length ? <List>{faults.map((f) => <Row key={f._id} title={f.message} sub={`${f.place}, last ${fmtDateTime(f.last)}. Reference ${f._id}`} end={<span className="num text-muted">{plural(f.count, "time")}</span>} />)}</List> : <Empty title="Nothing has broken">If a page fails for someone, it shows up here with the reference they saw.</Empty>}</Section>
        <Section title="Turned away">{doors.length ? <List>{doors.map((f) => <Row key={f._id} title={f.message} sub={`Last ${fmtDateTime(f.last)}`} end={<span className="num text-muted">{plural(f.count, "time")}</span>} />)}</List> : <Empty title="Nobody was turned away">When somebody tries what their role isn’t allowed to do, it is counted here. Now and then is normal. Many in one day is worth a look.</Empty>}</Section>
      </div>
    </>
  );
}
