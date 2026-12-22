import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { livekitConfigured, livePass, readRoom, readWebhook, roomOf } from "@/lib/livekit";

const classId = "6b1fe65b87f008b5172b35de", monday = "6b1fe65b87f008b5172b35a1", tuesday = "6b1fe65b87f008b5172b35a2", userId = "6b1fe65b87f008b5172b35aa";
beforeEach(() => { vi.stubEnv("LIVEKIT_URL", "wss://test.livekit.cloud"); vi.stubEnv("LIVEKIT_API_KEY", "test-key"); vi.stubEnv("LIVEKIT_API_SECRET", "a-secret-only-for-tests-of-32-letters"); });
afterEach(() => vi.unstubAllEnvs());
const read = async (host: boolean, sessionId = monday) => JSON.parse(Buffer.from((await livePass({ classId, sessionId, userId, name: "Asha", host })).split(".")[1]!, "base64url").toString()) as { exp: number; nbf: number; sub: string; metadata: string; video: { room: string; roomAdmin?: boolean; canPublishSources: string[]; canUpdateOwnMetadata?: boolean } };

test("each live class has its own room, and the name says which", () => {
  expect(roomOf(classId, monday)).not.toBe(roomOf(classId, tuesday));
  expect(readRoom(roomOf(classId, monday))).toEqual({ classId, sessionId: monday });
  for (const x of ["other-room", `citadel-class-${classId}`, `x${roomOf(classId, monday)}`]) expect(readRoom(x)).toBeNull();
});
test("only the teacher may share a screen, and no pass can run the room", async () => {
  const [teacher, student] = await Promise.all([read(true), read(false)]);
  expect(teacher.video.canPublishSources).toContain("screen_share"); expect(student.video.canPublishSources).toEqual(["camera", "microphone"]);
  for (const p of [teacher, student]) { expect(p.video.roomAdmin).toBeFalsy(); expect(p.video.canUpdateOwnMetadata).toBe(false); expect(p.video.room).toBe(roomOf(classId, monday)); expect(p.sub).toBe(userId); }
});
test("a pass runs out within minutes", async () => {
  const p = await read(false); expect(p.exp - Date.now() / 1000).toBeLessThanOrEqual(601);
});
test("a webhook nobody signed is refused, and without keys nothing is on", async () => {
  await expect(readWebhook("{}", "")).rejects.toThrow(); await expect(readWebhook("{}", "made.up.token")).rejects.toThrow();
  vi.stubEnv("LIVEKIT_API_SECRET", ""); expect(livekitConfigured()).toBe(false);
});
