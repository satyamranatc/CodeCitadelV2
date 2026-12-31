import type { Metadata } from "next";
import { ChevronRight } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Seen } from "@/components/community";
import { Emojis } from "@/components/community-emoji";
import { Avatar, cx, Empty, List, PageHeader } from "@/components/ui";
import { fmtAgo } from "@/lib/format";
import { activity, openCommunity } from "@/server/community";
export const metadata: Metadata = { title: "Activity" };
const DID = {
  like: "liked your post",
  reply: "replied to your post",
  follow: "started following you",
  repost: "reposted your post",
  react: "reacted to your comment",
  mention: "mentioned you",
  praise: "gave you a class shoutout",
  praise_like: "liked your class shoutout",
  praise_cheer: "praised your class shoutout",
};
const IS_PRAISE = (kind: string) => kind === "praise" || kind === "praise_like" || kind === "praise_cheer";
export default async function Activity() {
  const user = await openCommunity();
  const rows = await activity(user);
  return (
    <><PageHeader title="Activity" art={<RoadArt name="network" />} /><Seen />
      {rows.length ? <List>{rows.map((r) => {
        const profileHref = `/community/people/${r.from.id}`;
        const rowHref = r.kind === "follow" ? profileHref : IS_PRAISE(r.kind) ? (r.post ? `/classes/${r.post}` : "/dashboard") : `/community/${r.post}`;
        const action = r.kind === "reply" && !r.mine ? "answered you" : DID[r.kind];
        const quoted = r.kind === "reply" || r.kind === "mention" || r.kind === "praise_cheer";
        return (
          <li key={r.id} className="group relative border-t border-line transition-colors first:border-0 hover:bg-sunken">
            <Link href={rowHref} aria-label={`${r.from.name} ${action}`} className="absolute inset-0 z-0" />
            <div className="pointer-events-none relative flex min-h-18 items-center gap-4 px-4 py-3 sm:px-5">
              <Link href={profileHref} aria-label={`${r.from.name}'s profile`} className="pointer-events-auto relative z-10 shrink-0 rounded-full transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                <Avatar name={r.from.name} photo={r.from.photo} className="size-11 text-base" />
              </Link>
              <span className="min-w-0 flex-1">
                <span className="block font-medium break-words">
                  <Link href={profileHref} className="pointer-events-auto relative z-10 font-semibold hover:text-brand-strong hover:underline">{r.from.name}</Link>{" "}
                  <span className="font-normal">{action}</span>
                </span>
                {r.text && <span className="block text-sm text-muted"><span className={quoted ? "line-clamp-2" : "line-clamp-1"}>{quoted ? <>&ldquo;<Emojis text={r.text} />&rdquo;</> : <Emojis text={r.text} />}</span></span>}
              </span>
              <span className="shrink-0 text-right"><span className={cx("text-sm", r.isNew ? "font-semibold text-brand-strong" : "text-muted")}>{fmtAgo(r.at)}</span></span>
              <ChevronRight aria-hidden className="size-4.5 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand max-sm:hidden" />
            </div>
          </li>
        );
      })}</List>
        : <Empty title="All quiet">Likes, replies, mentions, class shoutouts and new followers will show up here.</Empty>}</>
  );
}
