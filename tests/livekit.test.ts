import { describe, expect, it } from "vitest";
import { classIdFromRoomName, createLivekitToken, livekitRoomName } from "@/lib/livekit";

describe("Citadel Live Video (LiveKit) token & room helpers", () => {
  it("generates deterministic private room names per classroom and parses them back", () => {
    const id = "6b1fe65b87f008b5172b35de";
    const room = livekitRoomName(id);
    expect(room).toBe(`citadel-class-${id}`);
    expect(classIdFromRoomName(room)).toBe(id);
    expect(classIdFromRoomName("other-room")).toBeNull();
  });

  it("mints distinct role-scoped JWTs for teachers (host) vs students (no screen hijack)", async () => {
    const prevKey = process.env.LIVEKIT_API_KEY;
    const prevSecret = process.env.LIVEKIT_API_SECRET;
    process.env.LIVEKIT_API_KEY = "API_TEST_KEY";
    process.env.LIVEKIT_API_SECRET = "super-secret-livekit-signing-key-at-least-32-chars";
    try {
      const teacherJwt = await createLivekitToken({
        classId: "6b1fe65b87f008b5172b35de",
        userId: "6a5b3cc512fb631b51bea563",
        name: "Satyam Rana",
        canTeach: true,
      });
      const studentJwt = await createLivekitToken({
        classId: "6b1fe65b87f008b5172b35de",
        userId: "6b1fe65b87f008b5172b35aa",
        name: "Aarav",
        canTeach: false,
      });

      const decode = (jwt: string) => JSON.parse(Buffer.from(jwt.split(".")[1]!, "base64url").toString("utf8"));
      const tPayload = decode(teacherJwt);
      const sPayload = decode(studentJwt);

      expect(tPayload.video.room).toBe("citadel-class-6b1fe65b87f008b5172b35de");
      expect(tPayload.video.roomAdmin).toBe(true);
      expect(tPayload.video.canPublishSources).toContain("screen_share");

      expect(sPayload.video.room).toBe("citadel-class-6b1fe65b87f008b5172b35de");
      expect(sPayload.video.roomAdmin).toBe(false);
      expect(sPayload.video.canPublishSources).not.toContain("screen_share");
    } finally {
      if (prevKey === undefined) delete process.env.LIVEKIT_API_KEY;
      else process.env.LIVEKIT_API_KEY = prevKey;
      if (prevSecret === undefined) delete process.env.LIVEKIT_API_SECRET;
      else process.env.LIVEKIT_API_SECRET = prevSecret;
    }
  });
});
