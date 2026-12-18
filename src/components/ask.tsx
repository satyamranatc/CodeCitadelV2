import { Fragment } from "react";
import { cx } from "./ui";

const HEAD = /^\s*(?:#+\s*)?\**\s*((?:sample |expected )?(?:input|output)(?: format)?|constraints?|rules?|notes?|hints?|task|example(?: \d+)?|explanation)\s*\**\s*:?\s*\**\s*$/i;
const Words = ({ text }: { text: string }) => text.split(/(`[^`\n]+`)/g).map((w, i) => (i % 2 ? <code key={i} className="rounded-md bg-sunken px-1.5 py-0.5 font-mono text-[0.9em]">{w.slice(1, -1)}</code> : <Fragment key={i}>{w}</Fragment>));

/** The text of a coding question. A line that is only a word like "Input" or "Constraints:" becomes a small heading, `code` looks like code, and the rest stays as the teacher wrote it. */
export function Ask({ text, className }: { text: string; className?: string }) {
  const parts: { head: string; body: string[] }[] = [{ head: "", body: [] }];
  for (const l of text.replace(/\r/g, "").split("\n")) { const h = HEAD.exec(l)?.[1]; if (h) parts.push({ head: h[0]!.toUpperCase() + h.slice(1), body: [] }); else parts.at(-1)!.body.push(l); }
  return <div className={cx("space-y-4", className)}>{parts.map((p, i) => { const body = p.body.join("\n").trim(); return (p.head || body) && <div key={i}>{p.head && <h3 className="mb-1 text-base">{p.head}</h3>}{body && <p className="prose-text"><Words text={body} /></p>}</div>; })}</div>;
}
