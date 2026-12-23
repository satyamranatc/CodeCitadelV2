const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();
/** Chapters whose name or subject holds every word that was typed. The ones that start with it come first. `titles` is "subject/chapter" to "Subject: Chapter". */
export function findChapters(titles: Record<string, string>, typed: string, most = 6) {
  const q = plain(typed); if (q.length < 2) return [];
  const words = q.split(" ");
  return Object.entries(titles).flatMap(([path, full]) => {
    const cut = full.indexOf(": "), subject = full.slice(0, cut), title = full.slice(cut + 2), t = ` ${plain(title)}`, s = ` ${plain(subject)}`;
    if (!words.every((w) => t.includes(w) || s.includes(w))) return [];
    // A word that begins like this beats letters in the middle, and the chapter's own name beats the subject's.
    return [{ path, subject, title, rank: t.startsWith(` ${q}`) ? 0 : words.every((w) => t.includes(` ${w}`)) ? 1 : words.every((w) => t.includes(w)) ? 2 : 3 }];
  }).sort((a, b) => a.rank - b.rank).slice(0, most);
}
