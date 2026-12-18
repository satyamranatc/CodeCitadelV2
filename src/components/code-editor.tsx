"use client";
import type { editor } from "monaco-editor/editor/editor.api";
import { useEffect, useRef, useState } from "react";
import { CodeArea } from "./code-area";
import { cx } from "./ui";

const NAMES: Record<string, string> = { c: "c", cpp: "cpp", java: "java", python: "python", javascript: "javascript", mysql: "mysql", html: "html", dax: "msdax" };
interface Props { value: string; onChange: (v: string) => void; lang: string; file: string; label: string; maxLength: number; line?: number | null; onRun?: () => void; /** Changes when `value` was replaced by a button, not by typing. Undo still brings the old code back. */ fresh?: number }

/**
 * Monaco, the editor inside VS Code. Phones and tablets get our own small editor, because Monaco doesn't work with a touch keyboard,
 * and so does anybody whose browser can't load Monaco. An exam never waits for an editor.
 */
export function CodeEditor(p: Props) {
  const [kind, setKind] = useState<"wait" | "monaco" | "plain">("wait"), host = useRef<HTMLDivElement>(null), ed = useRef<editor.IStandaloneCodeEditor | null>(null), marks = useRef<editor.IEditorDecorationsCollection | null>(null), now = useRef(p);
  useEffect(() => { now.current = p; });
  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches) { const t = setTimeout(() => setKind("plain")); return () => clearTimeout(t); }
    let gone = false, stop = () => {};
    const late = setTimeout(() => { gone = true; setKind("plain"); }, 12_000);
    void import("@/lib/monaco").then(({ monaco }) => {
      clearTimeout(late);
      if (gone || !host.current) return;
      const root = document.documentElement, look = () => monaco.editor.setTheme(root.classList.contains("dark") ? "citadel-dark" : "citadel-light");
      look();
      const first = now.current, model = monaco.editor.createModel(first.value.replace(/\r\n/g, "\n"), NAMES[first.lang] ?? "plaintext");
      model.setEOL(monaco.editor.EndOfLineSequence.LF); model.updateOptions({ bracketColorizationOptions: { enabled: false, independentColorPoolPerBracketType: false } });
      const e = monaco.editor.create(host.current, {
        model, ariaLabel: `${first.label}. Press Control and M so that Tab leaves the editor.`, automaticLayout: true, fontFamily: getComputedStyle(host.current).fontFamily, fontSize: 14, lineHeight: 22, fontLigatures: false,
        minimap: { enabled: false }, scrollBeyondLastLine: false, padding: { top: 14, bottom: 14 }, tabSize: 4, insertSpaces: true, detectIndentation: false, renderLineHighlight: "line", lineNumbersMinChars: 3, smoothScrolling: true, bracketPairColorization: { enabled: false }, overviewRulerLanes: 0, scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, alwaysConsumeMouseWheel: false },
        // Nothing here may finish the answer, and a plain text box is what the exam's copy and paste rules watch.
        editContext: false, contextmenu: false, quickSuggestions: false, suggestOnTriggerCharacters: false, wordBasedSuggestions: "off", parameterHints: { enabled: false }, hover: { enabled: "off" }, links: false, dragAndDrop: false, dropIntoEditor: { enabled: false }, pasteAs: { enabled: false }, unicodeHighlight: { ambiguousCharacters: false },
      });
      ed.current = e; marks.current = e.createDecorationsCollection();
      e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => now.current.onRun?.());
      model.onDidChangeContent(() => {
        const v = model.getValue();
        if (v.length > now.current.maxLength) queueMicrotask(() => void model.undo()); else now.current.onChange(v);
      });
      void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
      const watch = new MutationObserver(look); watch.observe(root, { attributeFilter: ["class"] });
      stop = () => { watch.disconnect(); e.dispose(); model.dispose(); ed.current = null; };
      setKind("monaco");
    }, () => { clearTimeout(late); if (!gone) setKind("plain"); });
    return () => { gone = true; clearTimeout(late); stop(); };
  }, []);
  const { fresh, line } = p;
  useEffect(() => {
    const e = ed.current, m = e?.getModel();
    if (!fresh || !e || !m) return;
    e.pushUndoStop(); e.executeEdits("reset", [{ range: m.getFullModelRange(), text: now.current.value }]); e.pushUndoStop(); e.setPosition({ lineNumber: 1, column: 1 }); e.focus();
  }, [fresh]);
  useEffect(() => {
    const e = ed.current; if (!e) return;
    const at = line && line <= (e.getModel()?.getLineCount() ?? 0) ? line : 0;
    marks.current?.set(at ? [{ range: { startLineNumber: at, startColumn: 1, endLineNumber: at, endColumn: 1 }, options: { isWholeLine: true, className: "bg-warn-soft", linesDecorationsClassName: "border-l-4 border-warn" } }] : []);
    if (at) e.revealLineInCenterIfOutsideViewport(at);
  }, [line, kind]);
  if (kind === "plain") return <CodeArea lang={p.lang} file={p.file} label={p.label} value={p.value} maxLength={p.maxLength} line={p.line ?? null} {...(p.onRun && { onRun: p.onRun })} onChange={p.onChange} />;
  return <div className="relative h-full"><div ref={host} className={cx("absolute inset-0 font-mono", kind === "wait" && "invisible")} />{kind === "wait" && <p className="p-4 text-muted" role="status">Opening the editor</p>}</div>;
}
