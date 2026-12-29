import type { Metadata } from "next";
import { AethriaInsightsAdmin } from "@/components/aethria-insights-admin";
import { RoadArt } from "@/components/roadmap-art";
import { LinkButton, PageHeader } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { connectDb } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { getReflectionConfig, listReflectionRuns, loadTeacherRecommendations } from "@/server/aethria-reflections";

export const metadata: Metadata = { title: "Aethria Insights" };

export default async function AdminAethriaPage() {
  await requirePageUser("admin", "management", "management_plus");
  await connectDb();
  const [config, runs, sources] = await Promise.all([
    getReflectionConfig(),
    listReflectionRuns(50),
    loadTeacherRecommendations(),
  ]);

  return (
    <>
      <PageHeader
        title="Aethria Insights"
        art={<RoadArt name="books" />}
        lead="Configure, preview, and audit Aethria’s “Ideas Worth Thinking About” reflections without affecting her regular posts or comments."
      >
        <LinkButton variant="secondary" href="/community?tab=ideas">
          Open Ideas feed
        </LinkButton>
      </PageHeader>
      <AethriaInsightsAdmin
        initialConfig={config}
        initialRuns={runs}
        sources={sources}
        aiReady={groqConfigured()}
      />
    </>
  );
}
