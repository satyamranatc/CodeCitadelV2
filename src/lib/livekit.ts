import { AccessToken, TrackSource, WebhookReceiver } from "livekit-server-sdk";

/**
 * LiveKit Cloud WebRTC helper for native, edge-to-edge live classrooms inside Code Citadel.
 *
 * Free tier ("Build" plan, $0/month): 5,000 participant-minutes/month, 50 GB egress, 100 concurrent users.
 *
 * Required env vars:
 *   LIVEKIT_URL         (e.g. wss://your-project.livekit.cloud)
 *   LIVEKIT_API_KEY
 *   LIVEKIT_API_SECRET
 */

export function livekitConfigured(): boolean {
  return Boolean(
    process.env.LIVEKIT_URL?.trim() &&
      process.env.LIVEKIT_API_KEY?.trim() &&
      process.env.LIVEKIT_API_SECRET?.trim(),
  );
}

export function livekitUrl(): string {
  return (process.env.LIVEKIT_URL ?? "").trim();
}

/** Deterministic, private LiveKit room name per classroom. */
export function livekitRoomName(classId: string): string {
  return `citadel-class-${classId}`;
}

/** Extracts classroomId from a LiveKit room name, or null if unrelated. */
export function classIdFromRoomName(roomName: string): string | null {
  const m = roomName.match(/^citadel-class-([a-f0-9]{24})$/i);
  return m ? m[1]! : null;
}

/**
 * Mints a short-lived JWT for an authenticated Code Citadel user to join their classroom's LiveKit room.
 * - Teachers get full host permissions (screen share, camera, mic, mute/manage).
 * - Students can subscribe to teacher's screen/video/audio and publish mic/camera only when unmuted (cannot hijack screen share).
 */
export async function createLivekitToken({
  classId,
  userId,
  name,
  canTeach,
}: {
  classId: string;
  userId: string;
  name: string;
  canTeach: boolean;
}): Promise<string> {
  const apiKey = process.env.LIVEKIT_API_KEY?.trim();
  const apiSecret = process.env.LIVEKIT_API_SECRET?.trim();
  if (!apiKey || !apiSecret) {
    throw new Error("LiveKit credentials are not configured on this server.");
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity: userId,
    name: name.slice(0, 80),
    ttl: "4h",
    metadata: JSON.stringify({ role: canTeach ? "teacher" : "student" }),
  });

  at.addGrant({
    room: livekitRoomName(classId),
    roomJoin: true,
    roomAdmin: canTeach,
    canSubscribe: true,
    canPublish: true,
    canPublishData: true,
    canPublishSources: canTeach
      ? [TrackSource.CAMERA, TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO]
      : [TrackSource.MICROPHONE, TrackSource.CAMERA],
  });

  return at.toJwt();
}

/** Verifies an incoming LiveKit webhook payload & Authorization header. */
export async function verifyLivekitWebhook(rawBody: string, authHeader: string) {
  const apiKey = process.env.LIVEKIT_API_KEY?.trim();
  const apiSecret = process.env.LIVEKIT_API_SECRET?.trim();
  if (!apiKey || !apiSecret) return null;
  const receiver = new WebhookReceiver(apiKey, apiSecret);
  return receiver.receive(rawBody, authHeader);
}
