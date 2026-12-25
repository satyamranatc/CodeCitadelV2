import { inWords } from "@/server/messages";
import { z } from "zod";
import { api } from "@/lib/action";
import { hashOf } from "@/lib/app-token";
import { Device } from "@/lib/models";
import { getUser, AuthError, needsName, requirePollingUser } from "@/lib/session";
import { askDeletion, hidePhoto, pickRole, updateProfile } from "@/server/actions/account";
import { clearAttendance, markNoClass, saveAttendance } from "@/server/actions/attendance";
import * as classes from "@/server/actions/classes";
import * as community from "@/server/actions/community";
import { beginAttempt, markAnswer, startFeedback, superviseAttempt } from "@/server/actions/exams";
import { keepPlace, markLesson, setLength } from "@/server/actions/courses";
import * as messages from "@/server/actions/messages";
import * as live from "@/server/actions/live";
import { answerDay, markDay, startPlan } from "@/server/actions/plan";
import { setProgress, submitSyllabusAssignment } from "@/server/actions/syllabus";

export const maxDuration = 60;

/**
 * Everything the phone app can change. These are the website's own actions, so every role check, limit
 * and rule is the same code. Only names in this list can be called.
 */
const { joinClass, leaveClass, postAnnouncement, deleteAnnouncement, addComment, deleteComment, saveClasswork, saveWork, unsubmitWork, returnWork } = classes;
const { startLive, endLive, joinLive, askAttendance, stopAttendance, markMyAttendance, askQuestion, closeQuestion, answerLive, markLiveAnswer, draftWithAi } = live;
const { createPost, likePost, savePost, replyTo, deletePost, deleteReply, report, clearReports, follow, saveBio, pausePosting, markSeen } = community;
const { readChat, takeBack, clearChat, searchPeople, setBlock, reportMessage } = messages;
const sendMessage = async (input: unknown) => { const r = await messages.sendMessage(input); return r.ok && r.data ? { ...r, data: inWords(r.data) } : r; };
const ACTIONS = new Map<string, (input: unknown) => Promise<unknown>>(Object.entries({
  updateProfile, hidePhoto, askDeletion, saveAttendance, markNoClass, clearAttendance, joinClass, leaveClass, postAnnouncement, deleteAnnouncement, addComment, deleteComment, saveClasswork, saveWork, unsubmitWork, returnWork,
  startLive, endLive, joinLive, askAttendance, stopAttendance, markMyAttendance, askQuestion, closeQuestion, answerLive, markLiveAnswer, draftWithAi, setProgress, submitSyllabusAssignment, answerDay, markDay, startPlan,
  beginAttempt, markAnswer, superviseAttempt, startFeedback, createPost, likePost, savePost, replyTo, deletePost, deleteReply, report, clearReports, follow, saveBio, pausePosting, markSeen,
  keepPlace, markLesson, setLength, sendMessage, readChat, takeBack, clearChat, searchPeople, setBlock, reportMessage,
}));

/** What puts a student's name in front of others waits until it is their full name. An exam already open is never stopped. */
const NEEDS_NAME = new Set(["joinClass", "createPost", "replyTo", "joinLive", "sendMessage"]);

/** The address Expo gave this phone. It belongs to one sign-in, so the next person on the same phone never gets someone else's. */
const zPhone = z.object({ token: z.string().max(200).regex(/^Expo(nent)?PushToken\[[^\]\s]+\]$/), on: z.boolean() });

export async function POST(req: Request) {
  return api(async () => {
    // The app always sends its token. Refusing cookies means no other website can use this route through someone's browser.
    if (!req.headers.get("authorization")) throw new AuthError("Sign in again.");
    const { name, input } = z.object({ name: z.string().max(40), input: z.unknown() }).parse(await req.json());
    if (name === "pickRole") { if (!(await getUser())) throw new AuthError("Your session has ended. Sign in again."); return pickRole(input); }
    if (name === "setPhone") {
      const user = await requirePollingUser(), { token, on } = zPhone.parse(input), session = hashOf(req.headers.get("authorization")!.replace(/^Bearer /, ""));
      if (!on) await Device.deleteOne({ _id: token, user: user.id });
      else {
        await Device.updateOne({ _id: token }, { $set: { user: user.id, session, seenAt: new Date() } }, { upsert: true });
        // Ten phones each is plenty. The ones unused for longest make room.
        const old = await Device.find({ user: user.id }).sort({ seenAt: -1 }).skip(10).select("_id").lean(); if (old.length) await Device.deleteMany({ _id: { $in: old.map((d) => d._id) } });
      }
      return { ok: true };
    }
    const action = ACTIONS.get(name);
    if (!action) return { ok: false, message: "Update the app to do this." };
    const user = await requirePollingUser();
    if (NEEDS_NAME.has(name) && needsName(user)) return { ok: false, message: "Add your first and last name in Profile first." };
    return action(input);
  });
}
