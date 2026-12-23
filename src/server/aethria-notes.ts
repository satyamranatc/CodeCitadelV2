import "server-only";
import { courseNote, examNote, type CourseNote } from "@/lib/aethria-notes";
import { AethriaNote, Chat, ChatMessage, Course, CourseProgress, Member, User } from "@/lib/models";
import { PATHS } from "@/lib/path";
import { chaptersOf, nextStop } from "@/lib/path/rules";
import type { Path } from "@/lib/path/types";
import { roleOf } from "@/lib/admins";
import { isStaffRole } from "@/lib/rbac";
import { SITE_URL } from "@/lib/site";
import type { AttemptDoc, ChatMessageDoc, CourseDoc, CourseProgressDoc, ExamDoc, FeedbackDoc, MemberDoc, UserDoc } from "@/lib/types";
import { apartFrom } from "./community";
import { chatOf } from "./messages";
import { Journey, journeyId } from "./path";
import { push } from "./push";

const warn = (where: string) => (err: unknown) => { console.warn(`[aethria:${where}]`, err instanceof Error ? err.message : err); return false; };
/**
 * Puts messages from Aethria in one student's chat. `key` is what they are about: the same thing is never told twice, however many servers try.
 * Someone who blocked Aethria, or was removed from the community, gets nothing.
 */
async function write(user: Pick<UserDoc, "_id">, key: string, about: string, texts: string[], says: string) {
  const id = String(user._id), member = await Member.findById(id).select("removed").lean<MemberDoc>();
  if (member?.removed || !texts.length) return false;
  // Its account comes with the drawing of its posts, which nothing else here needs.
  const me = await (await import("./aethria")).ensureAethria();
  if ((await apartFrom(me)).includes(id)) return false;
  try { await AethriaNote.create({ _id: key, user: id, about, at: new Date() } as object); } catch (err) { if ((err as { code?: number }).code === 11000) return false; throw err; }
  const chat = chatOf(id, me); let sent = 0;
  try {
    await Chat.updateOne({ _id: chat }, { $setOnInsert: { people: [id, me], startedBy: me, asks: 0, last: null, cleared: {}, gone: [] }, $set: { open: true } }, { upsert: true });
    let last: ChatMessageDoc | null = null;
    // One after another, so they are read in the order they were written.
    for (const text of texts) { last = (await ChatMessage.create({ chat, from: me, text })) as unknown as ChatMessageDoc; sent++; }
    await Chat.updateOne({ _id: chat }, { $set: { last: { text: texts[0]!.slice(0, 120), from: me, at: last!.createdAt } }, $inc: { [`unread.${id}`]: sent } });
  } catch (err) {
    // Nothing arrived, so it may be tried again. Half of it is better than all of it twice.
    if (!sent) await AethriaNote.deleteOne({ _id: key });
    throw err;
  }
  push([id], { title: "Aethria", body: says, href: `/messages/${me}`, channel: "messages", tag: `chat:${me}` });
  return true;
}
const learner = async (id: unknown) => { const u = await User.findById(id).select("name role email").lean<UserDoc>(), role = u && roleOf(u); return u && role && !isStaffRole(role) ? u : null; };

export const examKey = (attempt: unknown) => `exam:${String(attempt)}`;
/** How an exam went, the report and the plan. Whoever calls this has made sure the student may see them now. A retake on the same day isn't told again. */
export async function writeExamNote(attempt: AttemptDoc, exam: ExamDoc, feedback: Pick<FeedbackDoc, "content"> | null) {
  const user = await learner(attempt.studentId), id = String(attempt._id), about = String(exam._id);
  if (!user || (await AethriaNote.exists({ user: user._id, about, at: { $gt: new Date(Date.now() - 86_400_000) } }))) return false;
  return write(user, examKey(id), about, examNote({
    name: user.name, title: exam.title, score: attempt.score, total: attempt.totalMarks, percentage: attempt.percentage, passed: attempt.score >= exam.passingMarks,
    right: attempt.correctCount, wrong: attempt.wrongCount, skipped: attempt.skippedCount, report: feedback?.content ?? null, link: `${SITE_URL}/attempts/${id}`,
  }), "Your exam report and your plan are here");
}

async function writeCourseNote(user: string, id: string, note: () => Promise<Omit<CourseNote, "name">>) {
  try { const who = await learner(user); if (who) await write(who, `course:${id}:${user}`, id, courseNote({ name: who.name, ...(await note()) }), "Congratulations on finishing your course"); } catch (err) { warn("course")(err); }
}
/** The last test of one of our own courses was passed. */
export const cheerPath = (user: string, p: Path) => writeCourseNote(user, p.id, async () => {
  const rows = new Map((await Journey.find({ _id: { $in: PATHS.map((x) => journeyId(user, x.id)) } }).lean()).map((r) => [r._id, r.done ?? {}])), done = rows.get(journeyId(user, p.id)) ?? {}, chapters = chaptersOf(p);
  const weak = chapters.flatMap(({ c }) => { const best = done[c.slug]; return best !== undefined && best < 0.85 ? [{ title: c.title, percent: Math.round(best * 100) }] : []; }).sort((a, b) => a.percent - b.percent).slice(0, 3);
  const next = PATHS.find((x) => x.id !== p.id && nextStop(x, rows.get(journeyId(user, x.id)) ?? {})), at = (x: Path) => `${SITE_URL}/course/${x.id}`;
  return { course: p.name, did: `${chapters.length} chapters and ${p.levels.length} level tests`, weak, next: next ? { name: next.name, link: at(next) } : null, certificate: at(p), link: at(p) };
});
/** Every lesson of a video course is done. */
export const cheerCourse = (user: string, id: string) => writeCourseNote(user, id, async () => {
  const [c, all, mine] = await Promise.all([Course.findById(id).select("title topic lessons.id").lean<CourseDoc>(), Course.find({ published: true, _id: { $ne: id } }).select("title topic").sort({ level: 1, title: 1 }).limit(200).lean<CourseDoc[]>(), CourseProgress.find({ user, doneAt: { $ne: null } }).select("course").lean<CourseProgressDoc[]>()]);
  if (!c) throw new Error("The course has gone.");
  const had = new Set(mine.map((m) => String(m.course))), left = all.filter((x) => !had.has(String(x._id))), next = left.find((x) => x.topic === c.topic) ?? left[0], n = c.lessons.length;
  return { course: c.title, did: n === 1 ? "its whole lesson" : `all ${n} lessons`, weak: [], next: next ? { name: next.title, link: `${SITE_URL}/learn/${String(next._id)}` } : null, certificate: "", link: `${SITE_URL}/learn/${id}` };
});
