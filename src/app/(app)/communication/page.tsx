import type { Metadata } from "next";
import { CommunicationStudio } from "@/components/communication-studio";
import { Empty, PageHeader } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { topicOfTheDay } from "@/lib/communication";
import { dayKey } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { inExam } from "@/server/community";

export const metadata: Metadata = { title: "Communication" };

export default async function CommunicationPage() {
  const user = await requirePageUser();
  if (!groqConfigured()) {
    return (
      <>
        <PageHeader title="Communication" />
        <Empty title="Communication practice isn't switched on yet">The admin needs to add a Groq key on the server.</Empty>
      </>
    );
  }
  if (await inExam(user)) return <><PageHeader title="Communication" /><Empty title="Closed until your exam ends">The coach is back as soon as you submit.</Empty></>;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Communication"
        lead="Talk with a patient coach, in English or about a topic from your course. After each answer you see what was good, what to fix and a better way to say it."
      />
      <CommunicationStudio firstName={user.name.split(/\s+/)[0] || "there"} firstTopic={topicOfTheDay(dayKey(new Date()))} />
    </div>
  );
}
