import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Messages } from "@/app/(app)/messages/messages";
import { AvatarZoom } from "@/components/avatar-zoom";
import { EditBio, Feed, FollowButton, FollowStat, PauseButton, RemoveMemberButton } from "@/components/community";
import { MessageCircle } from "@/components/icons";
import { BlockButton } from "@/components/messenger";
import { PhotoPicker } from "@/components/office-forms";
import { SocialLinksBar } from "@/components/social-links";
import { Badge, Choices, Empty, LinkButton } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { roleLabel } from "@/lib/rbac";
import { feed, profile, openCommunity } from "@/server/community";
import { unreadChats } from "@/server/messages";
export const metadata: Metadata = { title: "Profile" };
export default async function ProfilePage({ params, searchParams }: PageProps<"/community/people/[userId]">) {
  const user = await openCommunity(), { userId } = await params, sp = await searchParams;
  if (!user) return null;
  const p = await profile(userId, user);
  if (!p) notFound();
  const isTesterProfile = p.role === "tester" || user.role === "tester";
  const showMessages = !p.blocked && !isTesterProfile && sp.tab === "messages";
  const withId = typeof sp.with === "string" ? sp.with : undefined;
  const [first, unread] = await Promise.all([
    showMessages ? null : feed(user, { by: p.id }),
    p.isMe ? unreadChats(user) : Promise.resolve(0),
  ]);
  const base = `/community/people/${p.id}`;
  return (
    <>
      <header className="mb-7">
        <div className="flex items-center gap-6 sm:gap-10">
          <AvatarZoom name={p.name} photo={p.photo} className="size-20 text-2xl sm:size-28 sm:text-4xl" ringClassName="block rounded-full bg-brand p-[3px] [&>span]:border-4 [&>span]:border-bg" />
          <dl className="num flex flex-1 items-center justify-around text-center">
            <div className="flex flex-col-reverse"><dt className="text-muted">{p.posts === 1 ? "post" : "posts"}</dt><dd className="text-2xl font-semibold">{p.posts}</dd></div>
            {p.role === "student" && !p.blocked ? (
              <>
                <FollowStat userId={p.id} kind="followers" count={p.followers} />
                <FollowStat userId={p.id} kind="following" count={p.following} />
              </>
            ) : (
              <>
                <div className="flex flex-col-reverse"><dt className="text-muted">{p.followers === 1 ? "follower" : "followers"}</dt><dd className="text-2xl font-semibold">{p.followers}</dd></div>
                <div className="flex flex-col-reverse"><dt className="text-muted">following</dt><dd className="text-2xl font-semibold">{p.following}</dd></div>
              </>
            )}
          </dl>
        </div>
        <h1 className="mt-5 flex flex-wrap items-center gap-2.5 text-xl break-words">{p.name}{p.role !== "student" && <Badge tone="brand">{roleLabel(p.role)}</Badge>}</h1>
        {p.bio ? <p className="prose-text mt-1">{p.bio}</p> : p.isMe && <p className="mt-1 text-muted">You have no bio yet. Tell people what you’re learning.</p>}
        <SocialLinksBar socials={p.socials} link={p.link} />
        <p className="mt-1.5 text-sm text-muted">Joined {fmtDate(p.since)}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">{p.isMe ? <><EditBio key={p.bio + p.link + JSON.stringify(p.socials)} bio={p.bio} link={p.link} socials={p.socials} cta={p.bio ? "Edit your bio" : "Add your bio"} /><PhotoPicker name={p.name} photo={p.photo} size="sm" /></> : p.blocked ? <><p className="text-muted">You blocked {p.name.split(" ")[0]}.</p><BlockButton id={p.id} name={p.name} on /></> : isTesterProfile ? <p className="text-sm text-muted">Testing account · Follow and messaging are disabled.</p> : <><FollowButton id={p.id} on={p.isFollowed} /><LinkButton href={`${base}?tab=messages`} variant="secondary"><MessageCircle aria-hidden />Message</LinkButton><BlockButton id={p.id} name={p.name} on={false} /></>}</div>
      </header>
      {(p.canModerate || p.canRemove) && <div className="mb-5 flex flex-wrap items-center gap-3">{p.canModerate && <PauseButton key={String(p.paused)} p={p} />}{p.canRemove && <RemoveMemberButton key={String(p.removed)} p={p} />}{p.removed ? <p className="text-danger">Removed from the community.</p> : p.paused ? <p className="text-warn">Posting is paused for this person.</p> : null}</div>}
      {!p.blocked && !isTesterProfile && (
        <div className="mb-6">
          <Choices
            label="Profile sections"
            items={[
              { href: base, label: "Posts", on: !showMessages },
              {
                href: `${base}?tab=messages`,
                label: p.isMe ? (unread > 0 ? `Messages (${unread})` : "Messages") : "Message",
                on: showMessages,
              },
            ]}
          />
        </div>
      )}
      {showMessages ? (
        <Messages with={p.isMe ? withId : p.id} />
      ) : (
        <Feed key={p.id} grid first={first!} query={{ by: p.id }} empty={<Empty title="No posts yet">{p.isMe ? "Your posts will collect here." : `${p.name.split(" ")[0]} hasn't posted anything.`}</Empty>} />
      )}
    </>
  );
}
