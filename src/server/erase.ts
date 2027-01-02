import "server-only";
import { Types } from "mongoose";
import { UserError } from "@/lib/action";
import { dropFile, dropMedia } from "@/lib/cloud-photos";
import { personHref } from "@/lib/mentions";
import {
  AcademicIntervention, AethriaNote, Announcement, AppSession, Attempt, AttemptArchive, AutoRoll, Batch, Battle, Block, Browser, Bulletin, BulletinPhoto, CallNumber, Chat, ChatMessage, ChatPhoto, ChatReport, ClassPlan, Comment, Course, CourseProgress, DataLab, DeletionRequest, Design, Device, Exam, ExamNote, Feedback, GoogleMeetAuth, Group, Interview, Lab, LabDay, Letter, LiveMessage,
  LiveResponse, LiveSession, Meeting, Member, MonitorEvent, Notice, Post, PostImage, Online, Presence, PlannedPost, ProjectBuild, ProjectIdea, ReadDay, Register, Reply, Resume, Solve, Speaking, StaffInvite, StudentPraise, Submission, Talk, TelegramLink, User, Watch,
} from "@/lib/models";
import type { ChatDoc, ChatPhotoDoc, PostDoc, PostImageDoc, UserDoc } from "@/lib/types";
import { Journey } from "./path";

/** Days the office gives itself to finish a request. The privacy page says the same number. */
export const DELETE_WITHIN = 30;

/**
 * Deletes a student and everything that is theirs. There is no way back. Certificates stay, so an employer who checks a number still
 * gets an honest answer; the privacy page says so. The account itself goes last: if anything before it fails, running this again finishes the job.
 */
export async function eraseStudent(id: string, admin: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new UserError("That person doesn't exist.");
  const [teaches, wrote, made, idea] = await Promise.all([Batch.exists({ teacherId: id }), Exam.exists({ teacherId: id }), Course.exists({ author: id }), ProjectIdea.exists({ author: id })]);
  if (teaches || wrote || made || idea) throw new UserError("They still own classes, exams, courses or project ideas. Give those to another teacher first.");

  // Photos kept outside our database come first. If that fails nothing else is touched, so none is left behind with no name on it.
  const photos = await PostImage.find({ owner: id }).select("cloud video").lean<PostImageDoc[]>();
  // Chats go for both people, and so do the photos in them, whoever sent them.
  const chatPhotos = await ChatPhoto.find({ chat: { $in: (await Chat.find({ people: id }).select("_id").lean<ChatDoc[]>()).map((c) => c._id) } }).select("cloud").lean<ChatPhotoDoc[]>();
  try { await Promise.all([...photos.filter((p) => p.cloud).map((p) => dropMedia({ id: p._id, video: p.video })), ...chatPhotos.filter((p) => p.cloud).map((p) => dropFile(String(p._id)))]); }
  catch (err) { console.error("[erase]", err); throw new UserError("Their photos couldn't be deleted just now, so nothing was. Try again in a minute."); }

  // Ids that start with the person's own id, such as "user:lab".
  const mine = { _id: { $regex: `^${id}(:|$)` } } as object;
  const [posts, replied, chats] = await Promise.all([
    Post.find({ author: id }).select("_id").lean<PostDoc[]>(),
    Reply.aggregate<{ _id: unknown; n: number }>([{ $match: { author: new Types.ObjectId(id) } }, { $group: { _id: "$post", n: { $sum: 1 } } }]),
    Chat.find({ people: id }).select("_id").lean<ChatDoc[]>(),
  ]);
  const address = (await User.findById(id).select("email").lean<UserDoc>())?.email;
  const passedOn = await Post.find({ author: id, plain: true }).select("repost").lean<PostDoc[]>();
  if (passedOn.length) await Post.updateMany({ _id: { $in: passedOn.map((p) => p.repost!) } }, { $inc: { reposts: -1 } }, { timestamps: false });
  const postIds = posts.map((p) => p._id), chatIds = chats.map((c) => c._id);
  await Promise.all([
    Lab.deleteMany(mine), LabDay.deleteMany(mine), ReadDay.deleteMany(mine), Speaking.deleteMany(mine), Resume.deleteMany(mine), Interview.deleteMany(mine), Journey.deleteMany(mine),
    ...[Design, Solve, DataLab, Talk, ProjectBuild, CourseProgress, Watch].map((m) => (m as typeof Solve).deleteMany({ user: id })),
    Attempt.deleteMany({ studentId: id }), AttemptArchive.deleteMany({ studentId: id }), MonitorEvent.deleteMany({ studentId: id }), Feedback.deleteMany({ student: id }), ExamNote.updateMany({ to: id }, { $pull: { to: id } }), AcademicIntervention.deleteMany({ studentId: id }), AethriaNote.deleteMany({ user: id }), Battle.deleteMany({ $or: [{ a: id }, { b: id }] }), Online.deleteOne({ _id: id }), Presence.deleteOne({ _id: id }),
    Submission.deleteMany({ student: id }), Comment.deleteMany({ author: id }), LiveResponse.deleteMany({ student: id }), LiveMessage.deleteMany({ by: id }),
    Register.updateMany({ "marks.student": id }, { $pull: { marks: { student: id } } } as object), AutoRoll.updateMany({ $or: [{ "marks.student": id }, { shut: id }] } as object, { $pull: { marks: { student: id }, shut: id } } as object), LiveSession.updateMany({ $or: [{ "attendance.student": id }, { "meetJoins.student": id }, { "roll.marks.student": id }, { "roll.shut": id }] } as object, { $pull: { attendance: { student: id }, meetJoins: { student: id }, "roll.marks": { student: id }, "roll.shut": id } } as object),
    Batch.updateMany({ $or: [{ students: id }, { "studentProgress.studentId": id }] }, { $pull: { students: id, studentProgress: { studentId: id } } } as object),
    ClassPlan.updateMany({ $or: [{ "days.clear": id }, { "days.stuck": id }] }, { $pull: { "days.$[].clear": id, "days.$[].stuck": id } } as object),
    Notice.deleteMany({ $or: [{ to: id }, { from: id }, { post: { $in: postIds } }] }),
    StudentPraise.deleteMany({ $or: [{ student: id }, { teacher: id }] }), StudentPraise.updateMany({ $or: [{ likes: id }, { "cheers.from": id }] } as object, { $pull: { likes: id, cheers: { from: id } } } as object, { timestamps: false }),
    Post.updateMany({ $or: [{ likes: id }, { saves: id }, { reports: id }] }, { $pull: { likes: id, saves: id, reports: id } }, { timestamps: false }), Reply.updateMany({ reports: id }, { $pull: { reports: id } }, { timestamps: false }), Reply.updateMany({ whom: id }, { $unset: { whom: 1 } }, { timestamps: false }), Reply.updateMany({ [`reacts.${id}`]: { $exists: true } } as object, { $unset: { [`reacts.${id}`]: 1 } }, { timestamps: false }),
    // Their name in someone else's words stays, as plain words that lead nowhere.
    ...[Post, Reply, Comment, ChatMessage, Announcement, PlannedPost].map((m) => (m as typeof Post).updateMany({ "mentions.href": personHref(id) } as object, { $pull: { mentions: { href: personHref(id) } } } as object, { timestamps: false })),
    Member.updateMany({ following: id }, { $pull: { following: id } }), Member.deleteOne({ _id: id }),
    Group.updateMany({ members: id }, { $pull: { members: id } }),
    Block.deleteMany({ $or: [{ by: id }, { who: id }] }), ChatReport.deleteMany({ $or: [{ by: id }, { author: id }] }),
    ChatMessage.deleteMany({ chat: { $in: chatIds } }), ChatPhoto.deleteMany({ chat: { $in: chatIds } }), PostImage.deleteMany({ owner: id }),
    StaffInvite.deleteMany({ $or: [{ usedBy: id }, ...(address ? [{ email: address }] : [])] } as object), TelegramLink.deleteOne({ _id: id }), CallNumber.deleteOne({ _id: id }), Device.deleteMany({ user: id }), Browser.deleteMany({ user: id }), GoogleMeetAuth.deleteOne({ _id: id }), AppSession.deleteMany({ user: id }),
    // What they wrote to the office goes with them. What the institute told everybody stays, without their name on it.
    Letter.deleteMany({ by: id }), Letter.updateMany({ "steps.by": id } as object, { $unset: { "steps.$[s].by": 1 } } as object, { arrayFilters: [{ "s.by": new Types.ObjectId(id) }], timestamps: false }),
    Bulletin.updateMany({ read: id }, { $pull: { read: id } }, { timestamps: false }), Bulletin.updateMany({ by: id }, { $unset: { by: 1 } }, { timestamps: false }), BulletinPhoto.updateMany({ owner: id }, { $unset: { owner: 1 } }, { timestamps: false }),
    // A meeting they only planned belongs to the teacher who runs it.
    Meeting.deleteMany({ teacherId: id }), Meeting.updateMany({ by: id }, [{ $set: { by: "$teacherId" } }], { updatePipeline: true } as object),
  ]);
  // A group others still use goes on, looked after by the office.
  await Group.deleteMany({ owner: id, members: { $size: 0 } }); await Group.updateMany({ owner: id }, { $set: { owner: admin } });
  // Replies go together with the number each post shows, which is taken down only for the ones that were really there.
  const written = await Reply.distinct("_id", { author: id });
  if ((await Reply.deleteMany({ author: id })).deletedCount) await Post.bulkWrite(replied.map((r) => ({ updateOne: { filter: { _id: r._id }, update: { $inc: { replies: -r.n } }, timestamps: false } })) as never);
  // What others answered to them stays, as a comment of its own.
  if (written.length) await Reply.updateMany({ post: { $in: replied.map((r) => r._id) }, under: { $in: written } } as object, { $unset: { under: 1 } }, { timestamps: false });
  await Promise.all([Reply.deleteMany({ post: { $in: postIds } }), Post.deleteMany({ $or: [{ author: id }, { repost: { $in: postIds }, plain: true }] } as object), Chat.deleteMany({ people: id })]);
  await User.deleteOne({ _id: id });
  await DeletionRequest.deleteOne({ _id: id });
}
