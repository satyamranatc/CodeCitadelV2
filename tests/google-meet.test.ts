import { describe, expect, it } from "vitest";
import {
  buildGoogleOAuthUrl,
  decryptToken,
  encryptToken,
  GOOGLE_MEET_SCOPES,
  safeMeetStatus,
  signOAuthState,
  verifyOAuthState,
} from "@/lib/google-meet";

describe("Google Meet OAuth, token encryption, and safe status", () => {
  it("encrypts and decrypts OAuth tokens with AES-256-GCM", () => {
    const token = "ya29.a0AfH6SMBx-secret-access-token";
    const enc = encryptToken(token);
    expect(enc).not.toContain(token);
    expect(enc.split(".")).toHaveLength(3);
    expect(decryptToken(enc)).toBe(token);
    // Tampered ciphertext fails closed
    expect(decryptToken(`${enc.slice(0, -2)}xx`)).toBe("");
  });

  it("signs, verifies, and rejects tampered or expired OAuth state", () => {
    const state = signOAuthState("user-123", "6b1fe65b87f008b5172b35de", 60_000);
    const parsed = verifyOAuthState(state);
    expect(parsed).toMatchObject({ userId: "user-123", classId: "6b1fe65b87f008b5172b35de" });

    // Tampering signature is rejected
    expect(verifyOAuthState(`${state}a`)).toBeNull();

    // Expired state is rejected
    const expired = signOAuthState("user-123", "6b1fe65b87f008b5172b35de", -1000);
    expect(verifyOAuthState(expired)).toBeNull();
  });

  it("builds a valid Google OAuth 2.0 URL with official Meet scopes", () => {
    const prev = process.env.GOOGLE_CLIENT_ID;
    process.env.GOOGLE_CLIENT_ID = "test-client-id.apps.googleusercontent.com";
    try {
      const url = new URL(buildGoogleOAuthUrl("signed.state"));
      expect(url.origin).toBe("https://accounts.google.com");
      expect(url.pathname).toBe("/o/oauth2/v2/auth");
      expect(url.searchParams.get("access_type")).toBe("offline");
      expect(url.searchParams.get("state")).toBe("signed.state");
      const scopes = url.searchParams.get("scope") ?? "";
      for (const s of GOOGLE_MEET_SCOPES) expect(scopes).toContain(s);
    } finally {
      if (prev === undefined) delete process.env.GOOGLE_CLIENT_ID;
      else process.env.GOOGLE_CLIENT_ID = prev;
    }
  });

  it("never leaks raw meetingUri, meetingCode, or tokens in safeMeetStatus", () => {
    const status = safeMeetStatus(
      {
        spaceName: "spaces/abc123",
        configuredAt: new Date("2026-12-22T10:00:00Z"),
        lastCheckedAt: new Date("2026-12-22T12:00:00Z"),
        // Simulate extra fields from a Mongoose lean document
        ...({ meetingUri: "https://meet.google.com/abc-defg-hij", meetingCode: "abc-defg-hij" } as object),
      },
      {
        googleEmail: "teacher@theprimestep.com",
        ...({ accessTokenEnc: "secret", refreshTokenEnc: "secret" } as object),
      },
    );
    const serialized = JSON.stringify(status);
    expect(status.configured).toBe(true);
    expect(status.googleConnected).toBe(true);
    expect(serialized).not.toContain("meet.google.com");
    expect(serialized).not.toContain("abc-defg-hij");
    expect(serialized).not.toContain("accessTokenEnc");
    expect(serialized).not.toContain("refreshTokenEnc");
  });
});
