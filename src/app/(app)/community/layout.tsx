import { Bell, ShieldCheck, Users } from "@/components/icons";
import { AddBio, ClosedForExam, FollowButton, InviteButton } from "@/components/community";
import Link from "@/components/link";
import { Avatar, cx, Empty, Panel } from "@/components/ui";
import { isStaff } from "@/lib/session";
import { around, isRemovedFromCommunity, openCommunity } from "@/server/community";

/** Aethria reads and answers after the page has had its reply, and needs longer than a page load. */
export const maxDuration = 60;
export default async function CommunityLayout({ children }: LayoutProps<"/community">) {
  const user = await openCommunity();
  if (!user) return <ClosedForExam />;
  if (await isRemovedFromCommunity(user)) return <Empty title="Removed from Community">A teacher has removed your access to the community. Talk to your teacher if you think this is a mistake.</Empty>;
  const { tags, people, news, bio } = await around(user);
  const quick = "flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium text-muted transition-colors hover:bg-sunken hover:text-ink";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="mx-auto w-full max-w-xl">{children}</div>
      <aside className="space-y-5 lg:sticky lg:top-9 max-lg:mx-auto max-lg:w-full max-lg:max-w-xl">
        <Panel className="p-2 max-lg:hidden"><Link href="/community/activity" className={quick}><span className="relative"><Bell className="size-5" aria-hidden />{news && <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-surface bg-danger" role="img" aria-label="new" />}</span>Activity</Link><Link href="/community/groups" className={quick}><Users className="size-5" aria-hidden />Groups</Link><InviteButton className="w-full" />{isStaff(user) && <Link href="/community/reports" className={quick}><ShieldCheck className="size-5" aria-hidden />Reported posts</Link>}</Panel>
        {!bio && <AddBio />}
        {tags.length > 0 && <Panel className="p-5"><h2 className="mb-3 text-base!">Popular topics</h2><ul className="flex flex-wrap gap-2">{tags.map((t) => <li key={t.tag}><Link href={`/community?tag=${encodeURIComponent(t.tag)}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-sunken px-3 font-medium transition-colors hover:bg-brand-soft hover:text-brand-strong">#{t.tag}<span className="num text-sm text-muted">{t.count}</span></Link></li>)}</ul></Panel>}
        {people.length > 0 && <Panel className="p-5"><h2 className="mb-3 text-base!">People to follow</h2><ul className="space-y-3">{people.map((p) => <li key={p.id} className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} className="size-10 text-sm" /><Link href={`/community/people/${p.id}`} className="min-w-0 flex-1 leading-snug"><span className="block truncate font-medium hover:underline">{p.name}</span><span className={cx("line-clamp-2 block text-sm text-muted", !p.bio && "capitalize")}>{p.bio || (p.role === "admin" ? "Office" : p.role)}</span></Link><FollowButton id={p.id} on={false} quiet /></li>)}</ul></Panel>}
      </aside>
    </div>
  );
}
