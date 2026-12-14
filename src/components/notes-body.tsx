import type { ReactNode } from "react";
import { colorLines, type Kind } from "@/lib/code-color";
import type { Block } from "@/lib/notes-types";
import { Art } from "./notes-art";
import { Printed, Results } from "./notes-result";
import { RunIt, RunPython } from "./notes-run";
import { cx } from "./ui";

/** `code`, **strong** and *emphasis*, which may sit inside each other. */
export function Inline({ text }: { text: string }): ReactNode {
  return text.split(/(`[^`]+`|\*\*.+?\*\*|\*[^*\s][^*]*\*)/g).map((p, i) => p.startsWith("`") && p.length > 2 ? <code key={i} className="rounded-md bg-sunken px-1.5 py-0.5 font-mono text-[0.86em] [overflow-wrap:anywhere] [box-decoration-break:clone]">{p.slice(1, -1)}</code> : p.startsWith("**") && p.length > 4 ? <strong key={i} className="font-semibold"><Inline text={p.slice(2, -2)} /></strong> : p.startsWith("*") && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em> : p);
}

const COLOR: Record<Kind, string | undefined> = { word: "text-brand-strong", text: "text-[#0b7050] dark:text-[#6ee7b7]", number: "text-warn", note: "text-muted italic", "": undefined };
const Code = ({ text, lang = "mysql" }: { text: string; lang?: string }) => <pre tabIndex={0} className="overflow-x-auto rounded-2xl bg-sunken p-4 font-mono text-[0.875rem] leading-[1.7] sm:p-5 sm:text-[0.9375rem]"><code>{colorLines(text, lang).map((line, i) => <span key={i} className="block min-h-[1.7em]">{line.map(([kind, t], j) => <span key={j} className={COLOR[kind]}>{t}</span>)}</span>)}</code></pre>;

const NOTE = { class: ["In class", "bg-brand-soft", "text-brand-strong"], mistake: ["Common mistake", "bg-danger-soft", "text-danger"], remember: ["Remember", "bg-gold-soft", "text-gold"] } as const;
const text = "max-w-[66ch]", Arrow = () => <span aria-hidden className="text-2xl leading-none text-muted transition-transform group-open:rotate-45">+</span>;

function One({ b, topic }: { b: Block; topic?: number }) {
  switch (b.t) {
    case "h2": return <h2 id={`topic-${topic}`} className="max-w-[32ch] scroll-mt-20 pt-10 text-2xl tracking-[-0.015em] first:pt-0 sm:pt-14 sm:text-[2rem]"><Inline text={b.text} /></h2>;
    case "h3": return <h3 className="pt-4 text-xl"><Inline text={b.text} /></h3>;
    case "p": return <p className={text}><Inline text={b.text} /></p>;
    case "ul": return <ul className={cx(text, "list-disc space-y-2 pl-5 marker:text-brand")}>{b.items.map((x, i) => <li key={i} className="pl-1"><Inline text={x} /></li>)}</ul>;
    case "ol": return <ol className={cx(text, "num list-decimal space-y-2 pl-6 marker:font-medium marker:text-brand-strong")}>{b.items.map((x, i) => <li key={i} className="pl-1"><Inline text={x} /></li>)}</ol>;
    case "table": return <div tabIndex={0} className="overflow-x-auto rounded-2xl border border-line"><table className="w-full text-base"><thead><tr>{b.head.map((h, i) => <th key={i} scope="col" className="px-4 py-3 text-left font-medium text-muted"><Inline text={h} /></th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i} className="border-t border-line align-top">{r.map((c, j) => <td key={j} className="min-w-28 px-4 py-3"><Inline text={c} /></td>)}</tr>)}</tbody></table></div>;
    case "code": if (b.lang === "python") return (
      <div className="min-w-0"><Code text={b.sql} lang="python" />
        {b.input !== undefined && <p className="mt-3 text-base text-muted">If you type <Inline text={b.input.split("\n").map((x) => `\`${x}\``).join(", then ")} /></p>}
        <Printed text={b.print} error={b.error} />
        {(b.print || b.error) && <RunPython code={b.sql} input={b.input} />}
      </div>);
      return (
      <div className="min-w-0"><Code text={b.sql} lang={b.lang} />
        <Results out={b.out} empty={b.empty} error={b.error} />
        {(b.out || b.empty || b.error) && <RunIt sql={b.sql} lone={b.lone} />}
      </div>);
    case "note": { const [name, bg, ink] = NOTE[b.kind]; return <aside className={cx("max-w-[46rem] space-y-3 rounded-3xl px-5 py-5 sm:px-7 sm:py-6", bg)}><p className={cx("font-semibold", ink)}>{name}</p>{b.blocks.map((x, i) => <One key={i} b={x} />)}</aside>; }
    case "ask": case "try": return (
      <details className="group border-t border-line [&+*:not(details)]:mt-10">
        <summary className="flex list-none items-start justify-between gap-6 rounded-lg py-4 [&::-webkit-details-marker]:hidden"><span className="max-w-[62ch] font-medium">{b.t === "try" && <span className="mr-2 text-brand-strong">Try it.</span>}<Inline text={b.q} /></span><Arrow /></summary>
        <div className="space-y-4 pb-7">{b.blocks.map((x, i) => <One key={i} b={x} />)}</div>
      </details>);
    case "art": return <figure className="py-2"><div className="overflow-x-auto rounded-3xl border border-line bg-surface p-4 sm:p-8"><Art name={b.name} data={b.data} /></div><figcaption className="mt-3 max-w-[66ch] text-base text-muted"><Inline text={b.caption} /></figcaption></figure>;
  }
}

/** A whole chapter. Each main heading gets the address its name in the side list points to. */
export function NotesBody({ blocks }: { blocks: Block[] }) {
  const topics = blocks.filter((b) => b.t === "h2");
  return <div className="mt-12 max-w-[52rem] text-lg leading-[1.65] [&>*]:mt-5 [&>details]:mt-0 [&>figure]:mt-8 [&>aside]:mt-7 [&>h2+*]:mt-4">{blocks.map((b, i) => <One key={i} b={b} topic={b.t === "h2" ? topics.indexOf(b) + 1 : undefined} />)}</div>;
}
