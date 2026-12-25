import { dayKey } from "@/lib/format";
import { NOT_ASKED, replied, type Follow, type Reply } from "@/lib/follow";

const KEY = "aethria-follow";
export const recallFollow = (): Follow => { try { return { ...NOT_ASKED, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Follow>) }; } catch { return NOT_ASKED; } };
/** Notes what somebody answered. Opening our Instagram from anywhere counts as a yes, so Aethria doesn't ask afterwards. */
export const noteFollow = (how: Reply) => { try { localStorage.setItem(KEY, JSON.stringify(replied(recallFollow(), how, dayKey(new Date())))); } catch { /* Then it may ask again, that is all. */ } };
