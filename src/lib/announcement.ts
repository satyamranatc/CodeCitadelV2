/** What a class announcement is about. The teacher picks one when posting. Older ones, and those from an older phone app, have none. */
export const NEWS_KINDS = { resource: "Resource", casual: "Casual", timing: "Class Timing", off: "Class Off" } as const;
export type NewsKind = keyof typeof NEWS_KINDS;
export const NEWS_KIND_IDS = Object.keys(NEWS_KINDS) as [NewsKind, ...NewsKind[]];
export const NEWS_TONE = { resource: "brand", casual: "neutral", timing: "warn", off: "danger" } as const;
/** A class that moves or doesn't happen can't wait, so these go out by email and Telegram too. The others wait on CodeCitadel. */
export const isUrgent = (kind?: NewsKind): kind is "timing" | "off" => kind === "timing" || kind === "off";
/** A teacher picks one of three. "Class time" covers a class that moves and one that is off, and what they choose there says which. */
export const POST_TYPES = { resource: "Resource", casual: "Casual", time: "Class time" } as const;
export type PostType = keyof typeof POST_TYPES;

/** Stands where the teacher still has to write a time. Nothing goes out while it is there. */
export const BLANK = "___";
export interface Template { id: string; label: string; kind: "timing" | "off"; text: string }
/** Ready words for what happens most. `{usual}` becomes that day's class time when the class has one. */
export const TEMPLATES: Template[] = [
  { id: "off", label: "Class cancelled", kind: "off", text: "Today's class is cancelled. We'll meet at the usual time next class." },
  { id: "moved", label: "Different time", kind: "timing", text: `Today's class will start at ${BLANK} instead of {usual}.` },
  { id: "late", label: "Starting late", kind: "timing", text: `Today's class will start ${BLANK} minutes late. Please wait for us.` },
  { id: "online", label: "Online today", kind: "timing", text: "Today's class is online. Open your class on CodeCitadel and join from the Live class tab." },
  { id: "reminder", label: "Reminder", kind: "timing", text: "Reminder: we have class today at {usual}." },
];
export const templateText = (t: Template, usual?: string) => t.text.replace("{usual}", usual ?? (t.id === "moved" ? "the usual time" : BLANK));

/** How many more classes one announcement can go to. */
export const MOST_CLASSES = 30;
/** How many can wait in one class, and how many days ahead. */
export const MOST_PLANNED = 30, FARTHEST = 90;
/** "Python · Class Timing", so a student knows from the title alone whether it can wait. */
export const withKind = (className: string, kind?: NewsKind) => (kind ? `${className} · ${NEWS_KINDS[kind]}` : className);
