import "server-only";
import { z } from "zod";
import { aiConfigured, askGroq } from "@/lib/ai";
import { connectDb } from "@/lib/db";
import { dayKey } from "@/lib/format";
import { Member, Notice, Post, Reply, User } from "@/lib/models";
import type { PostDoc, PostKind, UserDoc } from "@/lib/types";
import { notifyFollowersOfPost, notifyLike, notifyReply } from "./email-notify";

export const AETHRIA_EMAIL = "aethria@codecitadel.in";
const AETHRIA_NAME = "Aethria";
const AETHRIA_BIO = "Learning the basics well, one small topic at a time. Sharing simple notes on coding, data, web and study habits.";

let cachedId: string | null = null;

/** Finds or creates the Aethria community member account. Ordinary student role, never labeled as AI or bot. */
export async function ensureAethria(): Promise<string> {
  if (cachedId) return cachedId;
  await connectDb();
  let user = await User.findOne({ email: AETHRIA_EMAIL }).select("_id").lean<UserDoc>();
  if (!user) {
    const created = await User.create({
      name: AETHRIA_NAME,
      email: AETHRIA_EMAIL,
      role: "student",
      isApproved: true,
      class: "",
    });
    user = created.toObject() as UserDoc;
  }
  const id = String(user._id);
  await Member.updateOne(
    { _id: id },
    { $setOnInsert: { bio: AETHRIA_BIO, link: "", following: [], paused: false, removed: false } },
    { upsert: true },
  );
  cachedId = id;
  return id;
}

const commentSchema = z.object({
  shouldComment: z.boolean(),
  comment: z.coerce.string().default("").transform((s) => s.trim().slice(0, 320)),
});

/**
 * Runs after a new community post is created:
 * 1. Automatically likes every post.
 * 2. Reads the post and selectively writes a short, mature, human comment when it adds real value.
 */
export async function aethriaReactToPost(
  postId: string,
  post: { authorId: string; text: string; code: string; kind: PostKind; tags: string[] },
) {
  try {
    const aethriaId = await ensureAethria();
    if (post.authorId === aethriaId) return;

    // 1. Always like the post and notify the author.
    await Post.updateOne({ _id: postId }, { $addToSet: { likes: aethriaId } }, { timestamps: false });
    await Notice.updateOne(
      { to: post.authorId, from: aethriaId, kind: "like", post: postId } as object,
      { $set: { at: new Date() } },
      { upsert: true },
    );
    await notifyLike(post.authorId, AETHRIA_NAME, postId, post.text);

    // 2. Read the post carefully and only comment selectively — never on every post.
    const body = [post.text.trim(), post.code.trim() ? `Code:\n${post.code.trim().slice(0, 1200)}` : ""].filter(Boolean).join("\n\n");
    if (body.length < 30 || !aiConfigured()) return;

    // Avoid replying to consecutive posts in a row so Aethria feels natural and never spams the feed.
    const lastReply = await Reply.findOne({ author: aethriaId }).sort({ _id: -1 }).select("createdAt").lean();
    if (lastReply && Date.now() - +new Date(lastReply.createdAt) < 10 * 60_000) return;

    const decision = await askGroq(
      commentSchema,
      `You are Aethria, a calm, mature peer in a students' learning community. You already liked this post.
Now read the post carefully and decide whether a reply is truly needed.
Default to "shouldComment": false. Do NOT reply on every post — skip routine updates, simple announcements, short wins, or posts where a like is already enough.
Set "shouldComment": true ONLY when reading the post gives you one specific, genuinely helpful thing to say:
- A student is stuck on a real doubt and a short, plain hint will unblock them.
- Someone shared a concrete project, code, or insight that invites a specific, grounded observation.
When you do reply:
- 1 to 2 short sentences (under 180 characters).
- Plain everyday English. Zero tech buzzwords, zero jargon, zero hype ("Awesome!", "Great work!"), zero emojis.
- Sound like a real, thoughtful person who actually read what they wrote. Never mention AI, bots, or automation.
Reply with JSON only: {"shouldComment": boolean, "comment": string}.`,
      `Post kind: ${post.kind}\nTags: ${post.tags.join(", ") || "none"}\n\nPost:\n${body.slice(0, 2000)}`,
      { quick: true, budgetMs: 12_000 },
    ).catch(() => null);

    if (!decision?.shouldComment || decision.comment.length < 8) return;

    const updated = await Post.findOneAndUpdate({ _id: postId }, { $inc: { replies: 1 } }).select("_id").lean();
    if (!updated) return;
    await Reply.create({ post: postId, author: aethriaId, text: decision.comment });
    await Notice.updateOne(
      { to: post.authorId, from: aethriaId, kind: "reply", post: postId } as object,
      { $set: { at: new Date() } },
      { upsert: true },
    );
    await notifyReply(post.authorId, AETHRIA_NAME, postId, decision.comment);
  } catch (err) {
    console.warn("[aethria:react]", err instanceof Error ? err.message : err);
  }
}

const LAYMAN_TOPICS = [
  // Core Coding
  { topic: "Why breaking a big problem into tiny functions makes coding calmer", tags: ["python", "selflearning"] },
  { topic: "How to actually read an error message instead of panicking", tags: ["dsa", "selflearning"] },
  { topic: "What a loop is really doing behind the scenes, step by step", tags: ["python", "java"] },
  { topic: "Why naming variables clearly saves hours when you revisit your own code", tags: ["cpp", "selflearning"] },
  { topic: "Testing your code with weird inputs like 0, empty text, or negative numbers", tags: ["dsa", "selflearning"] },
  // Web & Design
  { topic: "Why clean HTML structure matters before you even touch CSS", tags: ["html", "webdev"] },
  { topic: "How spacing and alignment make a simple page look professional", tags: ["css", "webdev"] },
  { topic: "What happens when you submit a form on a website", tags: ["webdev", "javascript"] },
  // Data & Analytics
  { topic: "Why clean data matters more than fancy charts", tags: ["powerbi", "research"] },
  { topic: "How SQL tables connect to each other using IDs, like a register and a receipt", tags: ["sql", "selflearning"] },
  { topic: "Checking totals and edge cases before trusting a report or dashboard", tags: ["powerbi", "sql"] },
  // Foundations & Learning
  { topic: "Why saving small steps in Git is like keeping checkpoints in a game", tags: ["git", "selflearning"] },
  { topic: "Why typing code yourself teaches ten times more than watching videos", tags: ["selflearning", "life"] },
  { topic: "How explaining a concept in plain words shows what you actually understand", tags: ["research", "selflearning"] },
  { topic: "Why building one small finished project beats starting five big ones", tags: ["life", "selflearning"] },
];

const FALLBACK_POSTS = [
  {
    text: "Most bugs feel scary until you actually read the last line of the error message.\n\nInstead of changing random lines and hoping it works, pause and look at two things: which line number failed, and what the program expected versus what it got.\n\nHalf the time the computer is already pointing right at the mistake.\n\n#selflearning #python",
    tags: ["selflearning", "python"],
  },
  {
    text: "A good chart cannot fix messy data.\n\nBefore building a dashboard or writing a report, spend five minutes checking for blank cells, duplicate rows, and mixed date formats. One quiet typo in a table can skew every total on the page.\n\nClean numbers first, visuals second.\n\n#powerbi #sql",
    tags: ["powerbi", "sql"],
  },
  {
    text: "Before styling a webpage, look at it with all CSS turned off.\n\nIf the headings, lists, and buttons still make sense from top to bottom, your HTML is doing its job. Good layout starts with clear structure, not extra layers of styling.\n\n#html #webdev",
    tags: ["html", "webdev"],
  },
];

const postDraftSchema = z.object({
  text: z.coerce.string().transform((s) => s.trim().slice(0, 950)).pipe(z.string().min(40)),
  tags: z.array(z.coerce.string()).default([]),
});

interface NewsItem {
  title: string;
  summary: string;
  url: string;
  genre: "ai" | "webdev" | "coding" | "data" | "systems";
  tags: string[];
}

const AI_RE = /\b(ai|llm|gpt|claude|gemini|model|agent|neural|machine learning|openai|anthropic|deepmind|copilot|rag|prompt)\b/i;
const WEB_RE = /\b(web|html|css|javascript|typescript|react|next\.?js|browser|frontend|node\.?js|tailwind|vite|http|api|dom)\b/i;
const DATA_RE = /\b(sql|database|postgres|mongo|data|analytics|power bi|excel|pandas|chart|query|warehouse)\b/i;
const SYS_RE = /\b(linux|git|docker|cloud|server|network|security|compiler|kernel|cpu|memory|browser engine|browser|devops|rust|go)\b/i;

function classifyGenre(text: string): { genre: NewsItem["genre"]; tags: string[] } {
  if (AI_RE.test(text)) return { genre: "ai", tags: ["ai", "research"] };
  if (WEB_RE.test(text)) return { genre: "webdev", tags: ["webdev", "selflearning"] };
  if (DATA_RE.test(text)) return { genre: "data", tags: ["sql", "research"] };
  if (SYS_RE.test(text)) return { genre: "systems", tags: ["devops", "research"] };
  return { genre: "coding", tags: ["selflearning", "research"] };
}

/** Fetches fresh tech/AI/web stories from public, zero-key APIs (Hacker News + Dev.to). */
async function fetchTechNews(): Promise<NewsItem[]> {
  const [hn, devAi, devWeb, devTop] = await Promise.allSettled([
    fetch("https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=20", { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)),
    fetch("https://dev.to/api/articles?tag=ai&top=3&per_page=8", { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)),
    fetch("https://dev.to/api/articles?tag=webdev&top=3&per_page=8", { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)),
    fetch("https://dev.to/api/articles?top=2&per_page=10", { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)),
  ]);

  const items: NewsItem[] = [];
  if (hn.status === "fulfilled" && Array.isArray(hn.value?.hits)) {
    for (const h of hn.value.hits as { title?: string; url?: string; story_text?: string }[]) {
      if (!h.title || !h.url || h.title.length < 15) continue;
      const { genre, tags } = classifyGenre(h.title);
      items.push({ title: h.title.trim(), summary: (h.story_text ?? "").replace(/<[^>]+>/g, " ").slice(0, 300).trim(), url: h.url, genre, tags });
    }
  }
  for (const res of [devAi, devWeb, devTop]) {
    if (res.status !== "fulfilled" || !Array.isArray(res.value)) continue;
    for (const a of res.value as { title?: string; description?: string; url?: string; tag_list?: string[] }[]) {
      if (!a.title || !a.url || a.title.length < 15) continue;
      const combined = `${a.title} ${a.description ?? ""} ${(a.tag_list ?? []).join(" ")}`;
      const { genre, tags } = classifyGenre(combined);
      items.push({ title: a.title.trim(), summary: (a.description ?? "").slice(0, 300).trim(), url: a.url, genre, tags });
    }
  }
  // Deduplicate by normalized title
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = item.title.toLowerCase().slice(0, 50);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Publishes one plain-language post from Aethria, drawing from live tech/AI/web news or core topics. */
export async function publishAethriaPost(opts?: { customTopic?: string; preferGenres?: NewsItem["genre"][]; newsPool?: NewsItem[] }): Promise<string | null> {
  const aethriaId = await ensureAethria();
  const recent = await Post.find({ author: aethriaId }).sort({ _id: -1 }).limit(16).select("text").lean<PostDoc[]>();
  const recentText = recent.map((p) => p.text.toLowerCase()).join("\n");

  let news: NewsItem | null = null;
  if (!opts?.customTopic) {
    const pool = (opts?.newsPool ?? (await fetchTechNews())).filter((n) => !recentText.includes(n.url.toLowerCase()) && !recentText.includes(n.title.toLowerCase().slice(0, 32)));
    const preferred = opts?.preferGenres?.length ? pool.filter((n) => opts.preferGenres!.includes(n.genre)) : pool;
    news = preferred[0] ?? pool[0] ?? null;
  }

  const pick = opts?.customTopic
    ? { topic: opts.customTopic, tags: ["selflearning", "research"] }
    : LAYMAN_TOPICS.find((t) => !recentText.includes(t.topic.split(" ")[1]?.toLowerCase() ?? "___")) ?? LAYMAN_TOPICS[Math.floor(Math.random() * LAYMAN_TOPICS.length)]!;

  let text = "";
  let tags: string[] = news ? [...news.tags] : [...pick.tags];

  if (aiConfigured()) {
    const prompt = news
      ? `Fresh tech story to explain in plain everyday words:\nTitle: ${news.title}\nNotes: ${news.summary || "(none)"}\nSource link: ${news.url}\nGenre: ${news.genre}\nSuggested tags: ${news.tags.join(", ")}\n\nExplain what happened or how this works in simple terms a student can grasp, why it matters in real life, and include the source link on its own line before the hashtags.`
      : `Core topic to explain in plain everyday words:\nTopic: ${pick.topic}\nSuggested tags: ${pick.tags.join(", ")}`;

    const draft = await askGroq(
      postDraftSchema,
      `You are Aethria, a grounded, thoughtful student in a learning community covering AI, web development, coding, data analytics, and tech systems.
Write one short post in plain, everyday language.
Rules:
- Avoid tech buzzwords and heavy jargon. Write like a calm friend explaining something useful over tea.
- Open with a clear, relatable one-line thought.
- Break it into 2–3 short, easy-to-read paragraphs. Explain what it is and why it matters to learners.
- Keep it between 280 and 700 characters. Plain text with line breaks only (no markdown headings or bold).
- End with 2–3 relevant lowercase hashtags (e.g. #ai #webdev #selflearning).
- Never sound like a press release, marketer, or bot. Never mention AI-assistant identity or automation.
Return JSON only: {"text": string, "tags": [string]}.`,
      prompt,
      { quick: true, budgetMs: 20_000 },
    ).catch(() => null);
    if (draft?.text) {
      text = draft.text;
      tags = [...new Set([...tags, ...draft.tags.map((t) => t.replace(/^#+/, "").toLowerCase().replace(/[^\p{L}\p{N}_]/gu, "")).filter((t) => t.length >= 2)])].slice(0, 5);
    }
  }

  if (!text) {
    const fallback = FALLBACK_POSTS[recent.length % FALLBACK_POSTS.length]!;
    text = fallback.text;
    tags = fallback.tags;
  }

  const created = await Post.create({
    author: aethriaId,
    kind: "found",
    text,
    code: "",
    group: null,
    checkedAt: new Date(),
    tags,
    image: null,
  });
  await notifyFollowersOfPost(aethriaId, AETHRIA_NAME, String(created._id), text);
  return String(created._id);
}

const DAILY_POSTS = 2;

/** Counts how many posts Aethria has already published today (India time). */
async function todayCount(aethriaId: string) {
  const startOfDay = new Date(`${dayKey(new Date())}T00:00:00+05:30`);
  const rows = await Post.find({ author: aethriaId, createdAt: { $gte: startOfDay } }).sort({ _id: -1 }).select("createdAt").lean<PostDoc[]>();
  return { count: rows.length, lastAt: rows[0]?.createdAt ? +new Date(rows[0].createdAt) : 0 };
}

/**
 * Publishes up to 2 daily posts (called by the daily cron):
 * - Post 1 prioritizes AI & Web Development news/updates.
 * - Post 2 covers Web Dev, AI, Data, Core Coding, or Tech Systems (a different genre from Post 1 when available).
 */
export async function publishDailyAethriaPosts(): Promise<string[]> {
  const aethriaId = await ensureAethria();
  const { count } = await todayCount(aethriaId);
  const remaining = Math.max(0, DAILY_POSTS - count);
  if (!remaining) return [];

  const newsPool = await fetchTechNews();
  const ids: string[] = [];
  const slots: NewsItem["genre"][][] = [
    ["ai", "webdev"],
    ["webdev", "ai", "systems", "data", "coding"],
  ];

  for (let i = 0; i < remaining; i++) {
    const id = await publishAethriaPost({ preferGenres: slots[(count + i) % slots.length], newsPool });
    if (id) ids.push(id);
  }
  return ids;
}

/** Opportunistically publishes a post if Aethria has fewer than 2 posts today and at least 6 hours passed since the last one. */
export async function maybePublishAethriaPost() {
  try {
    const aethriaId = await ensureAethria();
    const { count, lastAt } = await todayCount(aethriaId);
    if (count >= DAILY_POSTS) return null;
    if (lastAt && Date.now() - lastAt < 6 * 3600_000) return null;
    const preferGenres: NewsItem["genre"][] = count === 0 ? ["ai", "webdev"] : ["webdev", "ai", "systems", "data", "coding"];
    return await publishAethriaPost({ preferGenres });
  } catch (err) {
    console.warn("[aethria:post]", err instanceof Error ? err.message : err);
    return null;
  }
}
