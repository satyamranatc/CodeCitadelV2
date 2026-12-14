"use client";
import { useMemo, useRef, type KeyboardEvent } from "react";
import { colorLines, type Kind } from "@/lib/code-color";
import { cx } from "./ui";

const TINT: Record<Kind, string> = { word: "text-brand-strong", text: "text-[#0f766e] dark:text-[#5eead4]", number: "text-[#b45309] dark:text-[#fcd34d]", note: "text-muted italic", "": "" };
const FONT = "font-mono text-[0.875rem] leading-[1.6] [tab-size:2] whitespace-pre", SOLO = /^(area|base|br|col|hr|img|input|link|meta|source|wbr)$/i;

/** A small editor for HTML and CSS: colours, line numbers, closed tags and brackets. Typing goes through the browser, so undo works. */
export function CodeArea({ value, onChange, file, label, hidden, line }: { value: string; onChange: (v: string) => void; file: "index.html" | "styles.css"; label: string; hidden?: boolean; line?: number | null }) {
  const lines = useMemo(() => colorLines(value, "html", file), [value, file]), esc = useRef(false), html = file === "index.html";
  const put = (el: HTMLTextAreaElement, text: string, back = 0) => {
    if (!document.execCommand("insertText", false, text)) { el.setRangeText(text, el.selectionStart, el.selectionEnd, "end"); onChange(el.value); }
    if (back) el.setSelectionRange(el.selectionStart - back, el.selectionStart - back);
  };
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing || e.metaKey || e.ctrlKey) return;
    const el = e.currentTarget, s = el.selectionStart, before = value.slice(0, s), after = value.slice(el.selectionEnd), row = before.slice(before.lastIndexOf("\n") + 1), pad = /^\s*/.exec(row)![0];
    // Escape and then Tab leaves the editor, for people who only use the keyboard.
    if (e.key === "Escape") { esc.current = true; return; }
    if (e.key === "Tab" && esc.current) { esc.current = false; return; }
    esc.current = false;
    if (e.key === "Tab") { e.preventDefault(); if (!e.shiftKey) put(el, "  "); else if (row.startsWith("  ")) { const at = s - row.length; el.setSelectionRange(at, at + 2); document.execCommand("delete"); el.setSelectionRange(Math.max(at, s - 2), Math.max(at, s - 2)); } }
    else if (e.key === "Enter") {
      const open = html ? /<([\w-]+)[^<>/]*>$/.exec(row) : /\{\s*$/.exec(row), deeper = open && !(html && SOLO.test(open[1] ?? "")), closes = html ? after.startsWith("</") : after.startsWith("}");
      e.preventDefault(); put(el, `\n${pad}${deeper ? "  " : ""}${deeper && closes ? `\n${pad}` : ""}`, deeper && closes ? pad.length + 1 : 0);
    } else if (e.key === "{" && !html && !after.trimStart().startsWith("}")) { e.preventDefault(); put(el, "{}", 1); }
    else if (e.key === "}" && after.startsWith("}")) { e.preventDefault(); el.setSelectionRange(s + 1, s + 1); }
    else if (e.key === ">" && html) {
      const tag = /<([a-zA-Z][\w-]*)(?:\s[^<>]*)?$/.exec(before)?.[1];
      if (tag && !before.endsWith("/") && !SOLO.test(tag) && !new RegExp(`^\\s*</${tag}`).test(after)) { e.preventDefault(); put(el, `></${tag}>`, tag.length + 3); }
    }
  }
  return (
    <div className={cx("h-full overflow-auto overscroll-contain", hidden && "hidden")}><div className="flex min-h-full min-w-max">
      <div aria-hidden className={cx(FONT, "sticky left-0 z-10 min-w-11 border-r border-line bg-surface py-4 pr-2.5 pl-2 text-right text-muted/70 select-none")}>{lines.map((_, i) => <div key={i} className={cx(i + 1 === line && "-mr-2.5 -ml-2 bg-warn-soft pr-2.5 pl-2 font-semibold text-warn")}>{i + 1}</div>)}</div>
      <div className="relative grid flex-1 pr-6">
        <div aria-hidden className={cx(FONT, "pointer-events-none col-start-1 row-start-1 py-4 pl-3.5")}>{lines.map((l, i) => <div key={i} className={cx("min-h-[1.6em]", i + 1 === line && "bg-warn-soft")}>{l.map(([k, t], j) => <span key={j} className={TINT[k]}>{t}</span>)}</div>)}</div>
        <textarea aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" className={cx(FONT, "col-start-1 row-start-1 resize-none overflow-hidden bg-transparent py-4 pl-3.5 text-transparent caret-ink outline-none selection:bg-brand/25 selection:text-transparent")} />
      </div>
    </div></div>
  );
}
