import { describe, expect, it } from "vitest";
import { lectureIdentityKey, prepareCopiedLectures } from "@/lib/lecture-playlist";

describe("lecture playlist copy & paste", () => {
  it("matches YouTube URLs across short and full formats via video ID", () => {
    expect(lectureIdentityKey({ title: "Day 1", youtubeUrl: "https://youtu.be/dQw4w9WgXcQ" })).toBe(
      lectureIdentityKey({ title: "Renamed Day 1", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12" }),
    );
  });

  it("merges manual lectures and recorded plan videos in chronological order and skips duplicates", () => {
    const now = new Date("2026-12-30T10:00:00Z");
    const res = prepareCopiedLectures({
      sourceLectures: [
        {
          title: "SQL Joins",
          youtubeUrl: "https://youtu.be/aaaaaaaaaaa",
          description: "Inner and left joins",
          tags: ["JOIN", "INNER JOIN"],
          date: "2026-12-20T12:00:00Z",
        },
        {
          title: "SQL Basics",
          youtubeUrl: "https://youtu.be/bbbbbbbbbbb",
          date: "2026-12-10T12:00:00Z",
        },
      ],
      sourcePlanDays: [
        {
          title: "Live Recording: Indexing",
          part: "Performance",
          startedAt: "2026-12-25T12:00:00Z",
          videos: [{ video: "ccccccccccc", at: "2026-12-25T13:00:00Z" }],
        },
      ],
      targetLectures: [
        {
          title: "Existing Basics",
          youtubeUrl: "https://www.youtube.com/watch?v=bbbbbbbbbbb",
          order: 1,
        },
      ],
      skipDuplicates: true,
      preserveDates: true,
      now,
    });

    expect(res.sourceCount).toBe(3);
    expect(res.skippedCount).toBe(1);
    expect(res.toInsert.map((x) => x.title)).toEqual(["SQL Joins", "Live Recording: Indexing"]);
    expect(res.toInsert[1]!.youtubeUrl).toBe("https://youtu.be/ccccccccccc");
    expect(res.toInsert[1]!.moduleTitle).toBe("Performance");
    expect(res.toInsert[0]!.order).toBe(2);
    expect(res.toInsert[1]!.order).toBe(3);
  });

  it("can allow duplicates and reset dates to today when configured", () => {
    const now = new Date("2026-12-30T10:00:00Z");
    const res = prepareCopiedLectures({
      sourceLectures: [{ title: "React Hooks", youtubeUrl: "https://youtu.be/ddddddddddd", date: "2026-11-01T12:00:00Z" }],
      targetLectures: [{ title: "React Hooks", youtubeUrl: "https://youtu.be/ddddddddddd" }],
      skipDuplicates: false,
      preserveDates: false,
      now,
    });

    expect(res.skippedCount).toBe(0);
    expect(res.toInsert).toHaveLength(1);
    expect(res.toInsert[0]!.date.toISOString()).toBe(now.toISOString());
  });
});
