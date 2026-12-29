import { onSite, plainText } from "./aethria";
import type { ArtName } from "./roadmaps";

/** The seven parts of the tech world Aethria watches. `tags` are the community topics its posts get. */
export const DOMAINS = [
  { id: "web", name: "Web development", art: "browser", tags: ["webdev"] }, { id: "ai", name: "AI", art: "robot", tags: ["ai"] },
  { id: "security", name: "Cyber security", art: "server", tags: ["research"] }, { id: "jobs", name: "Hiring and careers", art: "trophy", tags: ["life"] },
  { id: "hardware", name: "Hardware and robotics", art: "chip", tags: ["research"] }, { id: "space", name: "Space", art: "rocket", tags: ["research"] },
  { id: "marketing", name: "Digital marketing and SEO", art: "chart", tags: ["selflearning"] },
] as const satisfies { id: string; name: string; art: ArtName; tags: string[] }[];
export type Domain = (typeof DOMAINS)[number]["id"];
export const domainOf = (id: string) => DOMAINS.find((d) => d.id === id) ?? DOMAINS[0];

/** `official` means the news is about the people who wrote it: React writing about React. `only` keeps the stories that belong, from a feed about more things. */
export interface FeedOf { domain: Domain; url: string; site: string; name: string; official?: boolean; only?: RegExp; /** Good, but only when nothing better came in. */ spare?: boolean }
const HIRING = /\b(hir(e|es|ing)|jobs?|intern(ship)?s?|recruit\w*|campus|freshers?|placements?|layoffs?|lay(s|ing)? off|salar(y|ies)|workforce|headcount|skills?|talent|careers?|gcc)\b/i;
const TECH = /\b(it|tech\w*|software|ai|engineers?|data|developers?|cyber|cloud|digital|startups?|gccs?|tcs|infosys|wipro|google|microsoft|amazon|coding|freshers?|interns?)\b/i;
const PARTS = /\b(chips?|gpus?|cpus?|processors?|ssds?|ram|ddr\d|nvidia|amd|intel|arm|risc-v|robot\w*|drones?|memory|motherboards?|laptops?|semiconductors?|tsmc|raspberry|quantum|fab|wafers?|batter(y|ies)|supercomputers?)\b/i;
const f = (domain: Domain, url: string, site: string, name: string, more: Pick<FeedOf, "official" | "only" | "spare"> = {}): FeedOf => ({ domain, url, site, name, ...more });
/** Only these fixed addresses are ever read. Each was opened and checked by hand. */
export const FEEDS: FeedOf[] = [
  f("web", "https://react.dev/rss.xml", "react.dev", "React", { official: true }), f("web", "https://nodejs.org/en/feed/blog.xml", "nodejs.org", "Node.js", { official: true }), f("web", "https://developer.chrome.com/static/blog/feed.xml", "developer.chrome.com", "Chrome for Developers", { official: true }), f("web", "https://web.dev/static/blog/feed.xml", "web.dev", "web.dev"), f("web", "https://github.blog/feed/", "blog.github.com", "GitHub", { official: true }), f("web", "https://feed.infoq.com/", "infoq.com", "InfoQ"), f("web", "https://stackoverflow.blog/feed/", "stackoverflow.blog", "Stack Overflow"),
  f("ai", "https://openai.com/news/rss.xml", "openai.com", "OpenAI", { official: true }), f("ai", "https://blog.google/technology/ai/rss/", "blog.google", "Google", { official: true }), f("ai", "https://news.mit.edu/rss/topic/artificial-intelligence2", "news.mit.edu", "MIT News", { official: true }), f("ai", "https://techcrunch.com/category/artificial-intelligence/feed/", "techcrunch.com", "TechCrunch"), f("ai", "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", "theverge.com", "The Verge"),
  f("security", "https://www.cisa.gov/cybersecurity-advisories/all.xml", "cisa.gov", "CISA", { official: true }), f("security", "https://www.bleepingcomputer.com/feed/", "bleepingcomputer.com", "BleepingComputer"), f("security", "https://feeds.feedburner.com/TheHackersNews", "thehackernews.com", "The Hacker News"), f("security", "https://krebsonsecurity.com/feed/", "krebsonsecurity.com", "Krebs on Security"), f("security", "https://isc.sans.edu/rssfeed_full.xml", "sans.edu", "SANS"),
  f("jobs", "https://economictimes.indiatimes.com/jobs/rssfeeds/107115.cms", "indiatimes.com", "The Economic Times", { only: TECH }), f("jobs", "https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms", "indiatimes.com", "The Economic Times", { only: HIRING }), f("jobs", "https://inc42.com/feed/", "inc42.com", "Inc42", { only: HIRING }), f("jobs", "https://www.livemint.com/rss/technology", "livemint.com", "Mint", { only: HIRING }),
  f("hardware", "https://spectrum.ieee.org/feeds/topic/robotics.rss", "ieee.org", "IEEE Spectrum"), f("hardware", "https://spectrum.ieee.org/feeds/topic/semiconductors.rss", "ieee.org", "IEEE Spectrum"), f("hardware", "https://www.tomshardware.com/feeds/all", "tomshardware.com", "Tom's Hardware", { only: PARTS }), f("hardware", "https://www.raspberrypi.com/news/feed/", "raspberrypi.com", "Raspberry Pi", { official: true }), f("hardware", "https://blogs.nvidia.com/feed/", "nvidia.com", "NVIDIA", { official: true }), f("hardware", "https://hackaday.com/blog/feed/", "hackaday.com", "Hackaday", { spare: true }),
  f("space", "https://www.nasa.gov/feed/", "nasa.gov", "NASA", { official: true }), f("space", "https://spacenews.com/feed/", "spacenews.com", "SpaceNews"), f("space", "https://arstechnica.com/space/feed/", "arstechnica.com", "Ars Technica"), f("space", "https://phys.org/rss-feed/space-news/", "phys.org", "Phys.org"), f("space", "https://www.thehindu.com/sci-tech/science/feeder/default.rss", "thehindu.com", "The Hindu", { only: /\b(isro|nasa|satellites?|rockets?|space\w*|gaganyaan|chandrayaan|aditya|orbit|moon|mars|launch|astronauts?|telescopes?)\b/i }),
  f("marketing", "https://feeds.feedburner.com/blogspot/amDG", "developers.google.com", "Google Search Central", { official: true }), f("marketing", "https://www.searchenginejournal.com/feed/", "searchenginejournal.com", "Search Engine Journal"), f("marketing", "https://www.seroundtable.com/index.xml", "seroundtable.com", "Search Engine Roundtable"), f("marketing", "https://moz.com/posts/rss/blog", "moz.com", "Moz"), f("marketing", "https://ahrefs.com/blog/feed/", "ahrefs.com", "Ahrefs"),
];

export interface Found { domain: Domain; title: string; about: string; url: string; from: string; official: boolean; spare?: boolean; at: number }
/** Adverts, shopping and anything a school wouldn't put on its board. */
const JUNK = /\b(deals?|coupons?|discount|sale|black friday|cyber monday|gift guide|save \$?\d+|\d+% off|sponsored|webinar|podcast|newsletter|giveaway|best .{0,30}(20\d\d|to buy)|hands-on|horoscope|weekly roundup|week in review|open thread|casino|betting|porn\w*|sex\w*|nude\w*|murder\w*|suicid\w*|rape\w*)\b/i;
const DAY = 86_400_000;
/** WordPress puts this line under every story. */
const FOOT = /\s*The post .{0,300} (appeared first on|first appeared on) .*$/;
/** The newest stories of one feed. Only links on the feed's own site are kept, and nothing from the future or older than `days`. */
export function readNews(xml: string, feed: FeedOf, now: number, days = 4): Found[] {
  return (xml.slice(0, 600_000).match(/<(item|entry)[\s>][\s\S]*?<\/\1>/g) ?? []).slice(0, 40).flatMap((x) => {
    const tag = (n: string) => plainText(x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`))?.[1] ?? "");
    const url = onSite(tag("feedburner:origLink") || tag("link") || x.match(/<link[^>]*\shref="([^"]+)"/)?.[1] || "", feed.site), title = tag("title").slice(0, 200), about = [tag("description") || tag("summary"), tag("content:encoded") || tag("content")].sort((a, b) => b.length - a.length)[0]!.replace(FOOT, "").slice(0, 1200), at = Date.parse(tag("pubDate") || tag("published") || tag("updated"));
    if (!url || title.length < 12 || about.length < 60 || !(at > now - days * DAY && at < now + DAY / 4) || JUNK.test(title) || (feed.only && !feed.only.test(title))) return [];
    return [{ domain: feed.domain, title, about, url, from: feed.name, official: Boolean(feed.official), ...(feed.spare && { spare: true }), at }];
  });
}

const SMALL = new Set("the a an of to in on for and or with by at from is are was be as it its this that how why what new now you your has have will can after over into more than about says said gets".split(" "));
const keys = (s: string) => new Set((s.toLowerCase().match(/[a-z0-9][a-z0-9.+#-]*/g) ?? []).map((w) => w.replace(/\.$|'s$/, "")).filter((w) => w.length > 1 && !SMALL.has(w)));
/** True when two headlines tell the same story: most of the shorter one's words are in the other. */
export function sameStory(a: string, b: string) {
  const x = keys(a), y = keys(b), n = [...x].filter((w) => y.has(w)).length;
  return n >= 4 && n / Math.min(x.size, y.size) >= 0.5;
}
export interface Chosen extends Found { also: { from: string; url: string }[] }
/**
 * Chooses the best stories without asking any AI: one card for the same story from many places, then the freshest, the ones
 * more than one newsroom reports, and the ones that come from the source itself. At most `each` from a domain, and never two from one site.
 */
export function choose(found: Found[], known: string[], now: number, each = 1): Chosen[] {
  const groups: Found[][] = [];
  for (const s of found) { if (known.some((k) => k === s.url || sameStory(k, s.title))) continue; const g = groups.find((l) => l.some((o) => o.url === s.url || sameStory(o.title, s.title))); if (g) g.push(s); else groups.push([s]); }
  const ranked = groups.map((g) => {
    const first = [...g].sort((a, b) => Number(b.official) - Number(a.official) || b.about.length - a.about.length)[0]!, others = [...new Map(g.filter((s) => s.from !== first.from).map((s) => [s.from, { from: s.from, url: s.url }])).values()].slice(0, 3);
    return { ...first, also: others, score: others.length * 3 + (first.official ? 1.5 : 0) - (first.spare ? 2 : 0) + (first.about.length > 300 ? 0.5 : 0) - (now - first.at) / DAY };
  }).sort((a, b) => b.score - a.score);
  return DOMAINS.flatMap((d) => { const sites = new Set<string>(); return ranked.filter((s) => s.domain === d.id && !sites.has(s.from) && sites.add(s.from)).slice(0, each); }).map(({ score: _, ...s }) => s);
}

/**
 * True when nothing in `said` is new: every number, and every name inside a sentence, is also in what the source wrote.
 * An AI that adds a figure or a company of its own is caught here, without asking a second AI.
 */
export function grounded(said: string, source: string) {
  const low = source.toLowerCase().replace(/(\d),(?=\d)/g, "$1"), own = said.replace(/(\d),(?=\d)/g, "$1");
  if ((own.match(/\d+(\.\d+)?/g) ?? []).some((n) => !new RegExp(`(?<![\\d.])${n.replace(".", "\\.")}(?!\\d)`).test(low))) return false;
  return !(own.match(/(?<=[a-z,;:'’)] )[A-Z][\w-]{2,}/g) ?? []).some((w) => !low.includes(w.toLowerCase().replace(/s$/, "")));
}
/** For looser writing, such as a post in Hinglish: names may differ, but a figure may not be made up. */
export const noNewNumbers = (said: string, source: string) => grounded((said.match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/[.,]$/, "")).join(" "), source);

/** Window for "News of the hour" on the student dashboard: the last two hours. */
export const NEWS_HOUR_WINDOW_MS = 2 * 3_600_000;

export interface RankableNews {
  official: boolean;
  also: readonly unknown[];
  why?: string;
  at: string | Date | number;
  found?: string | Date | number;
}

/**
 * Picks the peak, most important tech story for "News of the hour":
 * 1. Prefer stories published or picked up within the last 2 hours.
 * 2. Within that window (or the broader fallback pool if the last 2 hours were quiet),
 *    rank by multi-newsroom coverage, official primary source, actionable takeaway, and freshness.
 */
export function pickNewsOfTheHour<T extends RankableNews>(items: readonly T[], now = Date.now()): { item: T; inWindow: boolean } | null {
  if (!items.length) return null;
  const ts = (v: string | Date | number | undefined) => (v === undefined ? 0 : typeof v === "number" ? v : +new Date(v));
  const recent = items.filter((s) => now - Math.max(ts(s.at), ts(s.found)) <= NEWS_HOUR_WINDOW_MS);
  const inWindow = recent.length > 0;
  const pool = inWindow ? recent : items;
  const score = (s: T) => {
    const ageHours = Math.max(0, (now - ts(s.at)) / 3_600_000);
    return s.also.length * 3 + (s.official ? 2 : 0) + (s.why ? 0.5 : 0) - ageHours * (inWindow ? 0.25 : 0.08);
  };
  const best = [...pool].sort((a, b) => score(b) - score(a) || ts(b.at) - ts(a.at))[0]!;
  return { item: best, inWindow };
}
