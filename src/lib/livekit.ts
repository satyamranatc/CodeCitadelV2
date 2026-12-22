import { AccessToken, RoomServiceClient, TrackSource, TrackType, WebhookReceiver } from "livekit-server-sdk";

/**
 * Video for live classes, on LiveKit Cloud. The free plan gives 5,000 participant minutes a month and 100 people at once.
 * Needs LIVEKIT_URL (wss://your-project.livekit.cloud), LIVEKIT_API_KEY and LIVEKIT_API_SECRET. Without them a live class still has questions, chat and the lab.
 */
function account() {
  const url = process.env.LIVEKIT_URL?.trim(), key = process.env.LIVEKIT_API_KEY?.trim(), secret = process.env.LIVEKIT_API_SECRET?.trim();
  return url && key && secret ? { url, key, secret } : null;
}
export const livekitConfigured = () => account() !== null;
export const livekitUrl = () => account()?.url ?? "";

/** Every live class has a room of its own, so a pass from Monday opens nothing on Tuesday. */
export const roomOf = (classId: string, sessionId: string) => `citadel-${classId}-${sessionId}`;
export function readRoom(name: string): { classId: string; sessionId: string } | null {
  const m = /^citadel-([a-f\d]{24})-([a-f\d]{24})$/i.exec(name);
  return m ? { classId: m[1]!, sessionId: m[2]! } : null;
}

/** A pass is only needed to get in. LiveKit renews it for whoever stays, so it can run out quickly for anyone who copies it. */
const PASS = "10m";
export async function livePass({ classId, sessionId, userId, name, host }: { classId: string; sessionId: string; userId: string; name: string; host: boolean }) {
  const a = account();
  if (!a) throw new Error("LiveKit isn't set up.");
  const pass = new AccessToken(a.key, a.secret, { identity: userId, name: name.slice(0, 80), ttl: PASS, metadata: JSON.stringify({ role: host ? "teacher" : "student" }) });
  // Muting and removing people goes through our server, which checks who is asking. No browser is given that power.
  pass.addGrant({
    room: roomOf(classId, sessionId), roomJoin: true, canSubscribe: true, canPublish: true, canPublishData: true, canUpdateOwnMetadata: false,
    canPublishSources: host ? [TrackSource.CAMERA, TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO] : [TrackSource.CAMERA, TrackSource.MICROPHONE],
  });
  return pass.toJwt();
}

/** What our server asks of LiveKit. A room that isn't there, or LiveKit being slow, never holds up the class. */
async function ask(what: string, f: (c: RoomServiceClient) => Promise<unknown>) {
  const a = account();
  if (!a) return false;
  const late = new Promise<never>((_, no) => setTimeout(() => no(new Error("timed out")), 5000).unref?.());
  try { await Promise.race([f(new RoomServiceClient(a.url.replace(/^ws/, "http"), a.key, a.secret)), late]); return true; }
  catch (err) { console.warn(`[livekit] ${what}:`, err instanceof Error ? err.message : err); return false; }
}
export const closeRoom = (room: string) => ask("close room", (c) => c.deleteRoom(room));
export const putOut = (room: string, userId: string) => ask("put out", (c) => c.removeParticipant(room, userId));
/** Turns off the microphone of one student, or of everybody but the people teaching. They can switch it on again themselves. */
export const muteMics = (room: string, keep: string[], only?: string) => ask("mute", async (c) => {
  const people = (await c.listParticipants(room)).filter((p) => !keep.includes(p.identity) && (!only || p.identity === only));
  await Promise.all(people.flatMap((p) => p.tracks.filter((t) => t.type === TrackType.AUDIO && !t.muted).map((t) => c.mutePublishedTrack(room, p.identity, t.sid, true))));
});

/** Throws unless the message really came from our LiveKit project. */
export async function readWebhook(body: string, auth: string) {
  const a = account();
  return a ? new WebhookReceiver(a.key, a.secret).receive(body, auth) : null;
}
