import { afterEach, describe, expect, it, vi } from "vitest";
import { startResumableUpload, YOUTUBE_UPLOAD_URL, YouTubeError } from "@/lib/youtube";

vi.mock("server-only", () => ({}));

describe("startResumableUpload", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("initiates an Unlisted resumable upload with Origin bound for browser CORS PUTs", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const sessionUri = `${YOUTUBE_UPLOAD_URL}?uploadType=resumable&upload_id=sess-123`;
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(null, { status: 200, headers: { location: sessionUri } });
    });

    const out = await startResumableUpload({
      access: "access-token-1",
      title: "SQL <Evening> — 2026-12-29",
      description: "Class recording",
      size: 12_345_678,
      mimeType: "video/mp4",
      origin: "https://www.codecitadel.in",
    });

    expect(out).toBe(sessionUri);
    expect(calls).toHaveLength(1);
    const { url, init } = calls[0]!;
    expect(url).toContain("uploadType=resumable");
    expect(url).toContain("notifySubscribers=false");
    const headers = init.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer access-token-1");
    expect(headers.origin).toBe("https://www.codecitadel.in");
    expect(headers["x-upload-content-length"]).toBe("12345678");
    expect(headers["x-upload-content-type"]).toBe("video/mp4");

    const body = JSON.parse(String(init.body));
    expect(body.snippet.title).toBe("SQL Evening — 2026-12-29");
    expect(body.snippet.categoryId).toBe("27");
    expect(body.status.privacyStatus).toBe("unlisted");
    expect(body.status.selfDeclaredMadeForKids).toBe(false);
  });

  it("maps YouTube quota, auth, and missing/untrusted location errors cleanly", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json({ error: { errors: [{ reason: "quotaExceeded" }] } }, { status: 403 }),
    );
    await expect(
      startResumableUpload({ access: "a", title: "T", description: "D", size: 20_000, mimeType: "video/mp4", origin: "https://site.example" }),
    ).rejects.toMatchObject({ why: "quota" });

    vi.stubGlobal("fetch", async () =>
      new Response(null, { status: 200, headers: { location: "https://evil.example/upload" } }),
    );
    await expect(
      startResumableUpload({ access: "a", title: "T", description: "D", size: 20_000, mimeType: "video/webm", origin: "https://site.example" }),
    ).rejects.toBeInstanceOf(YouTubeError);
  });
});
