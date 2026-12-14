import { z } from "zod";
import { api } from "@/lib/action";
import { getUser, AuthError, needsName, requirePollingUser } from "@/lib/session";
import { hidePhoto, pickRole, updateProfile } from "@/server/actions/account";
import { clearAttendance, markNoClass, saveAttendance } from "@/server/actions/attendance";
import * as classes from "@/server/actions/classes";
import * as community from "@/server/actions/community";
import { beginAttempt, markAnswer, startFeedback, superviseAttempt } from "@/server/actions/exams";
import * as live from "@/server/actions/live";
import { answerDay, markDay, startPlan } from "@/server/actions/plan";
import { setProgress, submitSyllabusAssignment } from "@/server/actions/syllabus";

export const maxDuration = 60;

/**
 * Everything the phone app can change. These are the website's own actions, so every role check, limit
 * and rule is the same code. Only names in this list can be called.
 */
const { joinClass, leaveClass, postAnnouncement, deleteAnnouncement, addComment, deleteComment, saveClasswork, saveWork, unsubmitWork, returnWork } = classes;
const { startLive, endLive, joinLive, askQuestion, closeQuestion, answerLive, markLiveAnswer, draftWithAi } = live;
const { createPost, likePost, savePost, replyTo, deletePost, deleteReply, report, clearReports, follow, saveBio, pausePosting, markSeen } = community;
const ACTIONS = new Map<string, (input: unknown) => Promise<unknown>>(Object.entries({
  updateProfile, hidePhoto, saveAttendance, markNoClass, clearAttendance, joinClass, leaveClass, postAnnouncement, deleteAnnouncement, addComment, deleteComment, saveClasswork, saveWork, unsubmitWork, returnWork,
  startLive, endLive, joinLive, askQuestion, closeQuestion, answerLive, markLiveAnswer, draftWithAi, setProgress, submitSyllabusAssignment, answerDay, markDay, startPlan,
  beginAttempt, markAnswer, superviseAttempt, startFeedback, createPost, likePost, savePost, replyTo, deletePost, deleteReply, report, clearReports, follow, saveBio, pausePosting, markSeen,
}));

/** What puts a student's name in front of others waits until it is their full name. An exam already open is never stopped. */
const NEEDS_NAME = new Set(["joinClass", "createPost", "replyTo", "joinLive"]);

export async function POST(req: Request) {
  return api(async () => {
    // The app always sends its token. Refusing cookies means no other website can use this route through someone's browser.
    if (!req.headers.get("authorization")) throw new AuthError("Sign in again.");
    const { name, input } = z.object({ name: z.string().max(40), input: z.unknown() }).parse(await req.json());
    if (name === "pickRole") { if (!(await getUser())) throw new AuthError("Your session has ended. Sign in again."); return pickRole(input); }
    const action = ACTIONS.get(name);
    if (!action) return { ok: false, message: "Update the app to do this." };
    const user = await requirePollingUser();
    if (NEEDS_NAME.has(name) && needsName(user)) return { ok: false, message: "Add your first and last name in Profile first." };
    return action(input);
  });
}
