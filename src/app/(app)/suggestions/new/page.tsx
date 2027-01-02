import type { Metadata } from "next";
import { JoinClass } from "@/components/class-forms";
import { LetterForm } from "@/components/letter-form";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, PageHeader } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { connectDb } from "@/lib/db";
import { LETTER_KIND_IDS } from "@/lib/letters";
import { requirePageUser } from "@/lib/session";
import { inExam } from "@/server/community";
import { joinFirst, needsClass } from "@/server/once";

export const metadata: Metadata = { title: "Write to the office" };

export default async function NewLetter({ searchParams }: PageProps<"/suggestions/new">) {
  const user = await requirePageUser("student"), { kind } = await searchParams;
  await connectDb();
  const [outside, writing] = await Promise.all([needsClass(user), inExam(user)]);
  return (
    <>
      <PageHeader title="Write to the office" art={<RoadArt name="letterbox" />} lead="The Architect and management read every one." />
      {outside ? <Empty title="Join your class first" action={<JoinClass />}>{joinFirst("write to the office")}</Empty> : <LetterForm kind={LETTER_KIND_IDS.find((k) => k === kind) ?? "complaint"} ai={groqConfigured() && !writing} />}
    </>
  );
}
