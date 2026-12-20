import type { PathId } from "./types";
/** One card on the Courses page that holds several courses. `soon` are the ones being made. */
export const EDITORS = { id: "editors", name: "Master Code Editors and IDEs", line: "Know the tool you work in every day", about: "Start with VS Code, from a brand new laptop to your first program. PyCharm is next.", has: ["vscode"] as PathId[], soon: [{ name: "PyCharm", line: "The big workshop for Python", about: "Projects, the debugger and everything that PyCharm does for you." }] };
