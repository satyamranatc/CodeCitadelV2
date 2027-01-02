import type { Metadata } from "next";
import { Composer } from "@/components/announce";
import Link from "@/components/link";
import { CopyButton } from "@/components/client";
import { InviteLink } from "@/components/invite";
import { RichInline } from "@/components/community";
import { Emojis } from "@/components/community-emoji";
import { Planned } from "@/components/planned";
import { PostFiles, PostLinks } from "@/components/post-files";
import { ClassPraiseCard } from "@/components/praise-class";
import { SawClass } from "@/components/saw-class";
import { Comments, DeletePost } from "@/components/stream";
import { Avatar, Badge, cx, DateTile, Empty, LinkButton, LiveDot, Panel } from "@/components/ui";
import { MOST_CLASSES, NEWS_KINDS, NEWS_TONE } from "@/lib/announcement";
import { fmtAgo, fmtDateTime } from "@/lib/format";
import { Announcement, Batch, Classwork, Exam, User } from "@/lib/models";
import { callsReady } from "@/lib/fast2sms";
import { linksIn } from "@/lib/post-files";
import { requirePageUser } from "@/lib/session";
import { telegramReady } from "@/lib/telegram";
import type { AnnouncementDoc, BatchDoc, ClassworkDoc, ExamDoc, UserDoc } from "@/lib/types";
import { plansOf, sweep } from "@/server/announcements";
import { newInClass } from "@/server/class-news";
import { classForPage } from "@/server/classes";
import { commentsFor } from "@/server/comments";
import { inviteQr, inviteUrl } from "@/server/invite";
import { activePraisesForClass } from "@/server/praise";
export const metadata: Metadata = { title: "Stream" };

/** The named links of a Resource first, then any other in its words. */
const cardsOf = (p: AnnouncementDoc) => { const own = new Map((p.links ?? []).map((l) => [l.url, l.label])); return linksIn([...own.keys()].join("\n"), 20, true).map((l) => ({ ...l, title: own.get(l.url) })).concat(linksIn(p.message).filter((l) => !own.has(l.url)).map((l) => ({ ...l, title: undefined }))); };

const plainSlots = (slots: BatchDoc["slots"]) => (slots ?? []).map(({ day, start, end }) => ({ day, start, end }));
/** Announcements a class starts with, and how many "Show older" adds each time, up to the most a page can hold. */
const PER = 20, MOST = 1000;

export default async function Stream({ params, searchParams }: PageProps<"/classes/[id]">) {
  const user = await requirePageUser();
  const { id } = await params, show = Math.min(MOST, Math.max(PER, Math.trunc(Number((await searchParams).show)) || PER));
  const { batch, canTeach } = await classForPage(id, user);
  const now = new Date();
  sweep();
  const [found, due, exams, plans, praises, roster, others] = await Promise.all([
    Announcement.find({ batchId: id }).sort({ createdAt: -1 }).limit(show + 1).lean<AnnouncementDoc[]>(),
    Classwork.find({ batch: id, status: "published", dueAt: { $gt: now } }).sort({ dueAt: 1 }).limit(5).lean<ClassworkDoc[]>(),
    Exam.find({ batches: id, status: "published", $or: [{ endDate: null }, { endDate: { $gt: now } }] }).sort({ startDate: 1 }).limit(5).lean<ExamDoc[]>(),
    canTeach ? plansOf(batch._id) : [],
    activePraisesForClass(id, user),
    canTeach && batch.students.length
      ? User.find({ _id: { $in: batch.students } }).select("name").sort({ name: 1 }).lean<Pick<UserDoc, "_id" | "name">[]>()
      : Promise.resolve([]),
    // The other classes of this class's teacher, for an announcement that goes to several.
    canTeach ? Batch.find({ teacherId: batch.teacherId, archivedAt: null, _id: { $ne: batch._id } }).select("name section students slots").sort({ name: 1 }).limit(MOST_CLASSES).lean<BatchDoc[]>() : [],
  ]);
  const posts = found.slice(0, show), older = found.length > show && show < MOST;
  // An archived class takes nobody in, so it has no invite.
  const invites = canTeach && !batch.archivedAt;
  const [names, comments, qr, fresh] = await Promise.all([
    User.find({ _id: { $in: posts.map((p) => p.createdBy) } }).select("name photo").lean<UserDoc[]>().then((u) => new Map(u.map((x) => [String(x._id), x]))),
    commentsFor(posts.map((p) => p._id), { id: user.id, canTeach }),
    invites ? inviteQr(batch.code) : "",
    !canTeach && newInClass(user.id, id, posts.find((p) => !p.liveMeta)?.createdAt),
  ]);
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-8">
      <div className="space-y-5">
        {/* A newer one makes it a new one, so a page left open says it again. */fresh && <SawClass key={String(posts[0]!._id)} id={id} />}
        {batch.description && <p className="prose-text text-muted">{batch.description}</p>}
        {canTeach && <Composer classId={id} name={user.name} photo={user.photo} ways={["email", ...(telegramReady() ? ["Telegram"] : [])]} calls={callsReady()} slots={plainSlots(batch.slots)} here={batch.name} others={others.map((b) => ({ id: String(b._id), name: b.name, section: b.section ?? "", students: b.students.length, slots: plainSlots(b.slots) }))} />}
        {canTeach && <Planned classId={id} plans={plans} />}
        {posts.map((p) => {
          const by = names.get(String(p.createdBy)), author = by?.name ?? "Teacher";
          // Posts from the original site have a separate title; ones written here start with it.
          const titled = !p.message.startsWith(p.title);
          const isLivePost = p.liveMeta?.status === "live";
          const isEndedLivePost = p.liveMeta?.status === "ended";
          return (
            <Panel key={String(p._id)} className={isLivePost ? "border-danger/40" : undefined}>
              <div className="p-5 sm:p-6">
                <div className="mb-3 flex items-center gap-3">
                  <Avatar name={author} photo={by?.photo} />
                  <div className="flex-1 leading-tight">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{author}</p>
                      {p.kind && <Badge tone={NEWS_TONE[p.kind]}>{NEWS_KINDS[p.kind]}</Badge>}
                      {isLivePost && <Badge tone="danger"><LiveDot />Live now</Badge>}
                      {isEndedLivePost && <Badge>Session ended</Badge>}
                    </div>
                    <p className="text-sm text-muted" title={fmtDateTime(p.createdAt)}>{fmtAgo(p.createdAt)}</p>
                  </div>
                  {canTeach && <DeletePost classId={id} id={String(p._id)} />}
                </div>
                {titled && <h2 className="mb-1"><Emojis text={p.title} /></h2>}
                <p className="prose-text"><RichInline text={p.message} mentions={p.mentions?.map(({ name, href }) => ({ name, href }))} /></p>
                {p.files?.length ? <PostFiles classId={id} files={p.files.map(({ id, kind, name, title, bytes, width, height }) => ({ id, kind, name, title, bytes, width, height }))} /> : null}
                <PostLinks links={cardsOf(p)} />
                {isLivePost && (
                  <div className="mt-4">
                    <LinkButton href={`/classes/${id}/live`}>Join Live Class</LinkButton>
                  </div>
                )}
              </div>
              <div className="border-t border-line p-5 sm:px-6"><Comments classId={id} parent={String(p._id)} items={comments.get(String(p._id)) ?? []} canComment={canTeach || batch.studentsCanComment !== false} /></div>
            </Panel>
          );
        })}
        {older && <div className="flex justify-center"><LinkButton variant="secondary" href={`/classes/${id}?show=${show + PER}`} scroll={false} replace>Show older announcements</LinkButton></div>}
        {!posts.length && <Empty title="No announcements yet">{canTeach ? "Write above, or drop a photo, a PDF or a link anywhere on this page." : "Messages from your teacher will appear here."}</Empty>}
      </div>
      <aside className="min-w-0 space-y-5 max-lg:order-first">
        {canTeach && <Panel className="p-3 pl-4 lg:p-5"><div className="flex items-center justify-between gap-3 lg:block"><div className="max-lg:flex max-lg:items-baseline max-lg:gap-3"><h2 className="text-base! max-lg:font-medium! max-lg:text-muted">Class code</h2><p className="text-lg font-semibold tracking-[0.12em] lg:mt-2 lg:mb-4 lg:text-3xl">{batch.code}</p></div><CopyButton text={batch.code} label="Copy code" /></div>
          {invites && <div className="mt-3 border-t border-line pt-3 lg:mt-5 lg:pt-5"><h2 className="text-base!">Invite link</h2><p className="mt-1 mb-3 text-sm text-muted">Anyone who opens it can sign in and join this class.</p><InviteLink url={inviteUrl(batch.code)} qr={qr} code={batch.code} name={batch.name} /></div>}</Panel>}
        <ClassPraiseCard classId={id} me={user.id} canTeach={canTeach} students={roster.map((s) => ({ id: String(s._id), name: s.name }))} praises={praises} />
        <section className={cx("lg:overflow-hidden lg:rounded-2xl lg:border lg:border-line lg:bg-surface", !exams.length && !due.length && "max-lg:hidden")}><h2 className="text-base! max-lg:mb-2 lg:px-5 lg:pt-5 lg:pb-2">Coming up</h2>{exams.length || due.length ? <ul className="max-lg:-mx-4 max-lg:flex max-lg:snap-x max-lg:scroll-px-4 max-lg:gap-3 max-lg:overflow-x-auto max-lg:px-4 max-lg:[scrollbar-width:none] sm:max-lg:-mx-8 sm:max-lg:scroll-px-8 sm:max-lg:px-8 lg:pb-2">{[
          ...exams.map((e) => ({ key: String(e._id), href: `/exams/${e._id}`, title: e.title, at: +new Date(e.startDate) > +now ? e.startDate : e.endDate ?? null, when: +new Date(e.startDate) > +now ? `Opens ${fmtDateTime(e.startDate)}` : e.endDate ? `Closes ${fmtDateTime(e.endDate)}` : "Open now" })),
          ...due.map((w) => ({ key: String(w._id), href: `/classes/${id}/classwork/${w._id}`, title: w.title, at: w.dueAt, when: `Due ${fmtDateTime(w.dueAt!)}` })),
        ].sort((a, b) => +new Date(a.at ?? 8e15) - +new Date(b.at ?? 8e15)).map((x) => <li key={x.key} className="max-lg:w-64 max-lg:shrink-0 max-lg:snap-start max-lg:only:w-full"><Link href={x.href} className="flex items-center gap-3 transition-colors hover:bg-sunken max-lg:h-full max-lg:rounded-2xl max-lg:border max-lg:border-line max-lg:bg-surface max-lg:p-3 lg:px-5 lg:py-2.5"><DateTile date={x.at} /><span className="min-w-0"><span className="line-clamp-2 leading-snug font-medium break-words">{x.title}</span><span className="block text-sm text-muted">{x.when}</span></span></Link></li>)}</ul> : <p className="px-5 pb-5 text-muted">Nothing due soon.</p>}</section>
      </aside>
    </div>
  );
}
