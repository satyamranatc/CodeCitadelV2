"use client";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { toast } from "sonner";
import { countWords, notebookHtmlToText, sanitizeNotebookHtml, type NotebookTheme } from "@/lib/notebook-templates";
import { plural } from "@/lib/format";
import { Bullets, Code2, Marker, Numbers, QuoteMark } from "./icons";
import { cx } from "./ui";

export const PAPERS: Record<NotebookTheme, { name: string; look: string }> = {
  cream: { name: "Cream", look: "paper paper-cream" }, classic: { name: "White", look: "paper" }, grid: { name: "Squares", look: "paper paper-grid" }, sky: { name: "Blue", look: "paper paper-sky" },
};
const paperOf = (theme?: NotebookTheme | "" | null) => PAPERS[theme || "cream"] ?? PAPERS.cream;

/** The four papers, shown as four small sheets. */
export const PaperPicker = ({ value, onChange }: { value: NotebookTheme; onChange: (t: NotebookTheme) => void }) => (
  <div role="group" aria-label="Paper" className="grid grid-cols-4 gap-2">{(Object.keys(PAPERS) as NotebookTheme[]).map((k) => (
    <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)} className="group text-sm text-muted aria-pressed:font-medium aria-pressed:text-brand-strong">
      <span className={cx(PAPERS[k].look, "mb-1 block h-12 rounded-lg border transition-colors", k === "grid" ? "bg-size-[0.6rem_0.6rem]!" : "bg-size-[100%_0.6rem]!", k === value ? "border-brand ring-1 ring-brand" : "border-line group-hover:border-line-strong")} />{PAPERS[k].name}
    </button>))}
  </div>
);

const Rings = () => <div aria-hidden className="flex justify-around border-b border-line bg-sunken px-6 py-2.5">{Array.from({ length: 12 }, (_, i) => <span key={i} className={cx("h-4 w-1.5 rounded-full bg-brand-pale", i > 7 && "max-sm:hidden")} />)}</div>;
const Margin = () => <span aria-hidden className="pointer-events-none absolute inset-y-0 left-10 hidden w-px bg-(--edge) sm:block" />;
const PAGE = "paper-writing px-5 pt-2 pb-8 sm:pr-8 sm:pl-14";

/** A notebook to read: the page as the student wrote it. */
export function NotebookPreview({ html, theme, title }: { html: string; theme?: NotebookTheme | ""; title?: string }) {
  const safe = sanitizeNotebookHtml(html), words = countWords(notebookHtmlToText(safe));
  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <div className="flex items-center justify-between gap-3 bg-surface px-5 py-3"><span className="min-w-0 truncate font-medium">{title ?? "Notebook"}</span><span className="num shrink-0 text-sm text-muted">{plural(words, "word")}</span></div>
      <Rings />
      <div tabIndex={0} role="region" aria-label={title ?? "Notebook"} className={cx("relative max-h-[40rem] overflow-y-auto", paperOf(theme).look, "bg-local!")}><Margin /><div className={PAGE} dangerouslySetInnerHTML={{ __html: safe || "<p>Nothing is written here.</p>" }} /></div>
    </div>
  );
}

const escape = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const same = (x: string) => x.replace(/\s+/g, " ").trim();
/** Typing one of these and a space at the start of a line starts that kind of line. */
const SHORTCUTS: Record<string, [string, string?]> = { "#": ["formatBlock", "H2"], "##": ["formatBlock", "H3"], "-": ["insertUnorderedList"], "*": ["insertUnorderedList"], "1.": ["insertOrderedList"], ">": ["formatBlock", "BLOCKQUOTE"] };
const inside = (tag: string, root: HTMLElement | null) => { const n = getSelection()?.anchorNode, el = n instanceof Element ? n : n?.parentElement, hit = el?.closest(tag); return hit && root?.contains(hit) ? hit : null; };

const Tool = ({ name, on, act, children }: { name: string; on: boolean; act: () => void; children: ReactNode }) => (
  <button type="button" aria-label={name} title={name} aria-pressed={on} onMouseDown={(e) => e.preventDefault()} onClick={act} className="grid size-11 shrink-0 place-items-center rounded-lg text-ink transition-colors hover:bg-sunken aria-pressed:bg-brand-soft aria-pressed:text-brand-strong sm:size-10 [&_svg]:size-5">{children}</button>
);
const Gap = () => <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />;

/** A page to write on. With `ownWords`, text from outside can't be pasted, but moving your own lines around is fine. */
export function PageEditor({ html, onChange, placeholder, label, theme, ownWords, page, top, tall }: {
  html: string; onChange: (html: string) => void; placeholder: string; label: string; theme?: NotebookTheme; ownWords?: boolean; page?: RefObject<HTMLDivElement | null>; /** Sits at the end of the toolbar. */ top?: ReactNode; tall?: boolean;
}) {
  const inner = useRef<HTMLDivElement>(null), ref = page ?? inner, mine = useRef("");
  const [first] = useState(html), [empty, setEmpty] = useState(!notebookHtmlToText(html)), [on, setOn] = useState<string[]>([]);
  // The browser owns what is inside the page. React only fills it once, so the cursor never jumps.
  useEffect(() => { if (ref.current) ref.current.innerHTML = sanitizeNotebookHtml(first); document.execCommand("defaultParagraphSeparator", false, "p"); }, [ref, first]);

  const sync = () => { const now = ref.current?.innerHTML ?? ""; setEmpty(!notebookHtmlToText(now) && !/<(li|h[1-4]|blockquote|pre|hr)/i.test(now)); onChange(now); };
  const refuse = () => toast.error("Write it in your own words. Pasting from outside is off here.", { id: "own-words" });
  useEffect(() => {
    const el = ref.current;
    if (!el || !ownWords) return;
    // Phone keyboards and drag and drop skip the paste event, so they are caught here.
    const stop = (e: InputEvent) => { if (e.inputType === "insertFromPaste" || e.inputType === "insertFromDrop") { e.preventDefault(); refuse(); } };
    el.addEventListener("beforeinput", stop);
    return () => el.removeEventListener("beforeinput", stop);
  }, [ref, ownWords]);
  useEffect(() => {
    const look = () => {
      if (!ref.current?.contains(getSelection()?.anchorNode ?? null)) return;
      const now = ["bold", "italic", "underline", "insertUnorderedList", "insertOrderedList"].filter((c) => document.queryCommandState(c)).concat(["h2", "h3", "blockquote", "pre", "code", "mark"].filter((t) => inside(t, ref.current)));
      setOn((old) => (old.join() === now.join() ? old : now));
    };
    document.addEventListener("selectionchange", look);
    return () => document.removeEventListener("selectionchange", look);
  }, [ref]);

  const does = (cmd: string, value?: string) => {
    ref.current?.focus(); document.execCommand(cmd, false, value);
    // The browser starts a list inside the paragraph. It is taken out, and the cursor goes back where it was.
    const list = inside("p > ul, p > ol", ref.current), sel = getSelection(), at = sel?.anchorNode, by = sel?.anchorOffset ?? 0;
    if (list) { list.parentElement!.replaceWith(list); if (at?.isConnected) sel!.collapse(at, by); }
    sync();
  };
  const block = (tag: string) => does("formatBlock", inside(tag, ref.current) ? "P" : tag.toUpperCase());
  /** Highlight and code go around the chosen words, and come off when pressed again. */
  const wrap = (tag: "mark" | "code") => {
    ref.current?.focus();
    const old = inside(tag, ref.current), words = getSelection()?.toString() ?? "";
    if (old) { old.replaceWith(...old.childNodes); return sync(); }
    if (tag === "code" && (!words || words.includes("\n"))) return block("pre");
    if (!words || words.includes("\n")) return void toast("Choose some words in one line first.", { id: "choose-words" });
    does("insertHTML", `<${tag}>${escape(words)}</${tag}>\u200b`);
  };
  const shortcut = (e: React.KeyboardEvent) => {
    const sel = getSelection(), node = sel?.anchorNode;
    if (e.key === "Enter" && !e.shiftKey && (inside("h2", ref.current) || inside("h3", ref.current))) { e.preventDefault(); document.execCommand("insertParagraph"); document.execCommand("formatBlock", false, "P"); return sync(); }
    if (e.key !== " " || !sel?.isCollapsed || node?.nodeType !== Node.TEXT_NODE || node.previousSibling || inside("li", ref.current) || inside("pre", ref.current)) return;
    const typed = node.textContent!.slice(0, sel.anchorOffset), go = Object.hasOwn(SHORTCUTS, typed) ? SHORTCUTS[typed] : undefined;
    if (!go) return;
    e.preventDefault();
    for (let i = 0; i < typed.length; i++) document.execCommand("delete");
    does(...go);
  };

  return (
    <div className={cx("rounded-2xl border border-line bg-surface focus-within:border-brand-mid", tall && "flex min-h-0 flex-1 flex-col")}>
      <div className="sticky top-0 z-10 flex items-center gap-2 rounded-t-2xl border-b border-line bg-surface px-2 py-1">
        <div role="toolbar" aria-label="Writing tools" className="flex min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none]">
          <Tool name="Heading" on={on.includes("h2")} act={() => block("h2")}><b className="text-lg">H</b></Tool><Tool name="Small heading" on={on.includes("h3")} act={() => block("h3")}><b className="text-sm">H</b></Tool><Gap />
          <Tool name="Bold" on={on.includes("bold")} act={() => does("bold")}><b>B</b></Tool><Tool name="Italic" on={on.includes("italic")} act={() => does("italic")}><i className="font-serif text-lg">I</i></Tool><Tool name="Underline" on={on.includes("underline")} act={() => does("underline")}><u>U</u></Tool><Tool name="Highlight" on={on.includes("mark")} act={() => wrap("mark")}><Marker /></Tool><Gap />
          <Tool name="Bullet points" on={on.includes("insertUnorderedList")} act={() => does("insertUnorderedList")}><Bullets /></Tool><Tool name="Numbered points" on={on.includes("insertOrderedList")} act={() => does("insertOrderedList")}><Numbers /></Tool><Tool name="Quote" on={on.includes("blockquote")} act={() => block("blockquote")}><QuoteMark /></Tool><Tool name="Code" on={on.includes("pre") || on.includes("code")} act={() => (on.includes("pre") ? block("pre") : wrap("code"))}><Code2 /></Tool>
        </div>
        {top}
      </div>
      {theme && <Rings />}
      <div className={cx("relative overflow-hidden rounded-b-2xl", theme && paperOf(theme).look, tall && "min-h-0 flex-1 overflow-y-auto bg-local!")}>
        {theme && <Margin />}
        {empty && <p aria-hidden className={cx("pointer-events-none absolute inset-x-0 top-0 opacity-60", theme ? PAGE : "px-4 py-3 text-muted")}>{placeholder}</p>}
        <div ref={ref} contentEditable suppressContentEditableWarning role="textbox" aria-multiline aria-label={label} spellCheck onInput={sync} onKeyDown={shortcut}
          onCopy={() => { mine.current = same(getSelection()?.toString() ?? ""); }} onCut={() => { mine.current = same(getSelection()?.toString() ?? ""); }}
          onDrop={ownWords ? (e) => { e.preventDefault(); refuse(); } : undefined}
          onPaste={(e) => {
            e.preventDefault();
            const text = e.clipboardData.getData("text/plain");
            if (ownWords && (!text.trim() || same(text) !== mine.current)) return refuse();
            const rich = sanitizeNotebookHtml(e.clipboardData.getData("text/html").replace(/^[\s\S]*<body[^>]*>|<\/body>[\s\S]*$/gi, ""));
            does("insertHTML", rich || escape(text).replace(/\n/g, "<br />"));
          }}
          className={cx("outline-none", theme ? cx(PAGE, "min-h-[30rem]") : "writing min-h-32 px-4 py-3")} />
      </div>
    </div>
  );
}
