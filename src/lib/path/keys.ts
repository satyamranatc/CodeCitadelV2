import type { Os } from "./pics";

/** The keys of a laptop, in rows: the name of each key, and how wide it is. */
export const BOARD: Record<Os, [key: string, wide?: number][][]> = (() => {
  const row = (s: string): [string][] => s.split(" ").map((k) => [k]), f = row("f1 f2 f3 f4 f5 f6 f7 f8 f9 f10 f11 f12");
  const middle: [string, number?][][] = [[...row("` 1 2 3 4 5 6 7 8 9 0 - ="), ["backspace", 2]], [["tab", 1.5], ...row("q w e r t y u i o p [ ]"), ["\\", 1.5]], [["caps", 1.8], ...row("a s d f g h j k l ; '"), ["enter", 2.2]], [["shift", 2.3], ...row("z x c v b n m , . /"), ["rshift", 2.7]]];
  return {
    win: [[["esc"], ...f, ["prtsc"], ["del"]], ...middle, [["ctrl", 1.3], ["fn"], ["win", 1.1], ["alt", 1.1], ["space", 4.5], ["ralt", 1.1], ["rctrl", 1], ["left"], ["up"], ["down"], ["right"]]],
    mac: [[["esc", 1.5], ...f, ["power", 1.5]], ...middle, [["fn"], ["ctrl"], ["opt", 1.1], ["cmd", 1.4], ["space", 4.6], ["rcmd", 1.4], ["ropt", 1.1], ["left"], ["up"], ["down"], ["right"]]],
  };
})();
const SAME: Record<string, string> = { tab: "Tab", caps: "Caps", esc: "Esc", fn: "Fn", space: "Space", left: "←", right: "→", up: "↑", down: "↓", prtsc: "PrtSc", del: "Del", power: "Power", home: "Home", end: "End" };
/** How a key is written on the keyboard of each computer. */
const NAMES: Record<Os, Record<string, string>> = { win: { ...SAME, ctrl: "Ctrl", win: "Win", alt: "Alt", shift: "Shift", enter: "Enter", backspace: "Backspace" }, mac: { ...SAME, ctrl: "⌃ Ctrl", opt: "⌥ Option", cmd: "⌘ Cmd", shift: "⇧ Shift", enter: "Return", backspace: "Delete" } };
/** The right Shift and its neighbours do the same as the left ones. */
export const plain = (k: string) => (/^r(shift|ctrl|alt|cmd|opt)$/.test(k) ? k.slice(1) : k);
export const label = (k: string, os: Os) => NAMES[os][plain(k)] ?? plain(k).toUpperCase();
/** Keys that are held while another one is pressed. */
export const HELD = new Set(["ctrl", "alt", "shift", "win", "cmd", "opt", "fn"]);

export interface Shortcut { id: string; area: "life" | "code"; group: string; name: string; /** When to use it. */ say: string; win?: string[]; mac?: string[]; /** The real keys would do something to this page or this computer, so it is only tried on the picture. */ real?: boolean }
const k = (area: Shortcut["area"], group: string, id: string, name: string, win: string, mac: string, say: string, real = false): Shortcut => ({ id, area, group, name, say, ...(win && { win: win.split(" ") }), ...(mac && { mac: mac.split(" ") }), ...(real && { real }) });
const life = (group: string, rows: [string, string, string, string, string, true?][]) => rows.map(([id, name, win, mac, say, real]) => k("life", group, id, name, win, mac, say, real));
const code = (group: string, rows: [string, string, string, string, string, true?][]) => rows.map(([id, name, win, mac, say, real]) => k("code", group, id, name, win, mac, say, real));

export const KEYS: Shortcut[] = [
  ...life("Text and files", [
    ["copy", "Copy", "ctrl c", "cmd c", "Select something first. Then copy it."],
    ["cut", "Cut", "ctrl x", "cmd x", "Takes it away from here, so you can put it somewhere else."],
    ["paste", "Paste", "ctrl v", "cmd v", "Puts down what you copied or cut."],
    ["undo", "Undo", "ctrl z", "cmd z", "Takes back your last step. Press it again to go further back."],
    ["redo", "Redo", "ctrl y", "cmd shift z", "Brings back what you have just undone."],
    ["all", "Select all", "ctrl a", "cmd a", "Marks everything at once."],
    ["save", "Save", "ctrl s", "cmd s", "Press it often. Then you never lose your work."],
    ["search", "Find on this page", "ctrl f", "cmd f", "Type a word and jump to it. It works in nearly every app."],
    ["print", "Print", "ctrl p", "cmd p", "Also the way to save a page as a PDF."],
    ["wordleft", "Jump one word back", "ctrl left", "opt left", "Much faster than pressing the arrow ten times."],
    ["delword", "Delete a whole word", "ctrl backspace", "opt backspace", "Deletes the word before the cursor."],
  ]),
  ...life("Apps and windows", [
    ["switch", "Go to another app", "alt tab", "cmd tab", "Hold the first key and press Tab until you reach the app you want.", true],
    ["desktop", "Show the desktop", "win d", "fn h", "All windows move away. Press it again and they come back.", true],
    ["half", "Put a window on the left half", "win left", "ctrl fn left", "Two windows side by side: notes left, video right. On a Mac it needs macOS 15 or newer.", true],
    ["open", "Find and open anything", "win s", "cmd space", "Type the name of an app or a file and press Enter.", true],
    ["quit", "Close the app", "alt f4", "cmd q", "Closes the whole app. Save your work first.", true],
    ["stuck", "Stop an app that is stuck", "ctrl shift esc", "cmd opt esc", "Choose the app that doesn't answer, and end it.", true],
    ["lock", "Lock the computer", "win l", "cmd ctrl q", "Do this every time you leave your seat.", true],
  ]),
  ...life("Browser", [
    ["newtab", "Open a new tab", "ctrl t", "cmd t", "A fresh page, and the old ones stay open.", true],
    ["closetab", "Close this tab", "ctrl w", "cmd w", "Closes only the tab you are looking at.", true],
    ["reopen", "Bring back a closed tab", "ctrl shift t", "cmd shift t", "Closed the wrong one? This brings it back.", true],
    ["address", "Go to the address bar", "ctrl l", "cmd l", "Type a new address or a search at once.", true],
    ["reload", "Load the page again", "ctrl r", "cmd r", "The first thing to try when a page looks wrong.", true],
    ["bigger", "Make the page bigger", "ctrl =", "cmd =", "For small text. The same keys with - make it smaller again."],
  ]),
  ...life("Screenshots and more", [
    ["shot", "Take a picture of one part", "win shift s", "cmd shift 4", "Then draw a box around the part you want. On Windows, it is copied and you can paste it.", true],
    ["shotall", "Take a picture of the full screen", "win prtsc", "cmd shift 3", "Windows saves it in Pictures, Screenshots. A Mac saves it on the desktop.", true],
    ["emoji", "Open the emoji list", "win .", "cmd ctrl space", "Works wherever you can type.", true],
    ["clip", "See all you have copied", "win v", "", "Windows can remember more than one copy. Turn it on the first time you press this.", true],
    ["rename", "Rename a file", "f2", "enter", "Click the file once, then press it."],
    ["newfolder", "Make a new folder", "ctrl shift n", "cmd shift n", "Works in File Explorer and in Finder. In a browser, the same keys open a private window.", true],
  ]),
  ...code("Find your way", [
    ["palette", "Command Palette", "ctrl shift p", "cmd shift p", "Every command of VS Code in one list. Learn this one first."],
    ["quick", "Open a file by its name", "ctrl p", "cmd p", "Type a few letters of the name and press Enter."],
    ["explorer", "Show your files", "ctrl shift e", "cmd shift e", "Opens the Explorer on the side."],
    ["sidebar", "Hide or show the side bar", "ctrl b", "cmd b", "More room for your code."],
    ["terminal", "Open the terminal", "ctrl `", "ctrl `", "The key is under Esc. It is Ctrl on a Mac too."],
    ["findall", "Search in all files", "ctrl shift f", "cmd shift f", "Finds a word in the whole folder."],
    ["extensions", "Open Extensions", "ctrl shift x", "cmd shift x", "Add new powers to VS Code."],
    ["settings", "Open Settings", "ctrl ,", "cmd ,", "Text size, colours, auto save and much more.", true],
    ["goline", "Go to a line", "ctrl g", "ctrl g", "An error says line 42? Go there at once."],
  ]),
  ...code("Write faster", [
    ["comment", "Turn a line into a comment", "ctrl /", "cmd /", "Press it again to turn it back into code."],
    ["moveup", "Move a line up", "alt up", "opt up", "Take the whole line with you. With the down arrow, it goes down."],
    ["copyline", "Copy a line down", "shift alt down", "shift opt down", "Makes the same line again under this one."],
    ["delline", "Delete a line", "ctrl shift k", "cmd shift k", "No need to select it first."],
    ["below", "Start a new line below", "ctrl enter", "cmd enter", "Works from the middle of a line."],
    ["indent", "Move a line to the right", "ctrl ]", "cmd ]", "With [ it moves back to the left. Very useful in Python."],
    ["format", "Make the code tidy", "shift alt f", "shift opt f", "Fixes the spaces of the whole file. Some languages need an extension for it."],
    ["wrap", "Fold long lines", "alt z", "opt z", "Long lines go on below, so you don't scroll sideways."],
  ]),
  ...code("Change many things", [
    ["next", "Select the same word again", "ctrl d", "cmd d", "Press it three times and change three words at once."],
    ["every", "Select that word everywhere", "ctrl shift l", "cmd shift l", "All places in this file together."],
    ["cursor", "Add a cursor below", "ctrl alt down", "cmd opt down", "Type on two lines at the same time."],
    ["replace", "Find and replace", "ctrl h", "cmd opt f", "Change one word for another in this file."],
    ["renameall", "Rename a variable", "f2", "f2", "Changes the name wherever it is used. On most Macs, hold Fn too."],
    ["define", "Go to where it was made", "f12", "f12", "Jumps to the function itself. On most Macs, hold Fn too."],
    ["fix", "Show a quick fix", "ctrl .", "cmd .", "Put the cursor on the red line and ask for help."],
    ["suggest", "Show suggestions", "ctrl space", "ctrl space", "When the list of words is gone, bring it back."],
    ["problems", "Show all problems", "ctrl shift m", "cmd shift m", "Every error in one list."],
    ["run", "Run the program", "ctrl f5", "ctrl f5", "Runs it without stopping anywhere. On most Macs, hold Fn too."],
  ]),
];
export const SHORTCUT: Record<string, Shortcut> = Object.fromEntries(KEYS.map((s) => [s.id, s]));
