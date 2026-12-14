/** What a written chapter is made of. `npm run notes` makes these from the files in scripts/notes; nobody writes them by hand. */
export interface Grid { head: string[]; rows: string[][] }
export type Block =
  | { t: "h2" | "h3" | "p"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | ({ t: "table" } & Grid)
  /** `out` is what MySQL really printed. `lone` means it doesn't need the practice tables. */
  | { t: "code"; sql: string; out?: Grid[]; error?: string; empty?: boolean; lone?: boolean; lang?: string }
  | { t: "note"; kind: "class" | "mistake" | "remember"; blocks: Block[] }
  | { t: "ask" | "try"; q: string; blocks: Block[] }
  | { t: "art"; name: string; data: unknown; caption: string };
export interface Body { setup: string; updated: string; chapters: Record<string, Block[]> }
