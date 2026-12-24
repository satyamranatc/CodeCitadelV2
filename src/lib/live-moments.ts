/** One small thing that just happened in a live class: someone wrote, or a microphone went on or off. */
export type Moment = { kind: "say"; name: string; text: string; staff: boolean } | { kind: "on" | "off"; name: string; /** How many people it is about, when it is more than one. */ many: number };
interface Voice { id: string; name: string; me: boolean; mic: boolean }

/** Whose microphone changed since the last look. Someone who just came in, or left, changed nothing. "Mute everyone" is one line, not thirty. */
export function micNews(before: ReadonlyMap<string, boolean>, now: Voice[]): Moment[] {
  return (["on", "off"] as const).flatMap((kind): Moment[] => {
    const all = now.filter((t) => !t.me && before.has(t.id) && before.get(t.id) !== t.mic && t.mic === (kind === "on"));
    return all.length > 2 ? [{ kind, name: "", many: all.length }] : all.map((t) => ({ kind, name: t.name, many: 1 }));
  });
}
export const micText = (m: Extract<Moment, { many: number }>) => { const who = m.many > 1 ? `${m.many} people` : m.name.split(" ")[0]!; return m.kind === "on" ? `${who} turned on ${m.many > 1 ? "their microphones" : "the microphone"}` : `${who} ${m.many > 1 ? "are" : "is"} muted`; };
