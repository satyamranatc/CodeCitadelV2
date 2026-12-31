import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LiveRoom } from "@/components/live-room";
import { aiConfigured } from "@/lib/ai";
import { livekitConfigured } from "@/lib/livekit";
import { meetPath } from "@/lib/meeting";
import { mayRecord } from "@/lib/rbac";
import { AuthError, requirePageUser } from "@/lib/session";
import { plain, type MeetingDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
import { liveState, type LiveState } from "@/server/live";
import { findMeeting, requireLiveUser, runsMeeting } from "@/server/meeting-door";
export const metadata: Metadata = { title: "Live class" };

const firstTab = (tab: unknown, video: boolean) => (tab === "lab" ? "lab" : tab === "discussion" || !video ? "discussion" : "screen");
/** The live class has the whole window, without the menu, so there is room for edge-to-edge live video, polls, and code side by side. */
export default async function Live({ params, searchParams }: PageProps<"/live/[id]">) {
  const { id } = await params, { tab } = await searchParams, meeting = await findMeeting(id);
  if (meeting) return <Meeting m={meeting} tab={tab} />;
  const user = await requirePageUser();
  const { batch, canTeach } = await classForPage(id, user), state = await liveState(batch._id, user.id, canTeach);
  if (!state.live) redirect(`/classes/${id}/live`);
  const livekitReady = state.direct || livekitConfigured();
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
      tab={firstTab(tab, livekitReady)}
    />
  );
}
/** A meeting has a door of its own, where guests say who they are. Whoever comes here without having been there is sent to it. */
async function Meeting({ m, tab }: { m: MeetingDoc; tab: unknown }) {
  const id = String(m._id), user = await requireLiveUser(id).catch((err: unknown) => { if (err instanceof AuthError) return null; throw err; });
  if (!user) redirect(meetPath(m.code));
  const canTeach = runsMeeting(m, user), state = await liveState(id, user.id, canTeach);
  if (!state.live || !(canTeach || state.joined)) redirect(meetPath(m.code));
  const livekitReady = state.direct || livekitConfigured();
  // The AI's drafts are for teachers, here as in a class.
  return <LiveRoom classId={id} className={m.title} meet={{ code: m.code, guest: Boolean(user.guest) }} me={user.id} initial={plain(state) as LiveState} canTeach={canTeach} hasAi={aiConfigured() && (user.role === "teacher" || user.role === "admin")} livekitReady={livekitReady} tab={firstTab(tab, livekitReady)} />;
}
