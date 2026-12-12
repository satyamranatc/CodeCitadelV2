import { Bell } from "@/components/icons";
import type { Metadata } from "next";
import { Feed } from "@/components/community";
import Link from "@/components/link";
import { cx, Empty, PageHeader } from "@/components/ui";
import { feed, openCommunity } from "@/server/community";
export const metadata: Metadata = { title: "Community" };
const TABS = [["all", "Everyone"], ["following", "Following"], ["photos", "Photos"], ["saved", "Saved"]] as const;
const EMPTY = { all: ["Start the conversation", "Share something you built, a doubt you solved or a photo from class."], following: ["Nothing here yet", "Follow a few people and their posts will show up here."], photos: ["No photos yet", "Be the first to share one."], saved: ["Nothing saved yet", "Save a post to find it here later. Only you can see this list."] };

export default async function Community({ searchParams }: PageProps<"/community">) {
  const user = await openCommunity(), sp = await searchParams;
  if (!user) return null;
  const tag = typeof sp.tag === "string" ? sp.tag.slice(0, 30) : "", tab = TABS.find(([t]) => t === sp.tab)?.[0] ?? "all";
  const query: Record<string, string> = tag ? { tag } : { tab }, first = await feed(user, query);
  return (
    <div className="max-sm:[&>header]:flex-nowrap max-sm:[&>header]:items-start">
      <PageHeader title={tag ? `#${tag}` : "Community"} lead={tag ? undefined : "Learn together. Share your work, ask, and help each other."}><Link href="/community/activity" aria-label="Activity" className="grid size-11 place-items-center rounded-full border border-line bg-surface lg:hidden"><Bell className="size-5" /></Link></PageHeader>
      {tag ? <p className="-mt-4 mb-5"><Link href="/community" className="font-medium text-brand-strong hover:underline">See all posts</Link></p>
        : <nav aria-label="Posts to show" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">{TABS.map(([t, label]) => <Link key={t} href={t === "all" ? "/community" : `/community?tab=${t}`} aria-current={t === tab ? "page" : undefined} className={cx("inline-flex min-h-10 items-center rounded-full border px-4 font-medium whitespace-nowrap transition-colors", t === tab ? "border-brand bg-brand text-on-brand" : "border-line bg-surface text-muted hover:border-brand hover:text-ink")}>{label}</Link>)}</nav>}
      <Feed key={tag || tab} first={first} query={query} name={user.name} canPost={!tag && tab !== "saved"} empty={<Empty title={tag ? "No posts about this yet" : EMPTY[tab][0]!}>{tag ? `Use #${tag} in a post and it will show up here.` : EMPTY[tab][1]}</Empty>} />
    </div>
  );
}
