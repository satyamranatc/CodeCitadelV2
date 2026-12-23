/** What a written chapter is made of. `npm run notes` makes these from the files in scripts/notes; nobody writes them by hand. */
export interface Grid { head: string[]; rows: string[][] }
/** A picture of a chart that the example really drew. */
export interface Chart { src: string; w: number; h: number; alt: string }
/** Boxes and the arrows between them, by place in `nodes`. */
export interface Graph { nodes: string[]; links: [from: number, to: number, label: string][] }
/** A real screenshot. Each mark is a number on it, placed in percent, and its words stand below. */
export interface Shot { src: string; w: number; h: number; alt: string; marks?: [x: number, y: number, text: string][] }
export type Block =
  | { t: "h2" | "h3" | "p"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | ({ t: "table" } & Grid)
  /** `out` is what MySQL really printed. `lone` means it doesn't need the practice tables. */
  | { t: "code"; sql: string; out?: Grid[]; error?: string; empty?: boolean; lone?: boolean; lang?: string; /** For Python: what it printed, and the lines typed into it. */ print?: string; input?: string; /** It needs a library that the compiler on the page doesn't have, so it has no button there. */ away?: boolean; /** For the pandas notes: the cells above that this one needs, the chart it drew, and a word about a table that was cut. */ before?: string[]; chart?: Chart; note?: string; /** For HTML and CSS: an example with the page it makes, its stylesheet, how it is shown, and its height on a phone and a laptop. */ live?: { css?: string; /** A React example, already turned into JavaScript. */ app?: string; /** What Tailwind made of the class names. The page uses it, and the reader can't change the example, because Tailwind isn't there to make more. */ made?: string; raw?: boolean; sizes?: boolean; fixed?: number; tall: [number, number] }; /** For Excel: the sheet of the practice file the formula is on. */ at?: string }
  | { t: "note"; kind: "class" | "mistake" | "remember"; blocks: Block[] }
  | { t: "ask" | "try"; q: string; blocks: Block[] }
  /** These two come from a teacher's notes in a course. */
  | ({ t: "graph"; caption: string } & Graph)
  | { t: "pic"; id: string; caption: string }
  | { t: "art"; name: string; data: unknown; caption: string };
/** `setup` is the practice tables for SQL, PySpark and pandas, and empty for other subjects. */
export interface Body { setup: string; updated: string; chapters: Record<string, Block[]> }
