/** The chat on the screen right now, so the phone doesn't announce a message you are already reading. */
let now = "";
export const setOpenChat = (id: string) => { now = id; };
export const isOpenChat = (href: unknown) => Boolean(now) && href === `/messages/${now}`;
