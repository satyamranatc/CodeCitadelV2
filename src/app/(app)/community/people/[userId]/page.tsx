import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditBio, Feed, FollowButton, PauseButton, RemoveMemberButton } from "@/components/community";
import { Link2, MessageCircle } from "@/components/icons";
import { BlockButton } from "@/components/messenger";
import { PhotoPicker } from "@/components/office-forms";
import { Avatar, Badge, Empty, LinkButton } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { feed, profile, openCommunity } from "@/server/community";
export const metadata: Metadata = { title: "Profile" };
export default async function ProfilePage({ params }: PageProps<"/community/people/[userId]">) {
  const user = await openCommunity(), { userId } = await params;
  if (!user) return null;
  const p = await profile(userId, user);
  if (!p) notFound();
  const first = await feed(user, { by: p.id });
  return (
    <>
      <header className="mb-7">
        <div className="flex items-center gap-6 sm:gap-10">
          <span className="shrink-0 rounded-full bg-brand p-[3px]"><span className="block rounded-full border-4 border-bg"><Avatar name={p.name} photo={p.photo} className="size-20 text-2xl sm:size-28 sm:text-4xl" /></span></span>
          <dl className="num flex flex-1 justify-around text-center">{([["posts", p.posts], ["followers", p.followers], ["following", p.following]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-muted">{v === 1 ? k.replace(/s$/, "") : k}</dt><dd className="text-2xl font-semibold">{v}</dd></div>)}</dl>
        </div>
        <h1 className="mt-5 flex flex-wrap items-center gap-2.5 text-xl break-words">{p.name}{p.role !== "student" && <Badge tone="brand">{p.role === "admin" ? "Office" : "Teacher"}</Badge>}</h1>
        {p.bio ? <p className="prose-text mt-1">{p.bio}</p> : p.isMe && <p className="mt-1 text-muted">You have no bio yet. Tell people what you’re learning.</p>}{p.link && <a href={p.link} target="_blank" rel="noopener noreferrer nofollow ugc" className="mt-1 inline-flex min-h-8 max-w-full items-center gap-1.5 font-medium text-brand-strong hover:underline"><Link2 aria-hidden className="size-4 shrink-0" /><span className="truncate">{p.link.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span></a>}<p className="mt-1 text-sm text-muted">Joined {fmtDate(p.since)}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">{p.isMe ? <><EditBio key={p.bio + p.link} bio={p.bio} link={p.link} cta={p.bio ? "Edit your bio" : "Add your bio"} /><PhotoPicker name={p.name} photo={p.photo} size="sm" /></> : p.blocked ? <><p className="text-muted">You blocked {p.name.split(" ")[0]}.</p><BlockButton id={p.id} name={p.name} on /></> : <><FollowButton id={p.id} on={p.isFollowed} /><LinkButton href={`/messages/${p.id}`} variant="secondary"><MessageCircle aria-hidden />Message</LinkButton><BlockButton id={p.id} name={p.name} on={false} /></>}</div>
      </header>
      {(p.canModerate || p.canRemove) && <div className="mb-5 flex flex-wrap items-center gap-3">{p.canModerate && <PauseButton key={String(p.paused)} p={p} />}{p.canRemove && <RemoveMemberButton key={String(p.removed)} p={p} />}{p.removed ? <p className="text-danger">Removed from the community.</p> : p.paused ? <p className="text-warn">Posting is paused for this person.</p> : null}</div>}
      <Feed key={p.id} grid first={first} query={{ by: p.id }} empty={<Empty title="No posts yet">{p.isMe ? "Your posts will collect here." : `${p.name.split(" ")[0]} hasn't posted anything.`}</Empty>} />
    </>
  );
}
