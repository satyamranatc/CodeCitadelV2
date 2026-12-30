import type { Metadata } from "next";
import { AethriaInsightsAdmin } from "@/components/aethria-insights-admin";
import { RoadArt } from "@/components/roadmap-art";
import { LinkButton, PageHeader } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { connectDb } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { getReflectionConfig, listReflectionRuns, loadTeacherRecommendations } from "@/server/aethria-reflections";

export const metadata: Metadata = { title: "Aethria insights" };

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
        title="Aethria insights"
        art={<RoadArt name="books" />}
        lead="Short thoughts she writes for the community, about things teachers recommend."
      >
        <LinkButton variant="secondary" href="/community?tab=ideas">
          See them in the community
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
