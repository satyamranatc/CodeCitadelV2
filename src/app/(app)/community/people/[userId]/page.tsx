import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditBio, Feed, FollowButton, PauseButton } from "@/components/community";
import { Cover } from "@/components/cover";
import { Avatar, Empty } from "@/components/ui";
import { fmtDate, plural } from "@/lib/format";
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
      <Cover id={p.id} className="mb-5 rounded-3xl p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4"><span className="rounded-full bg-white p-1"><span className="block rounded-full [--ink:#0f172a] [--surface:#fff]"><Avatar name={p.name} className="size-20 text-2xl" /></span></span>{p.isMe ? <EditBio bio={p.bio} /> : <FollowButton id={p.id} on={p.isFollowed} light />}</div>
        <h1 className="mt-4 text-[1.75rem] break-words">{p.name}</h1><p>{p.role === "admin" ? "The Prime Step office" : p.role === "teacher" ? "Teacher" : "Student"}, joined {fmtDate(p.since)}</p>
        {p.bio && <p className="prose-text mt-3 text-lg">{p.bio}</p>}
        <p className="num mt-5 flex flex-wrap gap-x-6 gap-y-1">{[plural(p.posts, "post"), plural(p.followers, "follower"), `${p.following} following`].map((x) => <span key={x}><strong className="text-lg font-semibold">{x.split(" ")[0]}</strong> {x.split(" ")[1]}</span>)}</p>
      </Cover>
      {p.canModerate && <div className="mb-5 flex flex-wrap items-center gap-3"><PauseButton key={String(p.paused)} p={p} />{p.paused && <p className="text-warn">Posting is paused for this person.</p>}</div>}
      <Feed key={p.id} first={first} query={{ by: p.id }} empty={<Empty title="No posts yet">{p.isMe ? "Your posts will collect here." : `${p.name.split(" ")[0]} hasn't posted anything.`}</Empty>} />
    </>
  );
}
