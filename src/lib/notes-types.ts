/** What a written chapter is made of. `npm run notes` makes these from the files in scripts/notes; nobody writes them by hand. */
export interface Grid { head: string[]; rows: string[][] }
/** A picture of a chart that the example really drew. */
export interface Chart { src: string; w: number; h: number; alt: string }
/** Boxes and the arrows between them, by place in `nodes`. */
export interface Graph { nodes: string[]; links: [from: number, to: number, label: string][] }
/** A real screenshot. Each mark is a number on it, placed in percent, and its words stand below. */
export interface Shot { src: string; w: number; h: number; alt: string; marks?: [x: number, y: number, text: string][] }
/** A question of a chapter. With `options` one of them is right, otherwise the reader types the answer. */
export interface Question { q: string; options?: string[]; right?: number; type?: string[]; why: string }
/** A file to download, and what is in it. */
export interface FileCard { href: string; name: string; bytes: number; about: string; holds: string[] }
export interface FilmData { src: string; poster: string; w: number; h: number; seconds: number; steps: string[] }
/** A small sheet that really counts. `tasks` says which cells the reader fills, and the formula we would write there. */
export interface LiveSheet { name: string; view: string; cells: Record<string, string | number | boolean>; looks?: Record<string, "rupee" | "percent" | "date">; tables?: Record<string, { sheet: string; top: number; left: number; heads: string[]; rows: number }>; tasks: { at: string; f: string; hint?: string }[] }
export type Block =
  | { t: "h2" | "h3" | "p"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | ({ t: "table" } & Grid)
  /** `out` is what MySQL really printed. `lone` means it doesn't need the practice tables. */
  | { t: "code"; sql: string; out?: Grid[]; error?: string; empty?: boolean; lone?: boolean; lang?: string; /** For Python: what it printed, and the lines typed into it. */ print?: string; input?: string; /** It needs a library that the compiler on the page doesn't have, so it has no button there. */ away?: boolean; /** For the pandas notes: the cells above that this one needs, the chart it drew, and a word about a table that was cut. */ before?: string[]; chart?: Chart; note?: string; /** For HTML and CSS: an example with the page it makes, its stylesheet, how it is shown, and its height on a phone and a laptop. */ live?: { css?: string; /** A React example, already turned into JavaScript. */ app?: string; /** What Tailwind made of the class names. The page uses it, and the reader can't change the example, because Tailwind isn't there to make more. */ made?: string; raw?: boolean; sizes?: boolean; fixed?: number; tall: [number, number] }; /** For Excel: the sheet of the practice file the formula is on. */ at?: string }
  | { t: "note"; kind: "class" | "mistake" | "remember"; blocks: Block[] }
  | { t: "ask" | "try"; q: string; blocks: Block[] }
  | { t: "sheet"; q: string; sheet: LiveSheet; caption: string }
  | { t: "quiz"; items: Question[] }
  | ({ t: "file" } & FileCard)
  /** These two come from a teacher's notes in a course. */
  | ({ t: "graph"; caption: string } & Graph)
  | { t: "pic"; id: string; caption: string }
  | { t: "art"; name: string; data: unknown; caption: string };
/** `setup` is the practice tables for SQL, PySpark and pandas, and empty for other subjects. */
export interface Body { setup: string; updated: string; chapters: Record<string, Block[]> }
