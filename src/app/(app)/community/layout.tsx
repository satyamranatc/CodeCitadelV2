import { Bell, ShieldCheck, Users } from "@/components/icons";
import { AddBio, FollowButton, InviteButton } from "@/components/community";
import { Emojis } from "@/components/community-emoji";
import Link from "@/components/link";
import { Winners } from "@/components/winners";
import { Avatar, Empty, Panel } from "@/components/ui";
import { roleLabel } from "@/lib/rbac";
import { isStaff } from "@/lib/session";
import { winners } from "@/server/leaderboard";
import { around, mayReview, isRemovedFromCommunity, openCommunity } from "@/server/community";

export default async function CommunityLayout({ children }: LayoutProps<"/community">) {
  const user = await openCommunity();
  if (await isRemovedFromCommunity(user)) return <Empty title="Removed from Community">A teacher has removed your access to the community. Talk to your teacher if you think this is a mistake.</Empty>;
  const [{ tags, people, news, bio }, best] = await Promise.all([around(user), winners().catch((e) => { console.error("[winners]", e); return { month: true, list: [] }; })]);
  const quick = "flex min-h-16 min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-1 rounded-xl text-sm font-medium text-muted transition-colors hover:bg-sunken hover:text-ink";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="mx-auto w-full max-w-xl">{children}</div>
      {/* It stays beside the posts and scrolls on its own when it is taller than the screen. It reaches from edge to edge of the screen, so nothing is cut off in the middle of it. */}
      <aside className="space-y-4 [scrollbar-width:none] lg:sticky lg:top-0 lg:-mx-2 lg:-my-9 lg:max-h-dvh lg:overflow-y-auto lg:px-2 lg:py-9 max-lg:mx-auto max-lg:w-full max-lg:max-w-xl">
        <Panel className="flex gap-1 p-1.5 max-lg:hidden"><Link href="/community/activity" className={quick}><span className="relative"><Bell className="size-5" aria-hidden />{news && <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-surface bg-danger" role="img" aria-label="new" />}</span>Activity</Link><Link href="/community/groups" className={quick}><Users className="size-5" aria-hidden />Groups</Link><InviteButton className={quick} />{mayReview(user) && <Link href="/community/reports" title="Reported posts" className={quick}><ShieldCheck className="size-5" aria-hidden />Reports</Link>}</Panel>
        <div className="max-lg:hidden empty:hidden"><Winners {...best} me={user.id} /></div>
        {!bio && <AddBio staff={isStaff(user)} />}
        {tags.length > 0 && <Panel className="p-4"><h2 className="mb-3 text-base!">Popular topics</h2><ul className="flex flex-wrap gap-1.5">{tags.map((t) => <li key={t.tag}><Link href={`/community?tag=${encodeURIComponent(t.tag)}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-sunken px-3 text-sm font-medium transition-colors hover:bg-brand-soft hover:text-brand-strong lg:min-h-8 lg:px-2.5">#{t.tag}<span className="num text-xs text-muted">{t.count}</span></Link></li>)}</ul></Panel>}
        {people.length > 0 && <Panel className="p-4"><h2 className="mb-3 text-base!">People to follow</h2><ul className="space-y-3">{people.slice(0, 3).map((p) => <li key={p.id} className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} className="size-10 shrink-0 text-sm" /><Link href={`/community/people/${p.id}`} className="min-w-0 flex-1 leading-snug"><span className="block truncate font-medium hover:underline">{p.name}</span><span className="block truncate text-sm text-muted" title={p.bio || undefined}><Emojis text={p.bio || roleLabel(p.role)} /></span></Link><FollowButton id={p.id} on={false} quiet withMessage /></li>)}</ul></Panel>}
      </aside>
    </div>
  );
}
