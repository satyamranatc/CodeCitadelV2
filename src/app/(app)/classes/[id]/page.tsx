import type { Metadata } from "next";
import Link from "@/components/link";
import { CopyButton } from "@/components/client";
import { Comments, Composer, DeletePost } from "@/components/stream";
import { Avatar, Empty, Panel } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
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
    User.find({ _id: { $in: posts.map((p) => p.createdBy) } }).select("name").lean<UserDoc[]>().then((u) => new Map(u.map((x) => [String(x._id), x.name]))),
    commentsFor(posts.map((p) => p._id), { id: user.id, canTeach }),
  ]);
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="space-y-5">
        {batch.description && <p className="prose-text text-muted">{batch.description}</p>}
        {canTeach && <Composer classId={id} />}
        {posts.map((p) => {
          const author = names.get(String(p.createdBy)) ?? "Teacher";
          // Posts from the original site have a separate title; ones written here start with it.
          const titled = !p.message.startsWith(p.title);
          return (
            <Panel key={String(p._id)}>
              <div className="p-5"><div className="mb-3 flex items-center gap-3"><Avatar name={author} /><div className="flex-1 leading-tight"><p className="font-medium">{author}</p><p className="text-sm text-muted">{fmtDateTime(p.createdAt)}</p></div>{canTeach && <DeletePost classId={id} id={String(p._id)} />}</div>{titled && <h2 className="mb-1">{p.title}</h2>}<p className="prose-text">{p.message}</p></div>
              <div className="border-t border-line p-5 empty:hidden"><Comments classId={id} parent={String(p._id)} items={comments.get(String(p._id)) ?? []} canComment={canTeach || batch.studentsCanComment !== false} /></div>
            </Panel>
          );
        })}
        {!posts.length && <Empty title="No announcements yet">{canTeach ? "Use the box above for timings, links and reminders." : "Messages from your teacher will appear here."}</Empty>}
      </div>
      <aside className="space-y-8 max-lg:order-first">
        {canTeach && <div><h2 className="text-base!">Class code</h2><p className="mt-1 mb-3 text-3xl font-semibold tracking-[0.12em]">{batch.code}</p><CopyButton text={batch.code} label="Copy code" /></div>}
        <div><h2 className="text-base!">Coming up</h2><ul className="mt-2 space-y-3">{exams.map((e) => <li key={String(e._id)}><Link className="font-medium hover:underline" href={`/exams/${e._id}`}>{e.title}</Link><p className="text-sm text-muted">{+new Date(e.startDate) > +now ? `Opens ${fmtDateTime(e.startDate)}` : e.endDate ? `Closes ${fmtDateTime(e.endDate)}` : "Open now"}</p></li>)}{due.map((w) => <li key={String(w._id)}><Link className="font-medium hover:underline" href={`/classes/${id}/classwork/${w._id}`}>{w.title}</Link><p className="text-sm text-muted">Due {fmtDateTime(w.dueAt!)}</p></li>)}</ul>{!exams.length && !due.length && <p className="mt-2 text-muted">Nothing due soon.</p>}</div>
      </aside>
    </div>
  );
}
