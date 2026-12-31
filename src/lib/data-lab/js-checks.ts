import type { JsCheck } from ".";

/** Short ways to write what an answer has to do. Every question of the JavaScript practice is checked with these. */

/** A value the way it is written in code. */
const lit = (v: unknown): string => (Array.isArray(v) ? `[${v.map(lit).join(", ")}]` : v && typeof v === "object" ? `{ ${Object.entries(v).map(([k, x]) => `${/^\w+$/.test(k) ? k : JSON.stringify(k)}: ${lit(x)}`).join(", ")} }` : v === undefined ? "undefined" : JSON.stringify(v));
type More = Pick<JsCheck, "given" | "store">;
const when = (m?: More) => (m?.given ? `, when ${Object.entries(m.given).map(([k, v]) => `\`${k}\` is \`${v}\``).join(" and ")}` : "");
/** Calls something, and compares what comes back. */
export const gives = (call: string, want: unknown, note = "", more?: More): JsCheck => ({ label: `\`${call}\` gives \`${lit(want)}\`${when(more)}`, note, test: call, want, ...more });
/** A name at the top of the code holds this. */
export const holds = (name: string, want: unknown, note = "", more?: More): JsCheck => ({ label: `\`${name}\` holds \`${lit(want)}\`${when(more)}`, note, test: name, want, ...more });
/** One of the printed lines is exactly this. */
export const prints = (text: string, note = "", more?: More): JsCheck => ({ label: `Prints \`${text}\`${when(more)}`, note, test: `t.said(${JSON.stringify(text)})`, ...more });
/** Nothing but these lines, in this order. */
export const printsOnly = (label: string, lines: string[], note = "", more?: More): JsCheck => ({ label: `${label}${when(more)}`, note, test: `t.only(${JSON.stringify(lines)})`, ...more });
/** Something about the code itself. */
export const uses = (label: string, pattern: RegExp, note: string): JsCheck => ({ label, note, uses: pattern.source });
/** Anything else, as a line of JavaScript that has to be true. */
export const does = (label: string, test: string, note: string, more?: More): JsCheck => ({ label, note, test, ...more });
