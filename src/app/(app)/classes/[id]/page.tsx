import type { Metadata } from "next";
import Link from "@/components/link";
import { CopyButton } from "@/components/client";
import { Comments, Composer, DeletePost } from "@/components/stream";
import { Avatar, DateTile, Empty, Panel } from "@/components/ui";
import { fmtAgo, fmtDateTime } from "@/lib/format";
import { Announcement, Classwork, Exam, User } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { AnnouncementDoc, ClassworkDoc, ExamDoc, UserDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
import { commentsFor } from "@/server/comments";
export const metadata: Metadata = { title: "Stream" };

export default async function Stream({ params }: PageProps<"/classes/[id]">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  const now = new Date();
  const [posts, due, exams] = await Promise.all([
    Announcement.find({ batchId: id }).sort({ createdAt: -1 }).limit(50).lean<AnnouncementDoc[]>(),
    Classwork.find({ batch: id, status: "published", dueAt: { $gt: now } }).sort({ dueAt: 1 }).limit(5).lean<ClassworkDoc[]>(),
    Exam.find({ batches: id, status: "published", $or: [{ endDate: null }, { endDate: { $gt: now } }] }).sort({ startDate: 1 }).limit(5).lean<ExamDoc[]>(),
  ]);
  const [names, comments] = await Promise.all([
    User.find({ _id: { $in: posts.map((p) => p.createdBy) } }).select("name photo").lean<UserDoc[]>().then((u) => new Map(u.map((x) => [String(x._id), x]))),
    commentsFor(posts.map((p) => p._id), { id: user.id, canTeach }),
  ]);
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="space-y-5">
        {batch.description && <p className="prose-text text-muted">{batch.description}</p>}
        {canTeach && <Composer classId={id} name={user.name} photo={user.photo} />}
        {posts.map((p) => {
          const by = names.get(String(p.createdBy)), author = by?.name ?? "Teacher";
          // Posts from the original site have a separate title; ones written here start with it.
          const titled = !p.message.startsWith(p.title);
          return (
            <Panel key={String(p._id)}>
              <div className="p-5 sm:p-6"><div className="mb-3 flex items-center gap-3"><Avatar name={author} photo={by?.photo} /><div className="flex-1 leading-tight"><p className="font-medium">{author}</p><p className="text-sm text-muted" title={fmtDateTime(p.createdAt)}>{fmtAgo(p.createdAt)}</p></div>{canTeach && <DeletePost classId={id} id={String(p._id)} />}</div>{titled && <h2 className="mb-1">{p.title}</h2>}<p className="prose-text">{p.message}</p></div>
              <div className="border-t border-line p-5 sm:px-6"><Comments classId={id} parent={String(p._id)} items={comments.get(String(p._id)) ?? []} canComment={canTeach || batch.studentsCanComment !== false} /></div>
            </Panel>
          );
        })}
        {!posts.length && <Empty title="No announcements yet">{canTeach ? "Use the box above for timings, links and reminders." : "Messages from your teacher will appear here."}</Empty>}
      </div>
      <aside className="space-y-5 max-lg:order-first">
        {canTeach && <Panel className="p-5"><h2 className="text-base!">Class code</h2><p className="mt-2 mb-4 text-3xl font-semibold tracking-[0.12em]">{batch.code}</p><CopyButton text={batch.code} label="Copy code" /></Panel>}
        <Panel className="overflow-hidden"><h2 className="px-5 pt-5 pb-2 text-base!">Coming up</h2>{exams.length || due.length ? <ul className="pb-2">{[
          ...exams.map((e) => ({ key: String(e._id), href: `/exams/${e._id}`, title: e.title, at: +new Date(e.startDate) > +now ? e.startDate : e.endDate ?? null, when: +new Date(e.startDate) > +now ? `Opens ${fmtDateTime(e.startDate)}` : e.endDate ? `Closes ${fmtDateTime(e.endDate)}` : "Open now" })),
          ...due.map((w) => ({ key: String(w._id), href: `/classes/${id}/classwork/${w._id}`, title: w.title, at: w.dueAt, when: `Due ${fmtDateTime(w.dueAt!)}` })),
        ].sort((a, b) => +new Date(a.at ?? 8e15) - +new Date(b.at ?? 8e15)).map((x) => <li key={x.key}><Link href={x.href} className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-sunken"><DateTile date={x.at} /><span className="min-w-0"><span className="block leading-snug font-medium break-words">{x.title}</span><span className="block text-sm text-muted">{x.when}</span></span></Link></li>)}</ul> : <p className="px-5 pb-5 text-muted">Nothing due soon.</p>}</Panel>
      </aside>
    </div>
  );
}
