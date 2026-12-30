import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DsaPlayer } from "@/components/dsa/player";
import { DsaQuiz } from "@/components/dsa/quiz";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import Link from "@/components/link";
import { Badge, LinkButton, PageHeader, Panel, TableWrap, td, th } from "@/components/ui";
import { ALSO, readCode, TOPICS, topicOf } from "@/lib/dsa";
import { dsaProgress } from "@/server/dsa";
import { openLabs } from "@/server/labs";
import { problemOf } from "@/server/logic";
import { isLocked } from "@/server/unlock";

export async function generateMetadata({ params }: PageProps<"/problems/dsa/[topic]">): Promise<Metadata> { return { title: topicOf((await params).topic)?.name ?? "DSA" }; }

export default async function DsaTopic({ params }: PageProps<"/problems/dsa/[topic]">) {
  const t = topicOf((await params).topic); if (!t) notFound();
  const user = await openLabs();
  if (await isLocked(user)) redirect("/problems");
  const { known } = await dsaProgress(user.id), i = TOPICS.indexOf(t), before = TOPICS[i - 1], after = TOPICS[i + 1], also = (ALSO[t.slug] ?? []).flatMap((id) => problemOf(id) ?? []);
  return (
    <>
      <PageHeader title={t.name} lead={t.like}>{known.has(t.slug) && <span className="self-center"><Badge tone="brand">You know this one</Badge></span>}<LinkButton variant="secondary" className="max-lg:hidden" href="/problems/dsa">All topics</LinkButton></PageHeader>
      <ol className="mb-6 grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-3">{t.idea.map((x, n) => <li key={x} className="flex gap-3"><span aria-hidden className="num grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong">{n + 1}</span><span className="leading-snug">{x}</span></li>)}</ol>
      <DsaPlayer key={t.slug} toy={{ slug: t.slug, start: t.start, asks: t.asks }} python={readCode(t.code.python)} java={readCode(t.code.java)} />
      <section className="mt-12" aria-labelledby="cost"><h2 id="cost" className="mb-1 text-2xl">How fast is it?</h2><p className="mb-4 max-w-[65ch] text-muted">n is how many items there are. O(n) means twice the items, twice the work.</p>
        <TableWrap><thead><tr className="border-b border-line"><th className={th}>What</th><th className={th}>Cost</th><th className={`${th} max-sm:hidden`}>Why</th></tr></thead><tbody>{t.costs.map(([job, big, why]) => <tr key={job} className="border-t border-line first:border-0"><td className={td}><span className="font-medium">{job}</span><span className="mt-0.5 block text-sm text-muted sm:hidden">{why}</span></td><td className={`${td} num font-semibold text-brand-strong sm:whitespace-nowrap`}>{big}</td><td className={`${td} text-muted max-sm:hidden`}>{why}</td></tr>)}</tbody></TableWrap>
      </section>
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Panel className="p-5"><h2 className="text-lg">A common mistake</h2><p className="mt-2">{t.slip[0]}</p><p className="mt-2 text-muted">{t.slip[1]}</p></Panel>
        <Panel className="p-5"><h2 className="text-lg">Where you meet it</h2><p className="mt-2">{t.use}</p></Panel>
      </div>
      <section className="mt-12" aria-labelledby="quiz"><h2 id="quiz" className="mb-4 text-2xl">Do you have it?</h2><DsaQuiz key={t.slug} topic={t.slug} quiz={t.quiz} known={known.has(t.slug)} /></section>
      {also.length > 0 && <section className="mt-12" aria-labelledby="also"><h2 id="also" className="mb-4 text-2xl">Now write it yourself</h2><ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{also.map((p) => <li key={p.id}><Link href={`/problems/${p.id}`} prefetch={false} className="group flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 font-medium transition-colors hover:border-brand">{p.title}<ArrowRight aria-hidden className="size-4 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand" /></Link></li>)}</ul></section>}
      <nav aria-label="Topics" className="mt-12 flex flex-wrap justify-between gap-3 border-t border-line pt-6">{before ? <LinkButton variant="secondary" href={`/problems/dsa/${before.slug}`}><ArrowLeft aria-hidden />{before.name}</LinkButton> : <span />}{after ? <LinkButton href={`/problems/dsa/${after.slug}`}>{after.name}<ArrowRight aria-hidden /></LinkButton> : <LinkButton href="/problems/dsa">All topics</LinkButton>}</nav>
    </>
  );
}
