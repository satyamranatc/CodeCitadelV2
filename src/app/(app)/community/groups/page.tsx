import type { Metadata } from "next";
import { GroupRow, NewGroup } from "@/components/groups";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, PageHeader, Panel, Section } from "@/components/ui";
import { openCommunity } from "@/server/community";
import { groupsFor } from "@/server/groups";
import { needsClass } from "@/server/once";
export const metadata: Metadata = { title: "Groups" };

export default async function Groups() {
  const user = await openCommunity();
  const [all, noClass] = await Promise.all([groupsFor(user), needsClass(user)]), mine = all.filter((g) => g.joined), rest = all.filter((g) => !g.joined);
  return (
    <><p className="mb-3"><Link href="/community" className="tap font-medium text-brand-strong hover:underline">Community</Link></p>
      <PageHeader title="Groups" art={<RoadArt name="network" />} lead="Learn and build with people who are on the same thing.">{!noClass && <NewGroup />}</PageHeader>
      {!all.length && <Empty title="No groups yet">{noClass ? "Groups for things like React or DSA will show up here." : "Create the first one, such as React beginners or DSA in Java."}</Empty>}
      <div className="space-y-10">{[["Your groups", mine], ["Find a group", rest]].map(([title, list]) => (list as typeof all).length > 0 && <Section key={title as string} title={title as string}><Panel><ul className="divide-y divide-line">{(list as typeof all).map((g) => <GroupRow key={`${g.id}${g.joined}`} group={g} />)}</ul></Panel></Section>)}</div></>
  );
}
