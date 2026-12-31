import { Fragment, type ReactNode } from "react";
import { colorLines, type Kind } from "@/lib/code-color";
import { topicIds } from "@/lib/find-topics";
import { javaMain } from "@/lib/java-main";
import type { Block } from "@/lib/notes-types";
import { CopyCode } from "./notes-progress";
import type { ArtName } from "@/lib/roadmaps";
import { Buddy } from "./buddy";
import { Bubble, HAND, Scribble, Wave } from "./hand";
import { Bookmark } from "./icons";
import { RoadArt } from "./roadmap-art";
import { Art } from "./notes-art";
import { FileToTake } from "./notes-extra";
import { NotesQuiz } from "./notes-quiz";
import { SheetLive } from "./sheet-live";
import { GraphArt } from "./graph-art";
import { LiveApp } from "./notes-app";
import { LiveCode } from "./notes-live";
import Link from "./link";
import { ExcelShows, Printed, Results, Shown } from "./notes-result";
import { CopyWithTables, RunCell, RunCode, RunIt } from "./notes-run";
import { cx } from "./ui";

/** `code`, **strong**, *emphasis* and [a page of ours](/notes), which may sit inside each other. */
export function Inline({ text }: { text: string }): ReactNode {
  return text.split(/(`[^`]+`|\[[^\]]+\]\(\/[^)\s]*\)|\*\*.+?\*\*|\*[^*\s][^*]*\*)/g).map((p, i) => /^\[[^\]]+\]\(\/[^)]*\)$/.test(p) ? /\.(xlsx|zip)\)$/.test(p) ? <a key={i} href={p.slice(p.indexOf("](") + 2, -1)} download className="font-medium text-brand-strong underline underline-offset-4">{p.slice(1, p.indexOf("]("))}</a> : <Link key={i} href={p.slice(p.indexOf("](") + 2, -1)} className="font-medium text-brand-strong underline underline-offset-4">{p.slice(1, p.indexOf("]("))}</Link> : p.startsWith("`") && p.length > 2 ? <code key={i} className="rounded-md bg-sunken px-1.5 py-0.5 font-mono text-[0.86em] [overflow-wrap:anywhere] [box-decoration-break:clone]">{p.slice(1, -1)}</code> : p.startsWith("**") && p.length > 4 ? <strong key={i} className="font-semibold"><Inline text={p.slice(2, -2)} /></strong> : p.startsWith("*") && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em> : p);
}

const COLOR: Record<Kind, string | undefined> = { word: "text-brand-strong", text: "text-[#0b7050] dark:text-[#6ee7b7]", number: "text-warn", note: "text-muted italic", call: "text-[#0369a1] dark:text-[#7dd3fc]", "": undefined };
const LANG: Record<string, string> = { mysql: "SQL", sql: "SQL", python: "Python", pyspark: "PySpark", pandas: "Python", java: "Java", bash: "Terminal", dockerfile: "Dockerfile", hcl: "Terraform", promql: "PromQL", groovy: "Jenkinsfile", ignore: ".gitignore", nginx: "Nginx", text: "Text", json: "JSON", js: "JavaScript", javascript: "JavaScript", jsx: "React", ts: "TypeScript", tsx: "React with TypeScript", html: "HTML", css: "CSS", yaml: "YAML", dax: "DAX", excel: "Excel formula", "dax-measure": "DAX measure", "dax-column": "DAX calculated column", "dax-table": "DAX new table", "dax-query": "DAX query" };
export const Code = ({ text, lang = "mysql", copy, tables, before, where }: { /** Said after the name of the language. */ where?: string;  text: string; lang?: string; /** The cells above that this one goes on from. */ before?: string[]; /** The button adds the practice tables. */ tables?: boolean; /** What the button copies, when that is more than what is shown. */ copy?: string }) => <div className="overflow-hidden rounded-2xl border border-line bg-sunken"><div className="flex items-center justify-between border-b border-line py-1 pr-1.5 pl-4 sm:pl-5"><span className="text-sm font-medium text-muted">{LANG[lang] ?? "Code"}{where && `, ${where}`}</span>{tables ? <CopyWithTables text={text} before={before} /> : <CopyCode text={copy ?? text} />}</div><pre tabIndex={0} className="overflow-x-auto p-4 font-mono text-[0.875rem] leading-[1.7] sm:p-5 sm:text-[0.9375rem]"><code>{colorLines(text, lang === "pyspark" ? "python" : lang, lang === "html" || lang === "css" ? `x.${lang}` : "").map((line, i) => <span key={i} className="block min-h-[1.7em]">{line.map(([kind, t], j) => <span key={j} className={COLOR[kind]}>{t}</span>)}</span>)}</code></pre></div>;

/** A terminal as it really was: what was typed, and what came back. The button copies only what was typed. */
const Terminal = ({ text, copy }: { text: string; copy: string }) => <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-sunken"><div className="flex items-center justify-between border-b border-line py-1 pr-1.5 pl-4 sm:pl-5"><span className="text-sm font-medium text-muted">Terminal</span><CopyCode text={copy} /></div><pre tabIndex={0} className="overflow-x-auto p-4 font-mono text-[0.875rem] leading-[1.7] sm:p-5 sm:text-[0.9375rem]"><code>{text.split("\n").map((l, i) => { const typed = /^[$>] /.test(l); return <span key={i} className={cx("block min-h-[1.7em]", typed ? "font-medium not-first:mt-1" : "text-muted")}>{typed ? <><span aria-hidden className="text-brand-strong select-none">{l.slice(0, 2)}</span>{colorLines(l.slice(2), "bash")[0]!.map(([kind, t], j) => <span key={j} className={COLOR[kind]}>{t}</span>)}</> : l}</span>; })}</code></pre></div>;

const text = "max-w-[66ch]", Arrow = () => <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xl leading-none text-brand-strong transition-transform group-open:rotate-45">+</span>;

function One({ b, topic, art }: { b: Block; topic?: string; art: ArtName }) {
  switch (b.t) {
    case "h2": return <h2 id={`topic-${topic}`} className="flex scroll-mt-20 items-start gap-3.5 pt-10 text-2xl tracking-[-0.015em] first:pt-0 sm:gap-4 sm:pt-14 sm:text-[2rem]"><span aria-hidden className="num grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-lg text-on-brand sm:size-11 sm:text-xl">{topic}</span><span className="max-w-[30ch] pt-0.5"><Inline text={b.text} /><Wave className="mt-2" /></span></h2>;
    case "h3": return <h3 id={topic && `topic-${topic}`} className="scroll-mt-20 pt-4 text-xl"><Inline text={b.text} /></h3>;
    case "p": return <p className={text}><Inline text={b.text} /></p>;
    case "ul": return <ul className={cx(text, "list-disc space-y-2 pl-5 marker:text-brand")}>{b.items.map((x, i) => <li key={i} className="pl-1"><Inline text={x} /></li>)}</ul>;
    case "ol": return <ol className={cx(text, "num list-decimal space-y-2 pl-6 marker:font-medium marker:text-brand-strong")}>{b.items.map((x, i) => <li key={i} className="pl-1"><Inline text={x} /></li>)}</ol>;
    case "table": return <div tabIndex={0} className="overflow-x-auto rounded-2xl border border-line bg-surface"><table className="w-full text-base"><thead className="bg-brand-soft"><tr>{b.head.map((h, i) => <th key={i} scope="col" className="px-4 py-3 text-left font-semibold text-brand-strong"><Inline text={h} /></th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i} className="border-t border-line align-top">{r.map((c, j) => <td key={j} className="min-w-28 px-4 py-3"><Inline text={c} /></td>)}</tr>)}</tbody></table></div>;
    case "code": { if (b.live?.app) return <LiveApp js={b.live.app} css={b.live.css} tall={b.live.tall}><Code text={b.sql} lang="jsx" />{b.live.css !== undefined && <Code text={b.live.css} lang="css" />}</LiveApp>; if (b.live) return <LiveCode html={b.sql} {...b.live}><Code text={b.sql} lang="html" />{b.live.css !== undefined && <Code text={b.live.css} lang="css" />}</LiveCode>; if (b.lang === "bash" && b.print) return <Terminal text={b.print} copy={b.sql} />; const ran = b.print || b.error, who = LANG[b.lang ?? ""]; if (b.lang === "pandas") return <div className="min-w-0"><Code text={b.sql} lang="pandas" tables before={b.before} /><Shown text={b.print} out={b.out} note={b.note} chart={b.chart} error={b.error} />{b.away ? <p className="mt-3 text-base text-muted">This one needs a library that isn’t on our page. Paste it into a free Google Colab notebook, below the café’s tables, to run it.</p> : <RunCell code={b.sql} before={b.before} />}</div>; if (b.lang === "excel") return <div className="min-w-0"><Code text={b.sql} lang="excel" where={b.at && `sheet ${b.at}`} />{b.print && <ExcelShows text={b.print} />}</div>; if (b.lang === "javascript" && ran) return <div className="min-w-0"><Code text={b.sql} lang="javascript" /><Printed text={b.print} error={b.error} who={who} /></div>; if (b.lang === "pyspark") return <div className="min-w-0"><Code text={b.sql} lang="pyspark" tables={!b.lone} /><Printed text={b.print} error={b.error} who="Spark" /></div>; if (b.lang === "python" || (b.lang === "java" && ran)) return (
      <div className="min-w-0"><Code text={b.sql} lang={b.lang} copy={b.lang === "java" ? javaMain(b.sql) : undefined} />
        {b.input !== undefined && <p className="mt-3 text-base text-muted">If you type <Inline text={b.input.split("\n").map((x) => `\`${x}\``).join(", then ")} /></p>}
        <Printed text={b.print} error={b.error} who={who} />
        {ran && (b.away ? <p className="mt-3 text-base text-muted">This one needs PyTorch. Paste it into a free Google Colab notebook to run it.</p> : <RunCode lang={b.lang} code={b.sql} input={b.input} />)}
      </div>);
      return (
      <div className="min-w-0"><Code text={b.sql} lang={b.lang} />
        <Results out={b.out} empty={b.empty} error={b.error} />
        {(b.out || b.empty || b.error) && <RunIt sql={b.sql} lone={b.lone} />}
      </div>); }
    case "note": {
      const inside = b.blocks.map((x, i) => <One key={i} b={x} art={art} />);
      // Somebody explains it, a paper stuck on the wall, and a mistake everyone makes once.
      if (b.kind === "class") return <aside aria-label="In class" className="flex max-w-[48rem] items-start gap-3 sm:gap-5"><RoadArt name={art} className="mt-1 size-14 shrink-0 sm:size-24" /><Bubble tone="bg-brand-soft border-brand-pale" className="min-w-0 flex-1"><p className={cx(HAND, "mb-2 text-xl font-bold text-brand-strong sm:text-2xl")}>Picture this</p><div className="space-y-3">{inside}</div></Bubble></aside>;
      if (b.kind === "remember") return <aside aria-label="Remember" data-fills className="taped relative max-w-[44rem] rotate-[-0.6deg] rounded-sm bg-gold-soft px-5 pt-8 pb-6 shadow-[0_10px_24px_-14px_rgb(15_23_42/0.45)] sm:px-8"><span aria-hidden className="absolute -top-3 left-1/2 h-7 w-28 -translate-x-1/2 rotate-[1.5deg] bg-gold-mark opacity-35" /><p className={cx(HAND, "mb-2 flex items-center gap-2 text-xl font-bold text-gold sm:text-2xl")}><Bookmark filled aria-hidden className="size-5" />Stick this on your wall</p><div className="space-y-3">{inside}</div></aside>;
      return <aside aria-label="Common mistake" className="flex max-w-[48rem] items-start gap-4 rounded-3xl border-2 border-dashed border-danger/45 bg-danger-soft px-5 py-5 sm:gap-6 sm:px-7 sm:py-6"><div className="min-w-0 flex-1"><p className={cx(HAND, "mb-2 text-xl font-bold text-danger sm:text-2xl")}>Careful, everyone trips here once</p><div className="space-y-3">{inside}</div></div><Buddy mood="kind" className="size-20 shrink-0 max-sm:hidden" /></aside>;
    }
    case "ask": case "try": return (
      <details className={cx("group rounded-2xl border-2 transition-colors", b.t === "try" ? "border-dashed border-gold-mark/60 bg-surface hover:border-gold-mark" : "border-line bg-surface open:border-brand/40 hover:border-line-strong", " [&+*:not(details)]:mt-10")}>
        <summary className="flex list-none items-start justify-between gap-6 rounded-2xl px-5 py-4 [&::-webkit-details-marker]:hidden"><span className="max-w-[62ch] font-medium"><span className={cx(HAND, "mb-1 block text-lg font-bold", b.t === "try" ? "text-gold" : "text-brand-strong")}>{b.t === "try" ? "Grab a pencil" : "Think first, then open"}</span><Inline text={b.q} /></span><Arrow /></summary>
        <div className="space-y-4 border-t border-line px-5 py-5">{b.blocks.map((x, i) => <One key={i} b={x} art={art} />)}</div>
      </details>);
    case "sheet": return <SheetLive q={b.q} sheet={b.sheet} caption={b.caption} />;
    case "quiz": return <NotesQuiz items={b.items} />;
    case "file": return <FileToTake {...b} />;
    case "graph": return <figure className="py-2"><div className="rounded-3xl border border-line bg-surface p-4 sm:p-8"><GraphArt nodes={b.nodes} links={b.links} /></div>{b.caption && <figcaption className="mt-2 text-center text-base text-muted"><Inline text={b.caption} /></figcaption>}</figure>;
    // eslint-disable-next-line @next/next/no-img-element -- it needs the sign-in cookie, which the image optimiser doesn't send
    case "pic": return <figure className="py-2"><img src={`/api/community/image/${b.id}`} alt={b.caption} loading="lazy" className="max-h-[38rem] w-full rounded-3xl border border-line bg-white object-contain" />{b.caption && <figcaption className="mt-2 text-center text-base text-muted"><Inline text={b.caption} /></figcaption>}</figure>;
    case "art": return <figure className="py-2"><div className={cx("rounded-3xl border border-line bg-surface", b.name === "shot" || b.name === "film" ? "p-2 sm:p-3" : b.name === "show" ? "p-3 sm:p-7" : "overflow-x-auto p-4 sm:p-8")}><Art name={b.name} data={b.data} /></div><figcaption className={cx(HAND, "mt-2 ml-4 flex max-w-[62ch] items-start gap-3 text-lg")}><Scribble up className="h-7 w-8" /><span className="pt-1"><Inline text={b.caption} /></span></figcaption></figure>;
  }
}

/** A whole chapter. Each main heading gets the address its name in the side list points to. */
export function NotesBody({ blocks, art, flush }: { blocks: Block[]; art: ArtName; /** No room above, for a page that brings its own. */ flush?: boolean }) {
  const ids = topicIds(blocks), topics = blocks.filter((b) => b.t === "h2"), middle = topics.length > 5 ? topics[Math.ceil(topics.length / 2)] : null;
  return <div className={cx(!flush && "mt-12", "max-w-[52rem] text-lg leading-[1.65] [&>*]:mt-5 [&>details]:mt-3 [&>figure]:mt-8 [&>section]:mt-8 [&>aside]:mt-7 [&>h2+*]:mt-4")}>{blocks.map((b, i) => <Fragment key={i}>{b === middle && <div className="flex items-center gap-4 pt-8 sm:gap-6"><Buddy mood="great" className="size-20 shrink-0" /><p className={cx(HAND, "max-w-[34ch] text-xl sm:text-2xl")}>Half of it is behind you. Look out of the window for ten seconds. I will wait.</p></div>}<One b={b} art={art} topic={ids.get(b)} /></Fragment>)}</div>;
}
