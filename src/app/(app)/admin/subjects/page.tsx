import type { Metadata } from "next";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, LinkButton, PageHeader, Panel } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { plural } from "@/lib/format";
import { Subject } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { SubjectDoc } from "@/lib/types";
import { wholeSubject } from "@/lib/whole-subject";
export const metadata: Metadata = { title: "Subjects" };
export default async function Subjects() {
  await requirePageUser("admin");
  await connectDb();
  const rows = (await Subject.find().sort({ name: 1 }).lean<SubjectDoc[]>()).map(wholeSubject), add = <LinkButton href="/admin/subjects/new">New subject</LinkButton>;
  return <><PageHeader title="Subjects" art={<RoadArt name="books" />} lead="The roadmap and practice assignments that classes can attach.">{add}</PageHeader>{rows.length ? <Panel><ul>{rows.map((s) => <li key={String(s._id)} className="border-t border-line first:border-0"><Link href={`/admin/subjects/${s._id}`} className="flex min-h-15 items-center justify-between gap-4 px-5 py-3 hover:bg-sunken"><span className="text-lg font-medium">{s.name}</span><span className="text-right text-sm text-muted">{plural(s.modules.length, "module")}, {plural(s.assignments.length, "assignment")}</span></Link></li>)}</ul></Panel> : <Empty title="No subjects yet" action={add}>Create one and attach it to a class.</Empty>}</>;
}
