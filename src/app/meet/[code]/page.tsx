import type { Metadata } from "next";
import { Gate } from "@/components/gate";
import { MeetingDoor } from "@/components/meeting-door";
import { LinkButton } from "@/components/ui";
import { getUser } from "@/lib/session";
import { guestIn, runsMeeting, type LiveUser } from "@/server/meeting-door";
import { isOver, meetingBy, meetingLive, meetingTime, meetingUrl } from "@/server/meetings";
import { facesOf } from "@/server/once";

/** What WhatsApp shows under the link. Google never lists it. */
export async function generateMetadata({ params }: PageProps<"/meet/[code]">): Promise<Metadata> {
  const m = await meetingBy((await params).code), robots = { index: false, follow: false };
  if (!m) return { title: "Meeting", robots };
  const when = m.at && !isOver(m.at) ? `${meetingTime(m.at)}. ` : "", about = `${when}Open the link, write your name and join. You need no account.`;
  return { title: m.title, description: about, robots, openGraph: { title: m.title, description: about } };
}

/** Where a meeting's link leads. It lives outside the app, because whoever comes here may have no account and need none. */
export default async function Meet({ params }: PageProps<"/meet/[code]">) {
  const { code } = await params, [m, user] = await Promise.all([meetingBy(code), getUser()]), me = user?.role && user.approved ? (user as LiveUser) : null;
  if (!m) return <Gate title="This meeting is no longer there"><p className="mt-3 text-muted">It was deleted, or a letter is missing from the link. Ask the person who sent it to you for a new one.</p><LinkButton href={me ? "/dashboard" : "/"} variant="secondary" className="mt-8 self-start">Go to CodeCitadel</LinkButton></Gate>;
  const id = String(m._id), [live, faces, guest] = await Promise.all([meetingLive(id), facesOf([m.teacherId]), me ? null : guestIn(id)]), host = faces.get(String(m.teacherId))?.name ?? "The Prime Step";
  return (
    <Gate title={m.title}>
      <p className="mt-3 text-muted">{m.at && !isOver(m.at) ? `${meetingTime(m.at)}, with ${host}` : `A live meeting with ${host}`}</p>
      <MeetingDoor code={m.code} id={id} url={meetingUrl(m.code)} host={host} live={live} runs={Boolean(me && runsMeeting(m, me))} me={me?.name ?? ""} guest={guest?.name ?? ""} />
    </Gate>
  );
}
