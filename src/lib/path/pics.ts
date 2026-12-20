/** What a picture in a lesson shows. `ring` names the one thing to look at or click. */
export type Os = "win" | "mac";
export type Draw =
  /** A code editor. Lines of code are short, so they fit on a phone. */
  | { w: "code"; side?: "files" | "search" | "git" | "run" | "ext" | "none"; folder?: string; files?: string[]; tab?: string; unsaved?: boolean; code?: string[]; bad?: number; term?: string[]; palette?: [typed: string, options: string[]]; ask?: [title: string, text: string, buttons: string[]]; menu?: [name: string, items: string[], on: number]; list?: [name: string, about: string, button?: string][]; light?: boolean; big?: boolean; status?: string; ring?: string }
  | { w: "web"; url: string; title: string; text?: string; buttons?: string[]; saved?: string; ring?: string }
  | { w: "folder"; title: string; items: [kind: "folder" | "file" | "app" | "box", name: string][]; drag?: boolean; ring?: string }
  | { w: "box"; title: string; text: string; ticks?: [string, boolean][]; buttons: string[]; ring?: string }
  | { w: "find"; typed: string; found: string; ring?: string }
  | { w: "dock"; item: string; ring?: string };
export interface Pic { say: string; d: Draw }
export const OS_NAME: Record<Os, string> = { win: "Windows", mac: "Mac" };
