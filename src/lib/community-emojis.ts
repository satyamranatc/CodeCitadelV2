import type { ArtName } from "./roadmaps";

export type CustomEmojiKind =
  | { kind: "brand" }
  | { kind: "aethria"; mood: "calm" | "love" | "star" | "cool" | "wink" | "hop" | "think" | "startled" | "sleep" | "dizzy" | "sing" }
  | { kind: "code"; logoName: string }
  | { kind: "art"; art: ArtName }
  | { kind: "own"; art: OwnArt };

/** Drawn only as an emoji, in emoji-art.tsx. The rest are the characters of the roadmap. */
export type OwnArt = "lock" | "shield" | "fire" | "bulb" | "heart" | "star" | "party" | "check" | "thumb" | "clap" | "crown" | "gold" | "silver" | "bronze";

export interface CustomEmojiDef {
  code: string;
  label: string;
  group: "citadel" | "tech" | "mascots";
  spec: CustomEmojiKind;
  /** The system emojis it stands in for. Only those that mean the same: a sad face never becomes a happy one. */
  is?: readonly string[];
}

/**
 * CodeCitadel's own custom logo & mascot emoji library.
 * Stored cleanly in posts & comments as `:code:` shortcodes and rendered inline as crisp SVGs.
 */
export const CUSTOM_EMOJIS: readonly CustomEmojiDef[] = [
  // CodeCitadel & Aethria
  { code: "citadel", label: "CodeCitadel", group: "citadel", spec: { kind: "brand" }, is: ["🏰"] },
  { code: "aethria", label: "Aethria", group: "citadel", spec: { kind: "aethria", mood: "calm" }, is: ["🙂", "😊", "😀", "😃", "☺️", "😇"] },
  { code: "aethria_love", label: "Aethria Love", group: "citadel", spec: { kind: "aethria", mood: "love" }, is: ["🥰", "😍", "😘"] },
  { code: "aethria_star", label: "Aethria Star", group: "citadel", spec: { kind: "aethria", mood: "star" }, is: ["🤩"] },
  { code: "aethria_cool", label: "Aethria Cool", group: "citadel", spec: { kind: "aethria", mood: "cool" }, is: ["😎"] },
  { code: "aethria_wink", label: "Aethria Wink", group: "citadel", spec: { kind: "aethria", mood: "wink" }, is: ["😉"] },
  { code: "aethria_hop", label: "Aethria Yay", group: "citadel", spec: { kind: "aethria", mood: "hop" }, is: ["😄", "😁", "😆", "😂", "🤣", "😅", "🥳"] },
  { code: "aethria_think", label: "Aethria Thinking", group: "citadel", spec: { kind: "aethria", mood: "think" }, is: ["🤔", "🧐"] },
  { code: "aethria_wow", label: "Aethria Wow", group: "citadel", spec: { kind: "aethria", mood: "startled" }, is: ["😮", "😲", "😯", "🤯"] },
  { code: "aethria_sleep", label: "Aethria Asleep", group: "citadel", spec: { kind: "aethria", mood: "sleep" }, is: ["😴", "😪", "💤"] },
  { code: "aethria_dizzy", label: "Aethria Dizzy", group: "citadel", spec: { kind: "aethria", mood: "dizzy" }, is: ["😵", "😵‍💫"] },
  { code: "aethria_sing", label: "Aethria Singing", group: "citadel", spec: { kind: "aethria", mood: "sing" }, is: ["🎵", "🎶"] },

  // Tech & Language Logos (from CodeCitadel's floating voxel cubes)
  { code: "py", label: "Python", group: "tech", spec: { kind: "code", logoName: "Python" } },
  { code: "js", label: "JavaScript", group: "tech", spec: { kind: "code", logoName: "JavaScript" } },
  { code: "ts", label: "TypeScript", group: "tech", spec: { kind: "code", logoName: "TypeScript" } },
  { code: "react", label: "React", group: "tech", spec: { kind: "code", logoName: "React" }, is: ["⚛️"] },
  { code: "java", label: "Java", group: "tech", spec: { kind: "code", logoName: "Java" } },
  { code: "cpp", label: "C++", group: "tech", spec: { kind: "code", logoName: "C++" } },
  { code: "html", label: "HTML", group: "tech", spec: { kind: "code", logoName: "HTML" } },
  { code: "git", label: "Git", group: "tech", spec: { kind: "code", logoName: "Git" } },
  { code: "sql", label: "SQL", group: "tech", spec: { kind: "code", logoName: "SQL" } },

  // CodeCitadel Mascots (from RoadArt)
  { code: "rocket", label: "Shipped", group: "mascots", spec: { kind: "art", art: "rocket" }, is: ["🚀"] },
  { code: "trophy", label: "Winner", group: "mascots", spec: { kind: "art", art: "trophy" }, is: ["🏆"] },
  { code: "bolt", label: "Fast", group: "mascots", spec: { kind: "art", art: "bolt" }, is: ["⚡"] },
  { code: "robot", label: "AI Bot", group: "mascots", spec: { kind: "art", art: "robot" }, is: ["🤖"] },
  { code: "snake", label: "Python Buddy", group: "mascots", spec: { kind: "art", art: "snake" }, is: ["🐍"] },
  { code: "panda", label: "Data Panda", group: "mascots", spec: { kind: "art", art: "panda" }, is: ["🐼"] },
  { code: "database", label: "Database", group: "mascots", spec: { kind: "art", art: "database" }, is: ["🗄️", "🛢️"] },
  { code: "target", label: "Bullseye", group: "mascots", spec: { kind: "art", art: "target" }, is: ["🎯"] },
  { code: "chai", label: "Coding Cup", group: "mascots", spec: { kind: "art", art: "cup" }, is: ["☕", "🍵"] },
  { code: "palette", label: "Design", group: "mascots", spec: { kind: "art", art: "palette" }, is: ["🎨"] },
  { code: "chip", label: "Hardware", group: "mascots", spec: { kind: "art", art: "chip" } },
  { code: "lifter", label: "Practice", group: "mascots", spec: { kind: "art", art: "lifter" }, is: ["💪", "🏋️", "🏋️‍♂️", "🏋️‍♀️"] },
  { code: "plant", label: "Growing", group: "mascots", spec: { kind: "art", art: "plant" }, is: ["🌱", "🪴", "🌿"] },
  { code: "books", label: "Study", group: "mascots", spec: { kind: "art", art: "books" }, is: ["📚", "📖", "📕", "📗", "📘", "📙"] },
  { code: "editor", label: "Code Editor", group: "mascots", spec: { kind: "art", art: "editor" }, is: ["💻", "🖥️"] },
  { code: "keyboard", label: "Coding", group: "mascots", spec: { kind: "art", art: "keyboard" }, is: ["⌨️", "🧑‍💻", "👨‍💻", "👩‍💻"] },
  { code: "chart", label: "Going up", group: "mascots", spec: { kind: "art", art: "chart" }, is: ["📈", "📊"] },
  { code: "gear", label: "Settings", group: "mascots", spec: { kind: "art", art: "gear" }, is: ["⚙️", "🔧", "🛠️"] },
  { code: "browser", label: "Website", group: "mascots", spec: { kind: "art", art: "browser" }, is: ["🌐"] },
  { code: "bubble", label: "Talk", group: "mascots", spec: { kind: "art", art: "bubble" }, is: ["💬", "🗨️", "💭"] },
  { code: "blocks", label: "Building", group: "mascots", spec: { kind: "art", art: "blocks" }, is: ["🧩", "🧱"] },
  { code: "tree", label: "Tree", group: "mascots", spec: { kind: "art", art: "tree" }, is: ["🌳", "🌲"] },
  { code: "dice", label: "Dice", group: "mascots", spec: { kind: "art", art: "dice" }, is: ["🎲"] },

  // Drawn for posts
  { code: "heart", label: "Heart", group: "mascots", spec: { kind: "own", art: "heart" }, is: ["❤️", "♥️", "💖", "💗", "💓", "💕"] },
  { code: "fire", label: "Fire", group: "mascots", spec: { kind: "own", art: "fire" }, is: ["🔥"] },
  { code: "star", label: "Star", group: "mascots", spec: { kind: "own", art: "star" }, is: ["⭐", "🌟", "✨", "💫"] },
  { code: "bulb", label: "Idea", group: "mascots", spec: { kind: "own", art: "bulb" }, is: ["💡"] },
  { code: "thumb", label: "Thumbs up", group: "mascots", spec: { kind: "own", art: "thumb" }, is: ["👍"] },
  { code: "clap", label: "Well done", group: "mascots", spec: { kind: "own", art: "clap" }, is: ["👏"] },
  { code: "check", label: "Done", group: "mascots", spec: { kind: "own", art: "check" }, is: ["✅", "☑️", "✔️"] },
  { code: "party", label: "Party", group: "mascots", spec: { kind: "own", art: "party" }, is: ["🎉", "🎊"] },
  { code: "lock", label: "Locked", group: "mascots", spec: { kind: "own", art: "lock" }, is: ["🔒", "🔐"] },
  { code: "shield", label: "Safe", group: "mascots", spec: { kind: "own", art: "shield" }, is: ["🛡️"] },
  { code: "crown", label: "Crown", group: "mascots", spec: { kind: "own", art: "crown" }, is: ["👑"] },
  { code: "gold", label: "First place", group: "mascots", spec: { kind: "own", art: "gold" }, is: ["🥇"] },
  { code: "silver", label: "Second place", group: "mascots", spec: { kind: "own", art: "silver" }, is: ["🥈"] },
  { code: "bronze", label: "Third place", group: "mascots", spec: { kind: "own", art: "bronze" }, is: ["🥉"] },
];

const BY_CODE = new Map<string, CustomEmojiDef>(CUSTOM_EMOJIS.map((e) => [e.code, e]));

export const customEmojiOf = (code: string): CustomEmojiDef | null => BY_CODE.get(code.toLowerCase()) ?? null;

/** The same emoji whatever its skin tone, and whether or not the phone asked for the coloured one. */
const bare = (sign: string) => sign.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, "");
const BY_SIGN = new Map<string, string>(CUSTOM_EMOJIS.flatMap((e) => (e.is ?? []).map((sign) => [bare(sign), e.code] as const)));
/** Which of our own emojis stands in for a system one. Null when we have none, and then the system one stays. */
export const ownEmojiFor = (sign: string): string | null => BY_SIGN.get(bare(sign)) ?? null;

/** A `:code:`, or one whole system emoji with everything that is joined to it, so half of a family or of a burning heart is never swapped. */
const SIGN_RE = /:([a-z][a-z0-9_]{1,19}):|\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*(?:\u200D\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*)*(?![\uFE0E\u200D])/gu;
/** Text in pieces: words, and between them the codes of our own emojis. What was typed is never changed, so old posts get them too. */
export function cutEmojis(text: string): (string | { code: string })[] {
  const out: (string | { code: string })[] = []; let from = 0;
  for (const m of text.matchAll(SIGN_RE)) {
    const code = m[1] ? customEmojiOf(m[1])?.code : ownEmojiFor(m[0]); if (!code) continue;
    if (m.index > from) out.push(text.slice(from, m.index));
    out.push({ code }); from = m.index + m[0].length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}

export const CUSTOM_EMOJI_GROUPS: readonly { id: CustomEmojiDef["group"]; label: string }[] = [
  { id: "citadel", label: "CodeCitadel & Aethria" },
  { id: "tech", label: "Tech Logos" },
  { id: "mascots", label: "Citadel Mascots" },
];

/** Everyday emojis people look for. Those we have ourselves are found under the same names and shown as ours. */
export const CLASSIC_EMOJI_GROUPS: readonly { label: string; items: readonly [emoji: string, name: string][] }[] = [
  {
    label: "Vibes & Faces",
    items: [
      ["😊", "Smile"], ["😂", "Laugh"], ["🥰", "Love it"], ["😎", "Cool"],
      ["🤩", "Amazed"], ["🥳", "Celebrate"], ["🤔", "Thinking"], ["😅", "Sweat smile"],
      ["🫡", "Salute"], ["🤯", "Mind blown"], ["🥹", "Proud"], ["👀", "Eyes"],
    ],
  },
  {
    label: "Hands & Cheers",
    items: [
      ["🔥", "Fire"], ["👏", "Clap"], ["🙌", "Hands up"], ["👍", "Thumbs up"],
      ["💪", "Strong"], ["🤝", "Handshake"], ["🙏", "Thanks"], ["🎉", "Party"],
      ["💯", "100"], ["❤️", "Heart"], ["💜", "Purple heart"], ["✨", "Sparkles"],
    ],
  },
  {
    label: "Code & Study",
    items: [
      ["🚀", "Rocket"], ["💻", "Laptop"], ["⚡", "Lightning"], ["🧠", "Brain"],
      ["💡", "Idea"], ["🎯", "Target"], ["📚", "Books"], ["📝", "Notes"],
      ["🐛", "Bug"], ["🔧", "Fix"], ["☕", "Coffee"], ["🌸", "Sakura"],
    ],
  },
];

/** What the chat offers. Shown as our own drawings where we have one, but sent as plain emojis, so the phone app and notifications can show them too. No two look the same. */
export const CHAT_EMOJIS: { label: string; items: string[] }[] = [
  { label: "Popular", items: ["😊", "😂", "❤️", "👍", "🔥", "🎉", "🙏", "👏", "✨", "😎", "🤔", "🙌", "👋", "💯"] },
  { label: "Study & Dev", items: ["💻", "🚀", "💡", "🧠", "📚", "📝", "⚡", "🎯", "🏆", "✅", "📌", "🤝", "📈", "🛠️"] },
  { label: "Moods", items: ["🤩", "😍", "🤯", "😴", "😵‍💫", "💪", "😌", "😢", "😤", "🫶"] },
];
