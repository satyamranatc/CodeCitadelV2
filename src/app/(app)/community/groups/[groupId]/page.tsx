import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Feed } from "@/components/community";
import { GroupMembers, JoinGroup, ManageGroup } from "@/components/groups";
import Link from "@/components/link";
import { Empty, PageHeader } from "@/components/ui";
import { isStaff } from "@/lib/session";
import { feed, openCommunity } from "@/server/community";
import { groupFor, groupMembers } from "@/server/groups";
export const metadata: Metadata = { title: "Group" };

export default async function Group({ params }: PageProps<"/community/groups/[groupId]">) {
  const user = await openCommunity(), { groupId } = await params;
  if (!user) return null;
  const [group, members, first] = await Promise.all([groupFor(groupId, user), groupMembers(groupId, user), feed(user, { group: groupId })]);
  if (!group) notFound();
  return (
    <><p className="mb-3"><Link href="/community/groups" className="font-medium text-brand-strong hover:underline">Groups</Link></p>
      <PageHeader title={group.name} lead={group.about || undefined}>{group.canManage && <ManageGroup group={group} />}<JoinGroup key={String(group.joined)} group={group} /></PageHeader>
      <GroupMembers groupId={group.id} count={group.members} members={members} />
      <Feed key={`${group.id}${group.joined}`} first={first} query={{ group: group.id }} name={user.name} photo={user.photo} role={user.role} canPost={group.joined || isStaff(user)} empty={<Empty title="Nothing here yet">{group.joined ? "Share what you are working on to start it off." : "Join the group to post in it."}</Empty>} /></>
  );
}
