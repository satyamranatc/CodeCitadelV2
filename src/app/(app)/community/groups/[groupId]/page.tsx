import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JoinToPost } from "@/components/class-forms";
import { Feed } from "@/components/community";
import { GroupMembers, JoinGroup, ManageGroup } from "@/components/groups";
import Link from "@/components/link";
import { Empty, PageHeader } from "@/components/ui";
import { isStaff } from "@/lib/session";
import { feed, openCommunity } from "@/server/community";
import { groupFor, groupMembers } from "@/server/groups";
import { needsClass } from "@/server/once";
export const metadata: Metadata = { title: "Group" };

export default async function Group({ params }: PageProps<"/community/groups/[groupId]">) {
  const user = await openCommunity(), { groupId } = await params;
  const [group, members, first, noClass] = await Promise.all([groupFor(groupId, user), groupMembers(groupId, user), feed(user, { group: groupId }), needsClass(user)]);
  if (!group) notFound();
  return (
    <><p className="mb-3"><Link href="/community/groups" className="tap font-medium text-brand-strong hover:underline">Groups</Link></p>
      <PageHeader title={group.name} lead={group.about || undefined}>{group.canManage && <ManageGroup group={group} />}<JoinGroup key={String(group.joined)} group={group} /></PageHeader>
      <GroupMembers groupId={group.id} count={group.members} members={members} />
      {noClass && group.joined && <JoinToPost className="mb-4" />}
      <Feed key={`${group.id}${group.joined}`} first={first} query={{ group: group.id }} name={user.name} photo={user.photo} role={user.role} canPost={!noClass && (group.joined || isStaff(user))} empty={<Empty title="Nothing here yet">{noClass ? "Posts in this group will show up here." : group.joined ? "Share what you are working on to start it off." : "Join the group to post in it."}</Empty>} /></>
  );
}
