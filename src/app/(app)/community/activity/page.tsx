import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { Seen } from "@/components/community";
import { Avatar, cx, Empty, List, PageHeader, Row } from "@/components/ui";
import { fmtAgo } from "@/lib/format";
import { activity, openCommunity } from "@/server/community";
export const metadata: Metadata = { title: "Activity" };
const DID = { like: "liked your post", reply: "replied to your post", follow: "started following you", repost: "reposted your post", react: "reacted to your comment", mention: "mentioned you" };
export default async function Activity() {
  const user = await openCommunity();
  if (!user) return null;
  const rows = await activity(user);
  return (
    <><PageHeader title="Activity" art={<RoadArt name="network" />} /><Seen />
      {rows.length ? <List>{rows.map((r) => <Row key={r.id} href={r.kind === "follow" ? `/community/people/${r.from.id}` : `/community/${r.post}`} lead={<Avatar name={r.from.name} photo={r.from.photo} className="size-11 text-base" />} title={<><strong className="font-semibold">{r.from.name}</strong> <span className="font-normal">{r.kind === "reply" && !r.mine ? "answered you" : DID[r.kind]}</span></>} sub={r.text && <span className={r.kind === "reply" || r.kind === "mention" ? "line-clamp-2" : "line-clamp-1"}>{r.kind === "reply" || r.kind === "mention" ? <>&ldquo;{r.text}&rdquo;</> : r.text}</span>} end={<span className={cx("text-sm", r.isNew ? "font-semibold text-brand-strong" : "text-muted")}>{fmtAgo(r.at)}</span>} />)}</List>
        : <Empty title="All quiet">Likes, replies, mentions and new followers will show up here.</Empty>}</>
  );
}
