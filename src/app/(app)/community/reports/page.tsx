import type { Metadata } from "next";
import { CheckOld, ReviewButtons } from "@/components/community";
import Link from "@/components/link";
import { Avatar, Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { plural } from "@/lib/format";
import { reported, openCommunity } from "@/server/community";
export const metadata: Metadata = { title: "Reported posts" };
export default async function Reports() {
  const user = await openCommunity("teacher", "admin");
  if (!user) return null;
  const { posts, replies } = await reported(user), rows = [...posts.map((p) => ({ ...p, what: "post" as const, post: p.id })), ...replies.map((r) => ({ ...r, what: "reply" as const, code: "", image: null }))].sort((a, b) => b.reports - a.reports);
  return (
    <><PageHeader title="Reported posts" lead="Read each one, then keep it or delete it. To stop someone posting, open their profile.">{user.role === "admin" && <CheckOld />}</PageHeader>
      {rows.length ? <ul className="space-y-4">{rows.map((r) => <li key={r.id}><Panel className="p-5"><div className="flex items-center gap-3"><Avatar name={r.author.name} photo={r.author.photo} /><Link href={`/community/people/${r.author.id}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">{r.author.name}</Link><Badge tone="warn">{plural(r.reports, "report")}</Badge></div><p className="prose-text mt-3">{r.text || (r.image ? "A photo" : "Code")}</p>{r.code && <pre className="code-block mt-3 max-h-60">{r.code}</pre>}<div className="mt-4 flex flex-wrap items-center justify-between gap-3"><Link href={`/community/${r.post}`} className="font-medium text-brand-strong hover:underline">Open the {r.what === "post" ? "post" : "conversation"}</Link><ReviewButtons id={r.id} what={r.what} /></div></Panel></li>)}</ul>
        : <Empty title="Nothing to review">When someone reports a post or reply, it waits here for you.</Empty>}</>
  );
}
