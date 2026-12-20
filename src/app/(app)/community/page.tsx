import { Bell, MessageCircle, Users } from "@/components/icons";
import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import { Feed, PeopleRow, TeacherList } from "@/components/community";
import Link from "@/components/link";
import { cx, Empty, PageHeader } from "@/components/ui";
import { KIND, KINDS } from "@/lib/post-kinds";
import { allTeachers, feed, followingPeople, openCommunity } from "@/server/community";
export const metadata: Metadata = { title: "Community" };
const TABS = [["all", "Everyone"], ["teachers", "Teachers"], ["following", "Following"], ["photos", "Photos"], ["saved", "Saved"]] as const;
const EMPTY = { teachers: ["Nothing from teachers yet", "Tips, news and answers from your teachers will collect here."], all: ["Start it off", "Share something you built, a doubt you solved or what you learnt today."], following: ["Nothing here yet", "Follow a few people or groups and their posts will show up here."], photos: ["No photos yet", "Be the first to share one."], saved: ["Nothing saved yet", "Save a post to find it here later. Only you can see this list."] };

export default async function Community({ searchParams }: PageProps<"/community">) {
  const user = await openCommunity(), sp = await searchParams;
  if (!user) return null;
  const tag = typeof sp.tag === "string" ? sp.tag.slice(0, 30) : "";
  const by = typeof sp.by === "string" && isValidObjectId(sp.by) ? sp.by : "";
  const tab = TABS.find(([t]) => t === sp.tab)?.[0] ?? "all", kind = KINDS.find((k) => k === sp.kind), start = KINDS.find((k) => k === sp.write);
  const query: Record<string, string> = tag ? { tag } : by ? { by } : kind ? { kind } : { tab };
  const listed = tab === "teachers" && !tag && !by && !kind, [first, following, teachers] = await Promise.all([feed(user, query), followingPeople(user.id), listed ? allTeachers(user) : []]);
  const chosen = by ? following.find((p) => p.id === by) : null;
  return (
    <div className="max-sm:[&>header]:flex-nowrap max-sm:[&>header]:items-center max-sm:[&>header>div:last-child]:flex-nowrap">
      <PageHeader title={tag ? `#${tag}` : "Community"}><Link href="/community/groups" aria-label="Groups" className="grid size-11 place-items-center rounded-full border border-line bg-surface lg:hidden"><Users className="size-5" /></Link><Link href="/messages" aria-label="Messages" className="grid size-11 place-items-center rounded-full border border-line bg-surface lg:hidden"><MessageCircle className="size-5" /></Link><Link href="/community/activity" aria-label="Activity" className="grid size-11 place-items-center rounded-full border border-line bg-surface lg:hidden"><Bell className="size-5" /></Link></PageHeader>
      {tag ? <p className="-mt-4 mb-5"><Link href="/community" className="font-medium text-brand-strong hover:underline">See all posts</Link></p>
        : <><PeopleRow me={{ id: user.id, name: user.name, photo: user.photo }} following={following} selectedBy={by} />
          {chosen && <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-soft px-4 py-2.5 text-sm"><span>Showing posts by <strong className="font-semibold">{chosen.name}</strong></span><span className="flex items-center gap-3"><Link href={`/community/people/${chosen.id}`} className="font-medium text-brand-strong hover:underline">View profile</Link><Link href="/community" className="font-medium text-muted hover:text-ink">Show all</Link></span></div>}
          <nav aria-label="Posts to show" className="mb-5 flex overflow-x-auto border-b border-line [scrollbar-width:none]">{TABS.map(([t, label]) => <Link key={t} href={t === "all" ? "/community" : `/community?tab=${t}`} aria-current={!by && t === tab ? "page" : undefined} className={cx("flex min-h-11 flex-1 shrink-0 items-center justify-center px-2 border-b-2 font-medium whitespace-nowrap transition-colors", !by && t === tab ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}>{label}</Link>)}</nav>
          {tab === "all" && !by && <nav aria-label="Kind of post" className="-mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">{[undefined, ...KINDS].map((k) => <Link key={k ?? "all"} href={k ? `/community?kind=${k}` : "/community"} scroll={false} aria-current={k === kind ? "true" : undefined} className={cx("inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors", k === kind ? "bg-ink text-bg" : "bg-surface text-muted hover:text-ink")}>{k ? KIND[k].many : "All"}</Link>)}</nav>}</>}
      {teachers.length > 0 && <TeacherList list={teachers} me={user.id} />}
      <Feed key={tag || by || kind || tab} start={start ?? kind} first={first} query={query} name={user.name} photo={user.photo} canPost={!tag && !by && tab !== "saved" && (tab !== "teachers" || user.role !== "student")} grid={tab === "photos" || tab === "saved"} empty={<Empty title={tag ? "No posts about this yet" : chosen ? `No posts from ${chosen.name.split(" ")[0]} yet` : kind ? `No ${KIND[kind].many.toLowerCase()} yet` : EMPTY[tab][0]!}>{tag ? `Use #${tag} in a post and it will show up here.` : chosen ? "Check back later or clear the filter to see everyone's posts." : kind ? KIND[kind].none : EMPTY[tab][1]}</Empty>} />
    </div>
  );
}
