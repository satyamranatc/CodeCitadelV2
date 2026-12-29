import type { ArtName } from "./roadmaps";

export type CustomEmojiKind =
  | { kind: "brand" }
  | { kind: "aethria"; mood: "calm" | "love" | "star" | "cool" | "wink" | "hop" }
  | { kind: "code"; logoName: string }
  | { kind: "art"; art: ArtName };

export interface CustomEmojiDef {
  code: string;
  label: string;
  group: "citadel" | "tech" | "mascots";
  spec: CustomEmojiKind;
}

/**
 * CodeCitadel's own custom logo & mascot emoji library.
 * Stored cleanly in posts & comments as `:code:` shortcodes and rendered inline as crisp SVGs.
 */
export const CUSTOM_EMOJIS: readonly CustomEmojiDef[] = [
  // CodeCitadel & Aethria
  { code: "citadel", label: "CodeCitadel", group: "citadel", spec: { kind: "brand" } },
  { code: "aethria", label: "Aethria", group: "citadel", spec: { kind: "aethria", mood: "calm" } },
  { code: "aethria_love", label: "Aethria Love", group: "citadel", spec: { kind: "aethria", mood: "love" } },
  { code: "aethria_star", label: "Aethria Star", group: "citadel", spec: { kind: "aethria", mood: "star" } },
  { code: "aethria_cool", label: "Aethria Cool", group: "citadel", spec: { kind: "aethria", mood: "cool" } },
  { code: "aethria_wink", label: "Aethria Wink", group: "citadel", spec: { kind: "aethria", mood: "wink" } },
  { code: "aethria_hop", label: "Aethria Yay", group: "citadel", spec: { kind: "aethria", mood: "hop" } },

  // Tech & Language Logos (from CodeCitadel's floating voxel cubes)
  { code: "py", label: "Python", group: "tech", spec: { kind: "code", logoName: "Python" } },
  { code: "js", label: "JavaScript", group: "tech", spec: { kind: "code", logoName: "JavaScript" } },
  { code: "ts", label: "TypeScript", group: "tech", spec: { kind: "code", logoName: "TypeScript" } },
  { code: "react", label: "React", group: "tech", spec: { kind: "code", logoName: "React" } },
  { code: "java", label: "Java", group: "tech", spec: { kind: "code", logoName: "Java" } },
  { code: "cpp", label: "C++", group: "tech", spec: { kind: "code", logoName: "C++" } },
  { code: "html", label: "HTML", group: "tech", spec: { kind: "code", logoName: "HTML" } },
  { code: "git", label: "Git", group: "tech", spec: { kind: "code", logoName: "Git" } },
  { code: "sql", label: "SQL", group: "tech", spec: { kind: "code", logoName: "SQL" } },

  // CodeCitadel Mascots (from RoadArt)
  { code: "rocket", label: "Shipped", group: "mascots", spec: { kind: "art", art: "rocket" } },
  { code: "trophy", label: "Winner", group: "mascots", spec: { kind: "art", art: "trophy" } },
  { code: "bolt", label: "Fast", group: "mascots", spec: { kind: "art", art: "bolt" } },
  { code: "robot", label: "AI Bot", group: "mascots", spec: { kind: "art", art: "robot" } },
  { code: "snake", label: "Python Buddy", group: "mascots", spec: { kind: "art", art: "snake" } },
  { code: "panda", label: "Data Panda", group: "mascots", spec: { kind: "art", art: "panda" } },
  { code: "database", label: "Database", group: "mascots", spec: { kind: "art", art: "database" } },
  { code: "target", label: "Bullseye", group: "mascots", spec: { kind: "art", art: "target" } },
  { code: "chai", label: "Coding Cup", group: "mascots", spec: { kind: "art", art: "cup" } },
  { code: "palette", label: "Design", group: "mascots", spec: { kind: "art", art: "palette" } },
  { code: "chip", label: "Hardware", group: "mascots", spec: { kind: "art", art: "chip" } },
  { code: "lifter", label: "Practice", group: "mascots", spec: { kind: "art", art: "lifter" } },
  { code: "plant", label: "Growing", group: "mascots", spec: { kind: "art", art: "plant" } },
  { code: "books", label: "Study", group: "mascots", spec: { kind: "art", art: "books" } },
  { code: "editor", label: "Code Editor", group: "mascots", spec: { kind: "art", art: "editor" } },
  { code: "keyboard", label: "Coding", group: "mascots", spec: { kind: "art", art: "keyboard" } },
];

const BY_CODE = new Map<string, CustomEmojiDef>(CUSTOM_EMOJIS.map((e) => [e.code, e]));

export const customEmojiOf = (code: string): CustomEmojiDef | null => BY_CODE.get(code.toLowerCase()) ?? null;

export const CUSTOM_EMOJI_GROUPS: readonly { id: CustomEmojiDef["group"]; label: string }[] = [
  { id: "citadel", label: "CodeCitadel & Aethria" },
  { id: "tech", label: "Tech Logos" },
  { id: "mascots", label: "Citadel Mascots" },
];

/** Curated everyday Unicode emojis offered alongside CodeCitadel's custom logos. */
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
