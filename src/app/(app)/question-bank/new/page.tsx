import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { TestBuilder } from "@/components/test-builder";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { bankOf } from "@/server/question-bank";
export const metadata: Metadata = { title: "Test from past tests" };

export default async function NewFromOld({ searchParams }: PageProps<"/question-bank/new">) {
  const user = await requirePageUser("teacher", "admin"), sp = await searchParams;
  await connectDb();
  const { exams, list } = await bankOf(user), into = exams.find((e) => String(e._id) === sp.exam), tick = typeof sp.from === "string" ? sp.from : "";
  const used = exams.filter((e) => e !== into && list.some((x) => x.exams.includes(String(e._id))));
  return (
    <><PageHeader title={into ? `Fill “${into.title}”` : "Make a test from past ones"} art={<RoadArt name="blocks" />} lead="Tick the tests to take questions from. A question that was in several of them comes only once." />
      {used.length ? <TestBuilder into={into && { id: String(into._id), title: into.title }} ticked={used.some((e) => String(e._id) === tick) ? [tick] : []}
        exams={used.map((e) => ({ id: String(e._id), title: e.title, subject: e.subject, at: new Date(e.createdAt).toISOString() }))}
        pool={list.map((x) => ({ exams: x.exams, coding: x.q.questionType === "practical" }))} />
        : <Empty title="No past tests yet" action={<LinkButton href="/exams/new">New exam</LinkButton>}>Once an exam has questions, you can build the next one from it.</Empty>}</>
  );
}
