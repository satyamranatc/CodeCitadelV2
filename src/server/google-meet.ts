import "server-only";
import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/action";
import { dayNames, grouped, span } from "@/lib/attendance";
import { connectDb } from "@/lib/db";
import {
  buildGoogleOAuthUrl,
  createMeetSpace,
  decryptToken,
  encryptToken,
  exchangeGoogleCode,
  fetchGoogleEmail,
  getMeetSpace,
  googleMeetConfigured,
  listConferenceParticipants,
  listConferenceRecords,
  refreshGoogleAccessToken,
  safeMeetStatus,
  signOAuthState,
} from "@/lib/google-meet";
import { Announcement, Batch, GoogleMeetAuth, LiveSession, User } from "@/lib/models";
import type { AnyId, BatchDoc, GoogleMeetAuthDoc, LiveSessionDoc, UserDoc } from "@/lib/types";
import { markLiveAttendance } from "./attendance";

/* ---- OAuth Token Management (Server-Only) ---- */

export async function saveGoogleAuthForUser(userId: string, code: string, origin?: string) {
  await connectDb();
  const tokens = await exchangeGoogleCode(code, origin);
  const googleEmail = await fetchGoogleEmail(tokens.access_token);
  const expiresAt = new Date(Date.now() + Math.max(60, (tokens.expires_in ?? 3600) - 60) * 1000);
  const existing = await GoogleMeetAuth.findById(userId).lean<GoogleMeetAuthDoc>();
  const refreshEnc = tokens.refresh_token ? encryptToken(tokens.refresh_token) : existing?.refreshTokenEnc ?? "";
  await GoogleMeetAuth.updateOne(
    { _id: userId },
    {
      $set: {
        googleEmail: googleEmail || existing?.googleEmail || "",
        accessTokenEnc: encryptToken(tokens.access_token),
        refreshTokenEnc: refreshEnc,
        expiresAt,
        scope: tokens.scope ?? existing?.scope ?? "",
      },
      $setOnInsert: { connectedAt: new Date() },
    },
    { upsert: true },
  );
  return { googleEmail: googleEmail || existing?.googleEmail || "" };
}

export async function disconnectGoogleAuthForUser(userId: string) {
  await connectDb();
  await GoogleMeetAuth.deleteOne({ _id: userId });
}

/** Returns a valid Google OAuth access token for a connected teacher/admin, refreshing automatically if expired. */
export async function validGoogleAccessToken(userId: AnyId): Promise<{ accessToken: string; googleEmail: string } | null> {
  await connectDb();
  const auth = await GoogleMeetAuth.findById(userId).lean<GoogleMeetAuthDoc>();
  if (!auth) return null;

  const current = decryptToken(auth.accessTokenEnc);
  const stillFresh = current && auth.expiresAt && +new Date(auth.expiresAt) > Date.now() + 30_000;
  if (stillFresh) return { accessToken: current, googleEmail: auth.googleEmail };

  const refresh = decryptToken(auth.refreshTokenEnc);
  if (!refresh || !googleMeetConfigured()) return null;

  try {
    const next = await refreshGoogleAccessToken(refresh);
    const expiresAt = new Date(Date.now() + Math.max(60, (next.expires_in ?? 3600) - 60) * 1000);
    await GoogleMeetAuth.updateOne(
      { _id: userId },
      {
        $set: {
          accessTokenEnc: encryptToken(next.access_token),
          ...(next.refresh_token ? { refreshTokenEnc: encryptToken(next.refresh_token) } : {}),
          expiresAt,
          ...(next.scope ? { scope: next.scope } : {}),
        },
      },
    );
    return { accessToken: next.access_token, googleEmail: auth.googleEmail };
  } catch (err) {
    console.warn("[google-meet] token refresh failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

/* ---- Classroom Meeting Space ---- */

export function connectUrlForClassroom(userId: string, classId: string, origin?: string): string {
  if (!googleMeetConfigured()) {
    throw new UserError("Google Meet OAuth is not configured on this server (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).");
  }
  return buildGoogleOAuthUrl(signOAuthState(userId, classId), origin);
}

/** Safe status object for Classroom Settings and Live Class lobby — NEVER leaks meetingUri, meetingCode, or tokens. */
export async function classroomMeetStatus(batch: Pick<BatchDoc, "_id" | "teacherId" | "googleMeet">, viewerId?: string) {
  await connectDb();
  const ownerId = batch.googleMeet?.connectedBy ?? viewerId ?? batch.teacherId;
  const auth = ownerId
    ? await GoogleMeetAuth.findById(ownerId).select("googleEmail connectedAt").lean<GoogleMeetAuthDoc>()
    : null;
  return safeMeetStatus(batch.googleMeet, auth);
}

/**
 * Ensures the classroom has ONE reusable Google Meet space.
 * - If a space already exists and is still valid in Google Meet, reuses it (never duplicates).
 * - If the space expired after prolonged inactivity (404) or none exists yet, creates one via the official REST API.
 */
export async function setupClassroomMeetSpace(classId: string, userId: string, forceRecreate = false) {
  await connectDb();
  if (!googleMeetConfigured()) {
    throw new UserError("Google Meet OAuth is not configured on this server yet.");
  }
  const auth = await validGoogleAccessToken(userId);
  if (!auth) {
    throw new UserError("Connect your Google account first before setting up Google Meet for this classroom.");
  }

  const batch = await Batch.findById(classId).select("googleMeet").lean<BatchDoc>();
  if (!batch) throw new UserError("Classroom not found.");

  // Reuse existing space whenever possible
  if (batch.googleMeet?.spaceName && !forceRecreate) {
    try {
      const existing = await getMeetSpace(auth.accessToken, batch.googleMeet.spaceName);
      if (existing) {
        await Batch.updateOne(
          { _id: classId },
          {
            $set: {
              "googleMeet.meetingUri": existing.meetingUri,
              "googleMeet.meetingCode": existing.meetingCode,
              "googleMeet.lastCheckedAt": new Date(),
            },
          },
        );
        revalidatePath(`/classes/${classId}`, "layout");
        return { created: false, spaceName: existing.name, googleEmail: auth.googleEmail };
      }
    } catch (err) {
      console.warn("[google-meet] existing space check failed, attempting recreation:", err instanceof Error ? err.message : err);
    }
  }

  const created = await createMeetSpace(auth.accessToken);
  const now = new Date();
  await Batch.updateOne(
    { _id: classId },
    {
      $set: {
        googleMeet: {
          provider: "google-meet",
          spaceName: created.name,
          meetingCode: created.meetingCode,
          meetingUri: created.meetingUri,
          connectedBy: userId,
          configuredAt: now,
          lastCheckedAt: now,
        },
      },
    },
  );
  revalidatePath(`/classes/${classId}`, "layout");
  return { created: true, spaceName: created.name, googleEmail: auth.googleEmail };
}

/**
 * Server-side only: resolves the current Google Meet URI for an authorized join/start request.
 * Never exposed in public classroom data, Stream posts, or client status payloads.
 */
export async function resolveServerMeetUri(batch: Pick<BatchDoc, "_id" | "teacherId" | "googleMeet">): Promise<string | null> {
  const gm = batch.googleMeet;
  if (!gm?.spaceName) return null;

  // Refresh the URI via Google Meet API if we have a valid token for the connected teacher
  const ownerId = gm.connectedBy ?? batch.teacherId;
  const auth = ownerId ? await validGoogleAccessToken(ownerId) : null;
  if (auth) {
    try {
      const liveSpace = await getMeetSpace(auth.accessToken, gm.spaceName);
      if (liveSpace?.meetingUri) {
        if (liveSpace.meetingUri !== gm.meetingUri) {
          await Batch.updateOne(
            { _id: batch._id },
            { $set: { "googleMeet.meetingUri": liveSpace.meetingUri, "googleMeet.meetingCode": liveSpace.meetingCode, "googleMeet.lastCheckedAt": new Date() } },
          );
        }
        return liveSpace.meetingUri;
      }
    } catch (err) {
      console.warn("[google-meet] live URI lookup fallback to stored URI:", err instanceof Error ? err.message : err);
    }
  }

  return gm.meetingUri || null;
}

/* ---- Stream Announcement Integration ---- */

export function scheduleSummary(slots: BatchDoc["slots"]): string {
  if (!slots?.length) return "";
  return grouped(slots)
    .map((g) => `${dayNames(g.days)} · ${span(g)}`)
    .join("; ");
}

/** Creates a single system-generated Stream announcement when a live class starts (idempotent per session). */
export async function publishLiveStreamAnnouncement(
  batch: Pick<BatchDoc, "_id" | "name" | "section" | "slots">,
  session: Pick<LiveSessionDoc, "_id" | "streamAnnouncementId">,
  teacherId: string,
) {
  if (session.streamAnnouncementId) return session.streamAnnouncementId;
  const timeLabel = scheduleSummary(batch.slots);
  const classLabel = batch.section ? `${batch.name} (${batch.section})` : batch.name;
  const message = [
    "Your teacher has started today's live session.",
    "",
    `Class: ${classLabel}`,
    ...(timeLabel ? [`Time: ${timeLabel}`] : []),
  ].join("\n");

  const doc = await Announcement.create({
    title: `🔴 ${batch.name} is Live!`,
    message,
    targetRole: "student",
    createdBy: teacherId,
    batchId: batch._id,
    liveMeta: { sessionId: session._id, status: "live", timeLabel },
  });
  await LiveSession.updateOne({ _id: session._id }, { $set: { streamAnnouncementId: doc._id } });
  return doc._id;
}

/** Updates the system-generated Stream announcement when a live class ends (never deletes or duplicates it). */
export async function markLiveStreamAnnouncementEnded(sessionId: AnyId) {
  const session = await LiveSession.findById(sessionId).select("streamAnnouncementId batch").lean<LiveSessionDoc>();
  if (!session?.streamAnnouncementId) return;
  const batch = await Batch.findById(session.batch).select("name section slots").lean<BatchDoc>();
  const timeLabel = scheduleSummary(batch?.slots);
  const name = batch?.name ?? "Live Class";
  await Announcement.updateOne(
    { _id: session.streamAnnouncementId },
    {
      $set: {
        title: `Live session ended — ${name}`,
        message: [
          "Today's live session has ended. Attendance and class activity have been saved.",
          "",
          `Class: ${batch?.section ? `${name} (${batch.section})` : name}`,
          ...(timeLabel ? [`Time: ${timeLabel}`] : []),
        ].join("\n"),
        "liveMeta.status": "ended",
      },
    },
  );
}

/* ---- Join Tracking & Verified Google Meet Attendance Sync ---- */

/**
 * Records a student's authenticated join attempt & redirect to Google Meet.
 * CRITICAL: Does NOT mark the student as verified present in the Attendance Register
 * merely for clicking Join — stays "redirected" (unverified) until confirmed by Google Meet API.
 */
export async function recordMeetJoinRedirect(sessionId: AnyId, studentId: string) {
  const now = new Date();
  const updated = await LiveSession.updateOne(
    { _id: sessionId, "meetJoins.student": studentId },
    {
      $set: {
        "meetJoins.$.redirectedAt": now,
        lastActivityAt: now,
      },
    },
  );
  if (!updated.matchedCount) {
    await LiveSession.updateOne(
      { _id: sessionId },
      {
        $push: {
          meetJoins: {
            student: studentId,
            requestedAt: now,
            redirectedAt: now,
            status: "redirected",
            verifiedJoinedAt: null,
            verifiedLeftAt: null,
            participantName: "",
            source: "google-meet",
          },
        },
        $set: { lastActivityAt: now },
      },
    );
  }
}

/**
 * Queries official Google Meet Conference Records & Participants API for a session's space.
 * Matches verified Google Meet participants back to enrolled Code Citadel students (by display name / email)
 * and only marks verified participants as attended in the Attendance Register.
 * If the Google account/API lacks conference record permissions, gracefully retains unverified join records.
 */
export async function syncMeetAttendance(classId: string, sessionId?: string) {
  await connectDb();
  const batch = await Batch.findById(classId).select("teacherId students googleMeet").lean<BatchDoc>();
  if (!batch?.googleMeet?.spaceName) {
    return { synced: false, verifiedCount: 0, reason: "Google Meet is not configured for this classroom." };
  }

  const session = sessionId
    ? await LiveSession.findOne({ _id: sessionId, batch: classId }).lean<LiveSessionDoc>()
    : await LiveSession.findOne({ batch: classId }).sort({ startedAt: -1 }).lean<LiveSessionDoc>();
  if (!session) {
    return { synced: false, verifiedCount: 0, reason: "No live session found to sync." };
  }

  const ownerId = batch.googleMeet.connectedBy ?? batch.teacherId;
  const auth = await validGoogleAccessToken(ownerId);
  if (!auth) {
    return { synced: false, verifiedCount: 0, reason: "Teacher Google account is disconnected or token expired. Reconnect in Settings." };
  }

  const conf = await listConferenceRecords(auth.accessToken, batch.googleMeet.spaceName);
  if (!conf.supported) {
    return { synced: false, verifiedCount: 0, reason: conf.reason ?? "Conference records unavailable." };
  }
  if (!conf.records.length) {
    return { synced: true, verifiedCount: 0, reason: "No Google Meet conference record found yet. Records appear after participants join." };
  }

  // Pick the conference record closest to this session's start time
  const sessionStart = +new Date(session.startedAt);
  const record = [...conf.records].sort(
    (a, b) => Math.abs((a.startTime ? +new Date(a.startTime) : 0) - sessionStart) - Math.abs((b.startTime ? +new Date(b.startTime) : 0) - sessionStart),
  )[0]!;

  const parts = await listConferenceParticipants(auth.accessToken, record.name);
  if (!parts.supported) {
    return { synced: false, verifiedCount: 0, reason: parts.reason ?? "Participant verification unavailable." };
  }

  const students = await User.find({ _id: { $in: batch.students } }).select("name email").lean<UserDoc[]>();
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

  let verifiedCount = 0;
  for (const p of parts.participants) {
    const displayName = p.signedinUser?.displayName || p.anonymousUser?.displayName || "";
    if (!displayName) continue;
    const target = norm(displayName);
    const matched = students.find(
      (s) => norm(s.name) === target || norm(s.email.split("@")[0] ?? "") === target,
    );
    if (!matched) continue;

    verifiedCount += 1;
    const joinedAt = p.earliestStartTime ? new Date(p.earliestStartTime) : new Date();
    const leftAt = p.latestEndTime ? new Date(p.latestEndTime) : null;
    const status = leftAt ? "verified_left" : "verified_joined";
    const sid = String(matched._id);

    const updated = await LiveSession.updateOne(
      { _id: session._id, "meetJoins.student": sid },
      {
        $set: {
          conferenceRecordName: record.name,
          "meetJoins.$.status": status,
          "meetJoins.$.verifiedJoinedAt": joinedAt,
          "meetJoins.$.verifiedLeftAt": leftAt,
          "meetJoins.$.participantName": displayName,
        },
      },
    );
    if (!updated.matchedCount) {
      await LiveSession.updateOne(
        { _id: session._id },
        {
          $set: { conferenceRecordName: record.name },
          $push: {
            meetJoins: {
              student: sid,
              requestedAt: joinedAt,
              redirectedAt: joinedAt,
              status,
              verifiedJoinedAt: joinedAt,
              verifiedLeftAt: leftAt,
              participantName: displayName,
              source: "google-meet",
            },
          },
        },
      );
    }
    // Only verified Google Meet participants are synced to the Attendance Register
    await markLiveAttendance(classId, sid, session.teacher);
  }

  revalidatePath(`/classes/${classId}`, "layout");
  return { synced: true, verifiedCount, conferenceRecordName: record.name };
}
