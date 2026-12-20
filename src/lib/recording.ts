/** Watching is counted in pieces of this many seconds, so jumping to the end doesn't count as watching. */
export const PIECE = 10;
/** People stop at the goodbyes, so a recording counts as watched a little before its end. */
export const WATCHED = 90;
export const percentSeen = (pieces: number, length: number) => (length > 0 ? Math.min(100, Math.round((pieces / Math.ceil(length / PIECE)) * 100)) : 0);
