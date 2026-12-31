import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { CheckOld, CloseReport, ReviewButtons } from "@/components/community";
import { Emojis } from "@/components/community-emoji";
import Link from "@/components/link";
import { Avatar, Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { fmtDateTime, plural } from "@/lib/format";
import { reported, openCommunity, REVIEWERS } from "@/server/community";
import { reportedMessages, type PhotoView } from "@/server/messages";
export const metadata: Metadata = { title: "Reported posts" };
/** Closed at first, because what gets reported isn't always something to meet without warning. */
const Shot = ({ image }: { image: PhotoView }) => (
  <details className="mt-2"><summary className="cursor-pointer font-medium text-brand-strong">Show the photo</summary>
    {/* eslint-disable-next-line @next/next/no-img-element -- private, so the public optimiser can't be used */}
    <img src={`/api/messages/photo/${image.id}`} alt="The reported photo" width={image.width} height={image.height} loading="lazy" className="mt-2 max-h-96 w-auto rounded-xl border border-line" />
  </details>
);
export default async function Reports() {
  const user = await openCommunity(...REVIEWERS);
  const [{ posts, replies }, messages] = await Promise.all([reported(user), reportedMessages(user)]), rows = [...posts.map((p) => ({ ...p, what: "post" as const, post: p.id })), ...replies.map((r) => ({ ...r, what: "reply" as const, code: "", image: null }))].sort((a, b) => b.reports - a.reports);
  return (
    <><PageHeader title="Reported posts" art={<RoadArt name="server" />} lead="Read each one, then keep it or delete it. To stop someone posting, open their profile.">{user.role === "admin" && <CheckOld />}</PageHeader>
      {rows.length ? <ul className="space-y-4">{rows.map((r) => <li key={r.id}><Panel className="p-5"><div className="flex items-center gap-3"><Avatar name={r.author.name} photo={r.author.photo} /><Link href={`/community/people/${r.author.id}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">{r.author.name}</Link><Badge tone="warn">{plural(r.reports, "report")}</Badge></div><p className="prose-text mt-3">{r.text ? <Emojis text={r.text} /> : (r.image ? (r.image.video ? "A video" : "A photo") : "Code")}</p>{r.code && <pre className="code-block mt-3 max-h-60">{r.code}</pre>}<div className="mt-4 flex flex-wrap items-center justify-between gap-3"><Link href={`/community/${r.post}`} className="font-medium text-brand-strong hover:underline">Open the {r.what === "post" ? "post" : "conversation"}</Link><ReviewButtons id={r.id} what={r.what} /></div></Panel></li>)}</ul>
        : !messages.length && <Empty title="Nothing to review">When someone reports a post or reply, it waits here for you.</Empty>}
      {messages.length > 0 && <section className="mt-10"><h2 className="text-xl">Reported messages</h2><p className="mt-1 mb-4 text-muted">A member sent you a copy of these. The rest of their chat stays private.</p><ul className="space-y-4">{messages.map((m) => <li key={m.id}><Panel className="p-5"><div className="flex items-center gap-3"><Avatar name={m.author.name} photo={m.author.photo} /><div className="min-w-0 flex-1 leading-snug"><Link href={`/community/people/${m.author.id}`} className="block truncate font-semibold hover:underline">{m.author.name}</Link><span className="text-sm text-muted">to {m.by.name}, {fmtDateTime(m.at)}</span></div></div>
        {m.before.length > 0 && <ul className="mt-4 space-y-1.5 border-l-2 border-line pl-4 text-muted">{m.before.map((b, i) => <li key={i} className="break-words whitespace-pre-line"><span className="font-medium">{(b.mine ? m.by : m.author).name.split(" ")[0]}:</span> <Emojis text={b.text} />{b.image && <Shot image={b.image} />}</li>)}</ul>}{m.text && <p className="prose-text mt-3 break-words whitespace-pre-line"><Emojis text={m.text} /></p>}{m.image && <Shot image={m.image} />}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><Link href={`/community/people/${m.author.id}`} className="font-medium text-brand-strong hover:underline">Open their profile</Link><CloseReport id={m.id} /></div></Panel></li>)}</ul></section>}</>
  );
}
