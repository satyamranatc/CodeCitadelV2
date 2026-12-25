/** What a class announcement is about. The teacher picks one when posting. Older ones, and those from an older phone app, have none. */
export const NEWS_KINDS = { resource: "Resource", casual: "Casual", timing: "Class Timing" } as const;
export type NewsKind = keyof typeof NEWS_KINDS;
export const NEWS_KIND_IDS = Object.keys(NEWS_KINDS) as [NewsKind, ...NewsKind[]];
export const NEWS_TONE = { resource: "brand", casual: "neutral", timing: "warn" } as const;
/** "Python · Class Timing", so a student knows from the title alone whether it can wait. */
export const withKind = (className: string, kind?: NewsKind) => (kind ? `${className} · ${NEWS_KINDS[kind]}` : className);
