import * as monaco from "monaco-editor/editor/editor.api";
import "monaco-editor/features/codeEditor/register";
import "monaco-editor/features/bracketMatching/register";
import "monaco-editor/features/caretOperations/register";
import "monaco-editor/features/clipboard/register";
import "monaco-editor/features/comment/register";
import "monaco-editor/features/cursorUndo/register";
import "monaco-editor/features/folding/register";
import "monaco-editor/features/indentation/register";
import "monaco-editor/features/lineSelection/register";
import "monaco-editor/features/linesOperations/register";
import "monaco-editor/features/multicursor/register";
import "monaco-editor/features/smartSelect/register";
import "monaco-editor/features/toggleTabFocusMode/register";
import "monaco-editor/features/wordHighlighter/register";
import "monaco-editor/features/wordOperations/register";
import "monaco-editor/languages/definitions/cpp/register";
import "monaco-editor/languages/definitions/html/register";
import "monaco-editor/languages/definitions/java/register";
import "monaco-editor/languages/definitions/javascript/register";
import "monaco-editor/languages/definitions/msdax/register";
import "monaco-editor/languages/definitions/mysql/register";
import "monaco-editor/languages/definitions/python/register";

/**
 * The editor from VS Code, with only the parts an exam needs. Suggestions, the command list and the find box are left out on purpose:
 * the first two would help with answers, and Escape in a find box would also leave full screen.
 */
self.MonacoEnvironment = { getWorker: () => new Worker(new URL("./monaco-worker.ts", import.meta.url), { type: "module" }) };

const theme = (dark: boolean): monaco.editor.IStandaloneThemeData => {
  const c = dark ? { bg: "#0c0c0f", ink: "#f1f5f9", dim: "#6b7080", word: "#a5b4fc", text: "#5eead4", number: "#fcd34d", call: "#7dd3fc", line: "#16161b", pick: "#3730a3", edge: "#2a2a32" } : { bg: "#ffffff", ink: "#0f172a", dim: "#64748b", word: "#4338ca", text: "#0f766e", number: "#b45309", call: "#0369a1", line: "#f5f7fb", pick: "#c7d2fe", edge: "#e2e8f0" };
  return {
    base: dark ? "vs-dark" : "vs", inherit: true,
    rules: [["", c.ink], ["comment", c.dim, "italic"], ["keyword", c.word], ["string", c.text], ["number", c.number], ["type", c.call], ["predefined", c.call], ["annotation", c.call], ["tag", c.word], ["attribute.name", c.call], ["attribute.value", c.text], ["delimiter", c.ink], ["operator", c.ink]].map(([token, color, fontStyle]) => ({ token: token!, foreground: color!.slice(1), ...(fontStyle && { fontStyle }) })),
    colors: { "editor.background": c.bg, "editor.foreground": c.ink, "editorLineNumber.foreground": c.dim, "editorLineNumber.activeForeground": c.ink, "editor.lineHighlightBackground": c.line, "editor.lineHighlightBorder": "#00000000", "editor.selectionBackground": c.pick, "editorIndentGuide.background1": c.edge, "editorCursor.foreground": c.ink, "editorGutter.background": c.bg, "focusBorder": "#00000000" },
  };
};
monaco.editor.defineTheme("citadel-light", theme(false));
monaco.editor.defineTheme("citadel-dark", theme(true));
export { monaco };
