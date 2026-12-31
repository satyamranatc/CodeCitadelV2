import type { Block } from "./notes-types";

const count = (s: string) => s.split(/\s+/).length;
/** Reading time counts the words and the code, because code is read too, only not the result tables. */
const words = (blocks: Block[]): number => blocks.reduce((n, b) => n + ("blocks" in b ? words(b.blocks) : 0) + ("text" in b ? count(b.text) : b.t === "quiz" ? b.items.reduce((m, x) => m + count(x.q) + count(x.why), 0) : b.t === "sheet" ? count(b.q) + 60 : "items" in b ? b.items.reduce((m, x) => m + count(x), 0) : b.t === "code" ? count(b.sql) + (b.live?.css ? count(b.live.css) : 0) : b.t === "table" ? count(b.rows.flat().join(" ")) : 0), 0);
export const minutesOf = (blocks: Block[]) => Math.max(1, Math.round(words(blocks) / 170));
