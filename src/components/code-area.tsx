"use client";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { colorLines, type Kind } from "@/lib/code-color";
import { suggest, type SuggestData } from "@/lib/suggest";
import { SuggestBox, type Offer } from "./suggest-box";
import { cx } from "./ui";

const TINT: Record<Kind, string> = { word: "text-brand-strong", text: "text-[#0f766e] dark:text-[#5eead4]", number: "text-[#b45309] dark:text-[#fcd34d]", note: "text-muted italic", call: "text-[#0369a1] dark:text-[#7dd3fc]", "": "" };
const FONT = "font-mono text-[length:var(--code-size,0.875rem)] leading-[1.6] [tab-size:4] whitespace-pre", SOLO = /^(area|base|br|col|hr|img|input|link|meta|source|wbr)$/i;

const PAIR: Record<string, string> = { "{": "}", "(": ")", "[": "]", '"': '"', "'": "'" }, CLOSE = new Set(Object.values(PAIR));

/** The name of the JSX tag that is still open here, "" for a fragment, or null. An arrow inside its braces doesn't close it, and inside the braces `>` is only a sign. */
function openTag(before: string): string | null {
  const hit = /(^|[^\w$)\]])<([A-Za-z][\w.]*(?=[\s])|[A-Za-z][\w.]*$|$)([^<>]*)$/.exec(before.replace(/=>/g, "=)"));
  return hit && hit[3]!.split("{").length === hit[3]!.split("}").length && !SOLO.test(hit[2]!) ? hit[2]! : null;
}

/** A small editor: colours, line numbers, closed tags and brackets. Typing goes through the browser, so undo works. Give it `lang` for a programming language; without one it writes HTML and CSS. */
export function CodeArea({ value, onChange, file, lang, label, hidden, line, onRun, notebook, maxLength, words }: { value: string; onChange: (v: string) => void; file: string; lang?: string; label: string; hidden?: boolean; line?: number | null; onRun?: () => void; /** Shift and Enter runs a cell too, as it does in Jupyter. */ notebook?: boolean; maxLength?: number; /** Turns on suggestions while typing, and names the tables and columns there are. Never given in an exam. */ words?: SuggestData }) {
  const lines = useMemo(() => colorLines(value, lang ?? "html", file), [value, lang, file]), esc = useRef(false), html = file === "index.html";
  const [offer, setOffer] = useState<Offer | null>(null), listId = useId(), close = () => setOffer(null), helps = words && (lang === "python" || lang === "mysql") ? lang : null;
  /** Looks at what is being typed and opens, changes or closes the list. Every letter is as wide as the next, so the place is simple to work out. */
  function look(el: HTMLTextAreaElement, all = false) {
    if (!helps) return;
    const at = el.selectionStart, found = at === el.selectionEnd ? suggest(helps, el.value, at, words, all) : null;
    if (!found) return setOffer(null);
    const box = el.getBoundingClientRect(), s = getComputedStyle(el), pen = document.createElement("canvas").getContext("2d"); if (!pen) return;
    pen.font = `${s.fontSize} ${s.fontFamily}`;
    const before = el.value.slice(0, found.from), row = before.split("\n").length - 1, col = found.from - (before.lastIndexOf("\n") + 1), high = parseFloat(s.lineHeight), top = box.top + parseFloat(s.paddingTop) + row * high;
    setOffer({ ...found, on: 0, typed: at - found.from, left: box.left + parseFloat(s.paddingLeft) + col * pen.measureText("0").width, line: top, top: top + high });
  }
  function pick(el: HTMLTextAreaElement, i: number) {
    const item = offer?.items[i]; if (!item || !offer) return;
    const next = el.value[el.selectionStart] ?? "", called = /^[([]/.test(next), quote = /["']/.test(el.value[offer.from - 1] ?? "") && helps === "python" ? el.value[offer.from - 1]! : "", text = called ? item.insert.replace(/[([]\|.*$/, "") : item.insert + (quote && next !== quote ? quote : ""), stop = text.indexOf("|");
    el.focus(); el.setSelectionRange(offer.from, el.selectionStart);
    put(el, text.replace("|", ""), stop < 0 ? 0 : text.length - stop - 1, false); setOffer(null);
  }
  const area = useRef<HTMLTextAreaElement>(null), jsx = lang === "jsx", TAB = jsx ? "  " : "    ";
  const put = (el: HTMLTextAreaElement, text: string, back = 0, then = true) => {
    if (!document.execCommand("insertText", false, text)) { el.setRangeText(text, el.selectionStart, el.selectionEnd, "end"); onChange(el.value); }
    if (back) el.setSelectionRange(el.selectionStart - back, el.selectionStart - back);
    if (then) look(el);
  };
  /** The same habits as VS Code: Tab indents, also several lines at once, and brackets and quotes close themselves. */
  function codeKey(e: KeyboardEvent<HTMLTextAreaElement>, el: HTMLTextAreaElement) {
    const s = el.selectionStart, end = el.selectionEnd, start = value.lastIndexOf("\n", s - 1) + 1, row = value.slice(start, s), pad = /^[ \t]*/.exec(row)![0], next = value[end] ?? "", last = value[s - 1] ?? "", some = s !== end;
    if (e.key === "Escape") { esc.current = true; return; }
    if (e.key === "Tab" && esc.current) { esc.current = false; return; }
    if (e.key !== "Shift") esc.current = false;
    if (e.key === "Tab") {
      e.preventDefault();
      if (!e.shiftKey && !value.slice(s, end).includes("\n")) return put(el, TAB);
      const stop = value.indexOf("\n", Math.max(s, end - 1)), to = stop < 0 ? value.length : stop, old = value.slice(start, to), text = old.split("\n").map((l) => (e.shiftKey ? l.replace(jsx ? /^( {1,2}|\t)/ : /^( {1,4}|\t)/, "") : l && TAB + l)).join("\n");
      if (text === old) return;
      el.setSelectionRange(start, to); put(el, text);
      if (some) el.setSelectionRange(start, start + text.length); else el.setSelectionRange(Math.max(start, s - (old.length - text.length)), Math.max(start, s - (old.length - text.length)));
    } else if (e.key === "Enter") {
      const open = jsx && (/^\s*>$/.test(row) || /<([A-Za-z][\w.]*(\s[^<>]*)?)?>$/.test(row.replace(/=>/g, "=)"))) && !row.endsWith("/>"), deeper = open || /[{([]\s*$/.test(row) || (lang === "python" && /:\s*$/.test(row)), closes = open ? value.startsWith("</", end) : /^[})\]]/.test(next);
      e.preventDefault(); put(el, `\n${pad}${deeper ? TAB : ""}${deeper && closes ? `\n${pad}` : ""}`, deeper && closes ? pad.length + 1 : 0);
    } else if (CLOSE.has(e.key) && next === e.key && !some && last !== "\\") { e.preventDefault(); el.setSelectionRange(s + 1, s + 1); }
    else if (e.key === "}" && !some && row && !row.trim()) { e.preventDefault(); el.setSelectionRange(Math.max(start, s - TAB.length), s); put(el, "}"); }
    else if (jsx && e.key === ">" && !some && last !== "=" && last !== "/") { const tag = openTag(value.slice(0, s)); if (tag !== null && !value.slice(end).trimStart().startsWith(`</${tag}>`)) { e.preventDefault(); put(el, `></${tag}>`, tag.length + 3); } }
    else if (PAIR[e.key] && !some && !/[\w"']/.test(next) && !(/["']/.test(e.key) && /[\w"'\\]/.test(last))) { e.preventDefault(); put(el, e.key + PAIR[e.key]!, 1); }
    else if (e.key === "Backspace" && !some && next && PAIR[last] === next) { e.preventDefault(); el.setSelectionRange(s - 1, s + 1); document.execCommand("delete"); }
  }
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (helps && e.ctrlKey && e.key === " ") { e.preventDefault(); look(e.currentTarget, true); return; }
    if (offer && !e.nativeEvent.isComposing && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
      const n = offer.items.length, to = e.key === "ArrowDown" ? (offer.on + 1) % n : e.key === "ArrowUp" ? (offer.on + n - 1) % n : -1;
      if (to >= 0) { e.preventDefault(); setOffer({ ...offer, on: to }); return; }
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); pick(e.currentTarget, offer.on); return; }
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOffer(null); return; }
    }
    if (offer && (/^(Arrow|Home|End|Page)/.test(e.key) || e.metaKey || e.ctrlKey || (e.shiftKey && e.key === "Enter"))) setOffer(null);
    if (notebook && e.shiftKey && e.key === "Enter") { e.preventDefault(); onRun?.(); return; }
    if (lang && (e.metaKey || e.ctrlKey)) {
      if (e.key === "Enter") { e.preventDefault(); onRun?.(); }
      // Everyone saves with Ctrl+S in VS Code. Here it saves by itself, so the habit does nothing.
      if (e.key.toLowerCase() === "s") e.preventDefault();
    }
    if (e.nativeEvent.isComposing || e.metaKey || e.ctrlKey) return;
    if (lang) return codeKey(e, e.currentTarget);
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
        <textarea ref={area} aria-label={label} {...(helps && { "aria-autocomplete": "list" as const, "aria-controls": offer ? listId : undefined, "aria-activedescendant": offer ? `${listId}-${offer.on}` : undefined })} value={value} maxLength={maxLength} onChange={(e) => { onChange(e.target.value); look(e.target); }} onKeyDown={onKeyDown} onBlur={close} onPointerDown={close} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" className={cx(FONT, "col-start-1 row-start-1 resize-none overflow-hidden bg-transparent py-4 pl-3.5 text-transparent caret-ink outline-none selection:bg-brand/25 selection:text-transparent")} />
      </div>
    </div>{offer && <SuggestBox offer={offer} id={listId} onPick={(i) => { if (area.current) pick(area.current, i); }} onClose={close} />}</div>
  );
}
