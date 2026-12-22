import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Official Google Meet REST API v2 & OAuth 2.0 helper.
 * - Uses official endpoints only (no unsupported iframe or unofficial hacks).
 * - Encrypts OAuth tokens at rest with AES-256-GCM.
 * - Signs OAuth state with HMAC-SHA256 to prevent CSRF.
 *
 * Required env vars:
 *   GOOGLE_CLIENT_ID
 *   GOOGLE_CLIENT_SECRET
 *   APP_BASE_URL (or NEXT_PUBLIC_APP_URL) -> callback is `${base}/api/integrations/google/callback`
 * Optional:
 *   GOOGLE_TOKEN_SECRET (falls back to AUTH0_SECRET)
 *   GOOGLE_WEBHOOK_SECRET (for Google Workspace Events / Pub/Sub push verification)
 */

export const GOOGLE_MEET_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/meetings.space.created",
  "https://www.googleapis.com/auth/meetings.space.readonly",
] as const;

export function googleMeetConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function googleCallbackUrl(origin?: string): string {
  const base = (origin || process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}/api/integrations/google/callback`;
}

function secretMaterial(): Buffer {
  const raw = process.env.GOOGLE_TOKEN_SECRET || process.env.AUTH0_SECRET || "dev-only-insecure-key";
  return createHash("sha256").update(raw).digest();
}

/** Encrypts a token string with AES-256-GCM for storage in MongoDB. */
export function encryptToken(plain: string): string {
  if (!plain) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretMaterial(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${enc.toString("base64url")}`;
}

/** Decrypts an AES-256-GCM token string stored in MongoDB. */
export function decryptToken(payload: string): string {
  if (!payload) return "";
  const parts = payload.split(".");
  if (parts.length !== 3) return "";
  try {
    const [ivB64, tagB64, dataB64] = parts;
    const decipher = createDecipheriv("aes-256-gcm", secretMaterial(), Buffer.from(ivB64!, "base64url"));
    decipher.setAuthTag(Buffer.from(tagB64!, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(dataB64!, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

export interface OAuthStatePayload {
  userId: string;
  classId: string;
  exp: number;
}

/** Creates an HMAC-signed OAuth state parameter valid for 15 minutes. */
export function signOAuthState(userId: string, classId: string, ttlMs = 15 * 60_000): string {
  const payload: OAuthStatePayload = { userId, classId, exp: Date.now() + ttlMs };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secretMaterial()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

/** Verifies and decodes an HMAC-signed OAuth state parameter. */
export function verifyOAuthState(state: string): OAuthStatePayload | null {
  const parts = state.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expected = createHmac("sha256", secretMaterial()).update(body).digest();
  const actual = Buffer.from(sig, "base64url");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as OAuthStatePayload;
    if (!parsed.userId || !parsed.classId || typeof parsed.exp !== "number" || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Builds the Google OAuth 2.0 consent URL for connecting a teacher/admin account. */
export function buildGoogleOAuthUrl(state: string, origin?: string): string {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) throw new Error("GOOGLE_CLIENT_ID is not configured.");
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: googleCallbackUrl(origin),
    response_type: "code",
    scope: GOOGLE_MEET_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
  id_token?: string;
}

export async function exchangeGoogleCode(code: string, origin?: string): Promise<GoogleTokenResponse> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: googleCallbackUrl(origin),
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`Google OAuth token exchange failed (${res.status}): ${err.slice(0, 200)}`);
  }
  return (await res.json()) as GoogleTokenResponse;
}

export async function refreshGoogleAccessToken(refreshToken: string): Promise<GoogleTokenResponse> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`Google OAuth refresh failed (${res.status}): ${err.slice(0, 200)}`);
  }
  return (await res.json()) as GoogleTokenResponse;
}

export async function fetchGoogleEmail(accessToken: string): Promise<string> {
  const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return "";
  const data = (await res.json().catch(() => ({}))) as { email?: string };
  return data.email ?? "";
}

/* ---- Google Meet REST API v2 ---- */

export interface GoogleMeetSpace {
  name: string;        // "spaces/{space}"
  meetingUri: string;  // "https://meet.google.com/xxx-xxxx-xxx"
  meetingCode: string; // "xxx-xxxx-xxx"
}

export async function createMeetSpace(accessToken: string): Promise<GoogleMeetSpace> {
  const res = await fetch("https://meet.googleapis.com/v2/spaces", {
    method: "POST",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`Google Meet space creation failed (${res.status}): ${err.slice(0, 240)}`);
  }
  const data = (await res.json()) as Partial<GoogleMeetSpace>;
  if (!data.name || !data.meetingUri) throw new Error("Google Meet API returned an incomplete space response.");
  return { name: data.name, meetingUri: data.meetingUri, meetingCode: data.meetingCode ?? "" };
}

export async function getMeetSpace(accessToken: string, spaceName: string): Promise<GoogleMeetSpace | null> {
  const clean = spaceName.replace(/^\/+/, "");
  const res = await fetch(`https://meet.googleapis.com/v2/${clean}`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`Google Meet space lookup failed (${res.status}): ${err.slice(0, 240)}`);
  }
  const data = (await res.json()) as Partial<GoogleMeetSpace>;
  if (!data.name || !data.meetingUri) return null;
  return { name: data.name, meetingUri: data.meetingUri, meetingCode: data.meetingCode ?? "" };
}

export interface MeetConferenceRecord {
  name: string; // "conferenceRecords/{id}"
  startTime?: string;
  endTime?: string;
  space?: string;
}

export interface MeetParticipantRecord {
  name: string;
  earliestStartTime?: string;
  latestEndTime?: string;
  signedinUser?: { user?: string; displayName?: string };
  anonymousUser?: { displayName?: string };
}

export async function listConferenceRecords(
  accessToken: string,
  spaceName: string,
): Promise<{ records: MeetConferenceRecord[]; supported: boolean; reason?: string }> {
  const filter = encodeURIComponent(`space.name="${spaceName}"`);
  const res = await fetch(`https://meet.googleapis.com/v2/conferenceRecords?filter=${filter}&pageSize=5`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 403 || res.status === 401) {
    return {
      records: [],
      supported: false,
      reason: "Google Meet conference records require a Google Workspace account with meetings.space.readonly permission.",
    };
  }
  if (!res.ok) {
    return { records: [], supported: false, reason: `Google Meet API returned HTTP ${res.status}.` };
  }
  const data = (await res.json()) as { conferenceRecords?: MeetConferenceRecord[] };
  return { records: data.conferenceRecords ?? [], supported: true };
}

export async function listConferenceParticipants(
  accessToken: string,
  conferenceRecordName: string,
): Promise<{ participants: MeetParticipantRecord[]; supported: boolean; reason?: string }> {
  const clean = conferenceRecordName.replace(/^\/+/, "");
  const res = await fetch(`https://meet.googleapis.com/v2/${clean}/participants?pageSize=100`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 403 || res.status === 401) {
    return {
      participants: [],
      supported: false,
      reason: "Participant verification requires a Google Workspace account with Meet participant access.",
    };
  }
  if (!res.ok) {
    return { participants: [], supported: false, reason: `Google Meet participants API returned HTTP ${res.status}.` };
  }
  const data = (await res.json()) as { participants?: MeetParticipantRecord[] };
  return { participants: data.participants ?? [], supported: true };
}

/**
 * Strips any sensitive fields (meetingUri, meetingCode, tokens) so classroom status
 * responses never leak raw Google Meet links to clients or public endpoints.
 */
export function safeMeetStatus(
  space: { spaceName?: string; configuredAt?: Date | null; lastCheckedAt?: Date | null } | null | undefined,
  auth: { googleEmail?: string; connectedAt?: Date | null } | null | undefined,
) {
  return {
    envReady: googleMeetConfigured(),
    provider: "google-meet" as const,
    configured: Boolean(space?.spaceName),
    spaceName: space?.spaceName ? space.spaceName : null,
    configuredAt: space?.configuredAt ? new Date(space.configuredAt).toISOString() : null,
    lastCheckedAt: space?.lastCheckedAt ? new Date(space.lastCheckedAt).toISOString() : null,
    googleConnected: Boolean(auth?.googleEmail),
    googleEmail: auth?.googleEmail ?? null,
  };
}
