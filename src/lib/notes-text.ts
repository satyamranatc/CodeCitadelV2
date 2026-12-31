import type { Block, FilmData, Grid, Shot } from "./notes-types";
import type { Show } from "./sheet-show";

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
const grid = (g: Grid) => [g.head, g.head.map(() => "---"), ...g.rows].map((r) => `| ${r.map(cell).join(" | ")} |`).join("\n");
const fence = (lang: string, code: string) => `\`\`\`${lang}\n${code}\n\`\`\``;

/** A chapter as plain Markdown, for AI assistants and anyone who wants only the words. Drawings become their captions. */
export function notesText(blocks: Block[], lang: string): string {
  return blocks.map((b): string => {
    switch (b.t) {
      case "h2": return `### ${b.text}`;
      case "h3": return `#### ${b.text}`;
      case "p": return b.text;
      case "ul": return b.items.map((i) => `- ${i}`).join("\n");
      case "ol": return b.items.map((i, n) => `${n + 1}. ${i}`).join("\n");
      case "table": return grid(b);
      case "code": return [fence(b.lang === "pyspark" || b.lang === "pandas" ? "python" : b.lang ?? lang, b.sql), ...(b.live?.css !== undefined ? [fence("css", b.live.css)] : []), ...(b.print ? [b.lang === "excel" ? "Excel shows:" : "Prints:", fence("", b.print)] : []), ...(b.out?.map(grid) ?? []), ...(b.chart ? [`(Chart: ${b.chart.alt})`] : []), ...(b.error ? [`Error: ${b.error}`] : [])].join("\n\n");
      case "note": return `**${{ class: "In class", mistake: "Common mistake", remember: "Remember" }[b.kind]}**\n\n${notesText(b.blocks, lang)}`;
      case "ask": case "try": return `**${b.t === "ask" ? "Question" : "Try it"}: ${b.q}**\n\n${notesText(b.blocks, lang)}`;
      case "sheet": return `**Try it: ${b.q}**\n\n${b.sheet.tasks.map((t) => `- In ${t.at}: \`${t.f}\``).join("\n")}`;
      case "quiz": return b.items.map((x, i) => `**Question ${i + 1}: ${x.q}**\n\n${x.options ? `${x.options.map((o) => `- ${o}`).join("\n")}\n\nRight: ${x.options[x.right!]}. ` : `Answer: ${x.type![0]}. `}${x.why}`).join("\n\n");
      case "file": return `Download: [${b.name}](${b.href}). ${b.about}`;
      case "art": if (b.name === "show" || b.name === "film") { const says = b.name === "film" ? (b.data as FilmData).steps : (b.data as Show).steps.map((s) => s.say); return [`(${b.name === "film" ? "Film" : "Animation"}: ${b.caption})`, ...says.map((x, i) => `${i + 1}. ${x}`)].join("\n"); }
        if (b.name === "shot") { const { alt, marks = [] } = b.data as Shot; return [`(Screenshot: ${alt} ${b.caption})`, ...marks.map(([, , t], i) => `${i + 1}. ${t}`)].join("\n"); } if (b.name === "entry") { const { kind, day, rows } = b.data as { kind?: string; day?: string; rows: [string, number, number][] }; return [[kind, day].filter(Boolean).join(", "), grid({ head: ["Account", "Debit", "Credit"], rows: rows.map(([n, d, c]) => [n, d ? String(d) : "", c ? String(c) : ""]) }), `(${b.caption})`].join("\n\n"); }
        if (b.name === "sides") { const { left, right } = b.data as Record<"left" | "right", { title: string; rows: [string, number][] }>; return [...[left, right].map((s) => grid({ head: [s.title, "Amount"], rows: s.rows.map(([n, v]) => [n, String(v)]) })), `(${b.caption})`].join("\n\n"); }
        return `(Diagram: ${b.caption})`;
      default: return b.caption ? `(Diagram: ${b.caption})` : "";
    }
  }).filter(Boolean).join("\n\n");
}
