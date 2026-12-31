import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AvatarZoom } from "@/components/avatar-zoom";
import { EditBio, EditPicksHeading, Feed, FollowButton, FollowStat, PauseButton, RemoveMemberButton } from "@/components/community";
import { Emojis } from "@/components/community-emoji";
import { MessageCircle, TrendUp } from "@/components/icons";
import { BlockButton } from "@/components/messenger";
import { PhotoPicker } from "@/components/office-forms";
import { AethriaMascot } from "@/components/aethria-mascot";
import { AETHRIA_RING, AethriaBadge, RoleBadge, roleRing } from "@/components/role-badge";
import Link from "@/components/link";
import { SocialLinksBar } from "@/components/social-links";
import { Choices, cx, Empty, LinkButton } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { PICK, PICKS } from "@/lib/picks";
import { isStaffRole } from "@/lib/rbac";
import { isStaff } from "@/lib/session";
import { feed, profile, openCommunity } from "@/server/community";
import { unreadChats } from "@/server/messages";
import { reportLink } from "@/server/report";
export const metadata: Metadata = { title: "Profile" };
export default async function ProfilePage({ params, searchParams }: PageProps<"/community/people/[userId]">) {
  const user = await openCommunity(), { userId } = await params, { tab, type: asked } = await searchParams;
  const p = await profile(userId, user);
  if (!p) notFound();
  const isTesterProfile = p.role === "tester" || user.role === "tester";
  // Only staff can recommend something, so only their profiles have the two tabs.
  const tabs = isStaffRole(p.role) && !p.ai, picks = tabs && tab === "picks", type = picks ? PICKS.find((t) => t === asked) : undefined, query: Record<string, string> = { by: p.id, ...(tabs && { tab: picks ? "picks" : "posts" }), ...(type && { type }) }, short = p.name.split(" ")[0], at = `/community/people/${p.id}`;
  const [report, first, unread] = await Promise.all([
    reportLink(p, user),
    feed(user, query),
    p.isMe && !isTesterProfile ? unreadChats(user) : Promise.resolve(0),
  ]);
  return (
    <>
      <header className="mb-7">
        <div className="flex items-center gap-6 sm:gap-10">
          <AvatarZoom name={p.name} photo={p.photo} className="size-20 text-2xl sm:size-28 sm:text-4xl" ringClassName={`block rounded-full ${p.ai ? AETHRIA_RING : roleRing(p.role)} p-[3px] [&>span]:border-4 [&>span]:border-bg`} />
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
        <h1 className="mt-5 flex flex-wrap items-center gap-2.5 text-xl"><span className="min-w-0 wrap-anywhere">{p.name}</span>{p.ai ? <AethriaBadge /> : <RoleBadge role={p.role} />}</h1>
        {p.bio ? <p className="prose-text mt-1"><Emojis text={p.bio} /></p> : p.isMe && <p className="mt-1 text-muted">You have no bio yet. {isStaff(user) ? "Tell people what you do." : "Tell people what you’re learning."}</p>}
        {p.ai && <div className="mt-3 flex justify-center rounded-3xl bg-brand-soft/60 pb-5"><AethriaMascot className="size-32" /></div>}
        <SocialLinksBar socials={p.socials} link={p.link} />
        <p className="mt-1.5 text-sm text-muted">Joined {fmtDate(p.since)}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">{report && <LinkButton href={report} variant="secondary"><TrendUp aria-hidden />Report card</LinkButton>}{p.isMe ? <>{!isTesterProfile && <LinkButton href="/messages" variant="secondary"><MessageCircle aria-hidden />{unread > 0 ? `Messages (${unread})` : "Messages"}</LinkButton>}<EditBio staff={isStaff(user)} key={p.bio + p.link + JSON.stringify(p.socials)} bio={p.bio} link={p.link} socials={p.socials} cta={p.bio ? "Edit your bio" : "Add your bio"} /><PhotoPicker name={p.name} photo={p.photo} size="sm" /></> : p.blocked ? <><p className="text-muted">You blocked {p.name.split(" ")[0]}.</p><BlockButton id={p.id} name={p.name} on /></> : isTesterProfile ? <p className="text-sm text-muted">Testing account · Follow and messaging are disabled.</p> : <><FollowButton id={p.id} on={p.isFollowed} /><LinkButton href={`/messages/${p.id}`} variant="secondary"><MessageCircle aria-hidden />Message</LinkButton><BlockButton id={p.id} name={p.name} on={false} /></>}</div>
      </header>
      {(p.canModerate || p.canRemove) && <div className="mb-5 flex flex-wrap items-center gap-3">{p.canModerate && <PauseButton key={`pause-${p.paused}`} p={p} />}{p.canRemove && <RemoveMemberButton key={`remove-${p.removed}`} p={p} />}{p.removed ? <p className="text-danger">Removed from the community.</p> : p.paused ? <p className="text-warn">Posting is paused for this person.</p> : null}</div>}
      {tabs && <div className="mb-5"><Choices label={`From ${short}`} items={[{ href: at, on: !picks, label: "Posts" }, { href: `${at}?tab=picks`, on: picks, label: "Recommendations" }]} /></div>}
      {picks && (p.picks || p.isMe) && <div className="mb-5">{p.picks && <><h2 className="text-lg">{p.picks.title}</h2>{p.picks.about && <p className="mt-1 text-muted">{p.picks.about}</p>}</>}{p.isMe && <div className={cx(p.picks && "mt-3")}><EditPicksHeading key={JSON.stringify(p.picks)} title={p.picks?.title} about={p.picks?.about} /></div>}</div>}
      {picks && <nav aria-label="Kind of recommendation" className="-mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">{[undefined, ...PICKS].map((t) => <Link key={t ?? "all"} href={`${at}?tab=picks${t ? `&type=${t}` : ""}`} scroll={false} aria-current={t === type ? "true" : undefined} className={cx("inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors", t === type ? "bg-brand-soft text-brand-strong" : "bg-surface text-muted hover:text-ink")}>{t ? PICK[t].many : "All"}</Link>)}</nav>}
      {picks ? <Feed key={`${p.id}:picks:${type ?? ""}`} recommend={p.isMe} first={first} query={query} empty={<Empty title={type ? PICK[type].none : "No recommendations yet"}>{p.isMe ? "The movies, videos, books and PDFs you recommend will collect here." : `${short} hasn’t recommended anything.`}</Empty>} />
        : <Feed key={p.id} grid first={first} query={query} empty={<Empty title="No posts yet">{p.isMe ? "Your posts will collect here." : `${short} hasn’t posted anything.`}</Empty>} />}
    </>
  );
}
