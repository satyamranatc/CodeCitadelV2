import type { Metadata } from "next";
import { CommunicationStudio } from "@/components/communication-studio";
import { Empty, PageHeader } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { requirePageUser } from "@/lib/session";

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
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Communication"
        lead="Practise fluent English conversation or explain core syllabus topics aloud. Your voice coach tells you what went right, what to fix, and how to say it nicely."
      />
      <CommunicationStudio firstName={user.name.split(/\s+/)[0] || "there"} />
    </div>
  );
}
