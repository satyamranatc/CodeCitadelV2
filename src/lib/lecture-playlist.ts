import { youtubeId } from "./format";

export interface SourceLectureItem {
  title: string;
  description?: string;
  youtubeUrl?: string;
  notesUrl?: string;
  moduleTitle?: string;
  tags?: string[];
  date?: Date | string;
  order?: number;
}

export interface SourcePlanDay {
  title: string;
  part?: string;
  startedAt?: Date | string | null;
  doneAt?: Date | string | null;
  videos?: { video: string; at: Date | string; name?: string }[];
}

export interface PreparedLecture {
  title: string;
  description: string;
  youtubeUrl: string;
  notesUrl: string;
  moduleTitle: string;
  tags: string[];
  date: Date;
  order: number;
  createdAt: Date;
}

/** Normalized dedupe key: matches by YouTube video ID if present, else normalized URL + title, else title. */
export function lectureIdentityKey(item: { title?: string; youtubeUrl?: string }): string {
  const url = (item.youtubeUrl ?? "").trim();
  const yt = url ? youtubeId(url) : null;
  if (yt) return `yt:${yt}`;
  const cleanTitle = (item.title ?? "").trim().toLowerCase();
  if (url) return `url:${url.toLowerCase()}|${cleanTitle}`;
  return `title:${cleanTitle}`;
}

/**
 * Combines a source classroom's added lectures and recorded live-class plan videos,
 * sorts them chronologically (oldest -> newest) so playlist order stays natural,
 * filters out duplicates already present in the target classroom when requested,
 * and returns ready-to-insert `Batch.lectures` subdocuments.
 */
export function prepareCopiedLectures({
  sourceLectures,
  sourcePlanDays = [],
  targetLectures = [],
  skipDuplicates = true,
  preserveDates = true,
  now = new Date(),
}: {
  sourceLectures: SourceLectureItem[];
  sourcePlanDays?: SourcePlanDay[];
  targetLectures?: { title?: string; youtubeUrl?: string; order?: number }[];
  skipDuplicates?: boolean;
  preserveDates?: boolean;
  now?: Date;
}): { toInsert: PreparedLecture[]; skippedCount: number; sourceCount: number } {
  const combined: {
    title: string;
    description: string;
    youtubeUrl: string;
    notesUrl: string;
    moduleTitle: string;
    tags: string[];
    date: Date;
    sourceOrder: number;
  }[] = [];

  sourceLectures.forEach((l, idx) => {
    const title = (l.title ?? "").trim();
    if (!title) return;
    combined.push({
      title: title.slice(0, 200),
      description: (l.description ?? "").trim().slice(0, 4000),
      youtubeUrl: (l.youtubeUrl ?? "").trim().slice(0, 1000),
      notesUrl: (l.notesUrl ?? "").trim().slice(0, 1000),
      moduleTitle: (l.moduleTitle ?? "").trim().slice(0, 300),
      tags: [...new Set((l.tags ?? []).map((t) => t.trim()).filter(Boolean))].slice(0, 80),
      date: l.date ? new Date(l.date) : now,
      sourceOrder: typeof l.order === "number" ? l.order : idx,
    });
  });

  // Include recorded syllabus-day videos (if not already present in sourceLectures by video ID)
  const seenSource = new Set(combined.map(lectureIdentityKey));
  for (const d of sourcePlanDays) {
    const vids = d.videos ?? [];
    vids.forEach((v, i) => {
      const youtubeUrl = v.video ? `https://youtu.be/${v.video}` : "";
      if (!youtubeUrl) return;
      const title =
        vids.length > 1 && v.name?.trim()
          ? `${d.title} — ${v.name.trim()}`
          : d.title;
      const candidate = { title, youtubeUrl };
      const key = lectureIdentityKey(candidate);
      if (seenSource.has(key)) return;
      seenSource.add(key);
      combined.push({
        title: title.trim().slice(0, 200),
        description: "",
        youtubeUrl,
        notesUrl: "",
        moduleTitle: (d.part ?? "").trim().slice(0, 300),
        tags: [],
        date: new Date(d.startedAt ?? d.doneAt ?? v.at ?? now),
        sourceOrder: combined.length + i,
      });
    });
  }

  // Chronological order so playlist preserves lecture sequence
  combined.sort((a, b) => +a.date - +b.date || a.sourceOrder - b.sourceOrder);

  const existingKeys = new Set(targetLectures.map(lectureIdentityKey));
  const baseOrder =
    targetLectures.reduce((m, l) => Math.max(m, typeof l.order === "number" ? l.order : 0), targetLectures.length);

  const toInsert: PreparedLecture[] = [];
  let skippedCount = 0;

  for (const item of combined) {
    const key = lectureIdentityKey(item);
    if (skipDuplicates && existingKeys.has(key)) {
      skippedCount++;
      continue;
    }
    existingKeys.add(key);
    toInsert.push({
      title: item.title,
      description: item.description,
      youtubeUrl: item.youtubeUrl,
      notesUrl: item.notesUrl,
      moduleTitle: item.moduleTitle,
      tags: item.tags,
      date: preserveDates ? item.date : now,
      order: baseOrder + toInsert.length + 1,
      createdAt: now,
    });
  }

  return { toInsert, skippedCount, sourceCount: combined.length };
}
