import { Bell } from "@/components/icons";
import type { Metadata } from "next";
import { Feed, PeopleRow } from "@/components/community";
import Link from "@/components/link";
import { cx, Empty, PageHeader } from "@/components/ui";
import { around, feed, openCommunity, recentAuthors } from "@/server/community";
export const metadata: Metadata = { title: "Community" };
const TABS = [["all", "Everyone"], ["following", "Following"], ["photos", "Photos"], ["saved", "Saved"]] as const;
const EMPTY = { all: ["Start the conversation", "Share something you built, a doubt you solved or a photo from class."], following: ["Nothing here yet", "Follow a few people and their posts will show up here."], photos: ["No photos yet", "Be the first to share one."], saved: ["Nothing saved yet", "Save a post to find it here later. Only you can see this list."] };

export default async function Community({ searchParams }: PageProps<"/community">) {
  const user = await openCommunity(), sp = await searchParams;
  if (!user) return null;
  const tag = typeof sp.tag === "string" ? sp.tag.slice(0, 30) : "", tab = TABS.find(([t]) => t === sp.tab)?.[0] ?? "all";
  const query: Record<string, string> = tag ? { tag } : { tab }, [first, { people }] = await Promise.all([feed(user, query), around(user)]), today = recentAuthors(first);
  return (
    <div className="max-sm:[&>header]:flex-nowrap max-sm:[&>header]:items-start">
      <PageHeader title={tag ? `#${tag}` : "Community"} ><Link href="/community/activity" aria-label="Activity" className="grid size-11 place-items-center rounded-full border border-line bg-surface lg:hidden"><Bell className="size-5" /></Link></PageHeader>
      {tag ? <p className="-mt-4 mb-5"><Link href="/community" className="font-medium text-brand-strong hover:underline">See all posts</Link></p>
        : <><PeopleRow me={{ id: user.id, name: user.name, photo: user.photo }} today={tab === "all" ? today : []} others={people} /><nav aria-label="Posts to show" className="mb-5 flex border-b border-line">{TABS.map(([t, label]) => <Link key={t} href={t === "all" ? "/community" : `/community?tab=${t}`} aria-current={t === tab ? "page" : undefined} className={cx("-mb-px flex min-h-11 flex-1 items-center justify-center border-b-2 font-medium whitespace-nowrap transition-colors", t === tab ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}>{label}</Link>)}</nav></>}
      <Feed key={tag || tab} first={first} query={query} name={user.name} photo={user.photo} canPost={!tag && tab !== "saved"} grid={tab === "photos" || tab === "saved"} empty={<Empty title={tag ? "No posts about this yet" : EMPTY[tab][0]!}>{tag ? `Use #${tag} in a post and it will show up here.` : EMPTY[tab][1]}</Empty>} />
    </div>
  );
}
