import type { Metadata } from "next";
import { MeetingList, NewMeeting } from "@/components/meetings";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, PageHeader } from "@/components/ui";
import { livekitConfigured } from "@/lib/livekit";
import { requirePageUser } from "@/lib/session";
import { teacherOptions } from "@/server/classes";
import { isOver, listMeetings, meetingTime } from "@/server/meetings";

export const metadata: Metadata = { title: "Meetings" };

/** Live classes that belong to no classroom. A teacher sees their own, management everybody's. */
export default async function Meetings() {
  const user = await requirePageUser("teacher", "management", "admin"), teacher = user.role === "teacher";
  const [all, teachers] = await Promise.all([listMeetings(user), teacher ? null : teacherOptions()]);
  // Management may run one themselves, so they are in the list too.
  const hosts = teachers && [{ id: user.id, name: "I run it myself" }, ...teachers.filter((t) => t.id !== user.id)], form = { hosts, me: user.id, canBeLarge: livekitConfigured() };
  return (
    <>
      <PageHeader title="Meetings" art={<RoadArt name="bubble" />} lead="A live class for anybody, without a classroom. Its link always stays the same."><NewMeeting {...form} /></PageHeader>
      {all.length ? <MeetingList {...form} meetings={all.map((m) => ({ ...m, when: m.at ? meetingTime(m.at) : "", over: Boolean(m.at && isOver(m.at)) }))} /> : <Empty title="No meetings yet">Make one for a demo class, a doubt session or parents. You get a link to share with anybody, and they join with only their name. No attendance is taken.</Empty>}
    </>
  );
}
