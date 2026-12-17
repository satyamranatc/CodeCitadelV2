import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DesignRoom, StudentDesign } from "@/components/design-room";
import Link from "@/components/link";
import { Avatar, Empty, LinkButton, List, Row, Section } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { taskOf } from "@/lib/design/tasks";
import { fmtAgo, plural } from "@/lib/format";
import { designBoard, designFor } from "@/server/design";
import { HomeworkRoom } from "@/components/homework";
import { homeworkStrip } from "@/server/homework";
import { openLabs } from "@/server/labs";
import { isLocked } from "@/server/unlock";
/** Reading the code with AI can take a while. */
export const maxDuration = 60;
export async function generateMetadata({ params }: PageProps<"/design/[id]">): Promise<Metadata> { return { title: taskOf((await params).id)?.title ?? "Design practice" }; }

export default async function Design({ params, searchParams }: PageProps<"/design/[id]">) {
  const { id } = await params, t = taskOf(id), user = await openLabs();
  if (!t) notFound();
  if (!user) redirect("/design");
  const key = `design:${id}`, [own, strip] = await Promise.all([designFor(user.id, id), homeworkStrip(user, key)]);
  if (!own && !strip && (await isLocked(user))) redirect("/design");
  const room = <DesignRoom key={id} task={t} hasAi={groqConfigured()} saved={own && { html: own.html, css: own.css, best: own.best, solved: Boolean(own.solvedAt), review: own.review }} />;
  if (user.role === "student") return <HomeworkRoom strip={strip}>{room}</HomeworkRoom>;
  const { student } = await searchParams, b = await designBoard(user, id, typeof student === "string" ? student : undefined);
  return (
    <>
      {b.one ? <><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl">{b.one.name}</h1><p className="text-muted">{t.title}, best {b.one.best} of 10</p></div><LinkButton variant="secondary" href={`/design/${id}`}>Back to the design</LinkButton></div><StudentDesign task={t} html={b.one.html} css={b.one.css} />
        <div className="mt-6 grid gap-4 lg:grid-cols-2">{([["index.html", b.one.html], ...(t.group === "html" ? [] : [["styles.css", b.one.css]])] as [string, string][]).map(([name, code]) => <section key={name}><h2 className="mb-2 text-base">{name}</h2><pre className="code-block max-h-96 border border-line bg-surface!">{code || "(empty)"}</pre></section>)}</div></> : room}
      <Section title="Your students" className="mt-10" end={<span className="text-sm text-muted">{b.list.length} of {b.total} tried it</span>}>{b.list.length ? <List>{b.list.map((p) => <Row key={p.id} href={`/design/${id}?student=${p.id}`} lead={<Avatar name={p.name} photo={p.photo} />} title={p.name} sub={`${p.tries ? plural(p.tries, "try", "tries") : "Started"}, ${fmtAgo(p.at!)}`} end={<span className="num font-semibold">{p.best}<span className="font-normal text-muted"> of 10</span></span>} />)}</List> : <Empty title="Nobody has tried this one yet">To set it as homework, <Link className="font-medium text-brand-strong underline" href="/classes">open a class</Link>, go to Classwork and press Give homework.</Empty>}</Section>
    </>
  );
}
