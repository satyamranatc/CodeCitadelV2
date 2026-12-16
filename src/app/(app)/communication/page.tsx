import type { Metadata } from "next";
import { CommunicationStudio } from "@/components/communication-studio";
import { Empty, PageHeader } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { topicOfTheDay } from "@/lib/communication";
import { dayKey } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { inExam } from "@/server/community";
import { myTalks } from "@/server/communication";

export const metadata: Metadata = { title: "Communication" };

export default async function CommunicationPage() {
  const user = await requirePageUser();
  if (!groqConfigured()) return <><PageHeader title="Communication" /><Empty title="Communication practice isn't switched on yet">The admin needs to add a Groq key on the server.</Empty></>;
  if (await inExam(user)) return <><PageHeader title="Communication" /><Empty title="Closed until your exam ends">The coach is back as soon as you submit.</Empty></>;
  return <CommunicationStudio firstName={user.name.split(/\s+/)[0] || "there"} firstTopic={topicOfTheDay(dayKey(new Date()))} talks={await myTalks(user.id)} />;
}
