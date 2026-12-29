import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LiveRoom } from "@/components/live-room";
import { aiConfigured } from "@/lib/ai";
import { livekitConfigured } from "@/lib/livekit";
import { mayRecord } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { plain } from "@/lib/types";
import { classForPage } from "@/server/classes";
import { liveState, type LiveState } from "@/server/live";
export const metadata: Metadata = { title: "Live class" };

/** The live class has the whole window, without the menu, so there is room for edge-to-edge live video, polls, and code side by side. */
export default async function Live({ params, searchParams }: PageProps<"/live/[id]">) {
  const user = await requirePageUser(), { id } = await params, { tab } = await searchParams;
  const { batch, canTeach } = await classForPage(id, user), state = await liveState(batch._id, user.id, canTeach);
  if (!state.live) redirect(`/classes/${id}/live`);
  const livekitReady = state.direct || livekitConfigured();
  const initialTab = tab === "lab" ? "lab" : tab === "discussion" || !livekitReady ? "discussion" : "screen";
  return (
    <LiveRoom
      classId={id}
      className={batch.name}
      me={user.id}
      initial={plain(state) as LiveState}
      canTeach={canTeach}
      hasAi={aiConfigured()}
      livekitReady={livekitReady}
      records={mayRecord(user, canTeach)}
      tab={initialTab}
    />
  );
}
