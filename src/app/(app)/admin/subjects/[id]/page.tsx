import { isValidObjectId } from "mongoose";
import { RoadArt } from "@/components/roadmap-art";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/client";
import { SubjectEditor } from "@/components/office-forms";
import { PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { plural } from "@/lib/format";
import { Subject } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { SubjectDoc } from "@/lib/types";
import { wholeSubject } from "@/lib/whole-subject";
import { deleteSubject } from "@/server/actions/syllabus";
export const metadata: Metadata = { title: "Subject" };
export default async function SubjectPage({ params }: PageProps<"/admin/subjects/[id]">) {
  await requirePageUser("admin");
  const { id } = await params;
  if (id === "new") return <><PageHeader title="New subject" art={<RoadArt name="books" />} /><SubjectEditor name="" modules={[{ title: "", description: "", steps: "" }]} /></>;
  await connectDb();
  const found = isValidObjectId(id) ? await Subject.findById(id).lean<SubjectDoc>() : null;
  if (!found) notFound();
  const s = wholeSubject(found);
  return <><PageHeader title={s.name} art={<RoadArt name="books" />} lead={s.assignments.length ? `Also has ${plural(s.assignments.length, "practice assignment")}, which stay as they are.` : undefined}><ActionButton variant="danger" goTo="/admin/subjects" action={deleteSubject.bind(null, { id })} confirm={{ title: "Delete this subject?", body: "Its roadmap and practice assignments are deleted. This can't be undone.", cta: "Delete subject" }}>Delete subject</ActionButton></PageHeader><SubjectEditor id={id} name={s.name} modules={[...s.modules].sort((a, b) => a.order - b.order).map((m) => ({ id: String(m._id), title: m.title, description: m.description ?? "", steps: m.roadmapSteps.join("\n") }))} /></>;
}
