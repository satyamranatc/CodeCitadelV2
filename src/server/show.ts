import "server-only";
import { z } from "zod";
import type { Beat, MapNode, Stroke } from "@/lib/board";
import { RUNS } from "@/lib/dsa/play";
import { LABS } from "@/lib/lab";
import { runLesson } from "./lesson";

const line = (n: number) => z.coerce.string().transform((s) => s.replace(/\s+/g, " ").trim().slice(0, n)), some = line(200).nullish().transform((s) => s ?? "");
const num = (most: number) => z.coerce.number().finite().transform((n) => Math.min(most, Math.max(0, n))), at = z.tuple([num(100), num(64)]), tone = z.coerce.number().int().min(0).max(4).catch(0);
/** A list in which a broken entry is left out, and the rest still counts. */
const good = <S extends z.ZodType>(each: S, most: number) => z.array(z.unknown()).transform((l) => l.flatMap((x) => { const r = each.safeParse(x); return r.success ? [r.data as z.output<S>] : []; }).slice(0, most));

const branch = z.object({ label: line(34).pipe(z.string().min(1)), text: some, say: some, points: z.array(line(44)).nullish().transform((l) => (l ?? []).filter(Boolean).slice(0, 4)) });
const stroke = z.discriminatedUnion("t", [
  z.object({ t: z.enum(["line", "arrow"]), a: at, b: at, tone }), z.object({ t: z.literal("circle"), at, r: num(32), fill: z.boolean().optional().catch(undefined), tone }), z.object({ t: z.literal("box"), at, w: num(100), h: num(64), fill: z.boolean().optional().catch(undefined), tone }),
  z.object({ t: z.literal("path"), points: z.array(at).min(2).max(24), close: z.boolean().optional().catch(undefined), tone }), z.object({ t: z.literal("words"), at, text: line(26).pipe(z.string().min(1)), big: z.boolean().optional().catch(undefined), tone }),
]);
/** What the AI may put on the board. A picture that came back broken is left out, and the words still count. */
export const showSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("map"), middle: line(36).pipe(z.string().min(2)), branches: good(branch, 6).refine((l) => l.length > 1) }),
  z.object({ kind: z.literal("flow"), steps: good(z.object({ label: line(42).pipe(z.string().min(1)), text: some, say: some }).or(line(42).pipe(z.string().min(1)).transform((label) => ({ label, text: "", say: "" }))), 7).refine((l) => l.length > 1), links: good(z.tuple([z.coerce.number().int(), z.coerce.number().int(), z.coerce.string().default("")]).or(z.tuple([z.coerce.number().int(), z.coerce.number().int()]).transform(([a, b]) => [a, b, ""] as [number, number, string])), 12).nullish() }),
  z.object({ kind: z.literal("draw"), strokes: good(stroke, 22).refine((l) => l.length > 2) }),
  z.object({ kind: z.literal("model"), id: z.enum(LABS.map((l) => l.id) as [string, ...string[]]) }), z.object({ kind: z.literal("run"), id: z.enum(Object.keys(RUNS) as [string, ...string[]]) }),
]);
export type AiShow = z.output<typeof showSchema>;

const DRAWING = `{"kind":"draw","strokes":[6 to 18 strokes on a sheet 100 wide and 64 high, 0,0 at the top left]} for the drawing they ask for, when a few lines and circles show it truthfully. Everything has its name. When you aren't sure of the shape, use a flow or a map. Strokes: {"t":"line" or "arrow","a":[x,y],"b":[x,y]}, {"t":"circle","at":[x,y],"r":n}, {"t":"box","at":[x,y] of its top left corner,"w":n,"h":n}, {"t":"path","points":[[x,y],...]}, {"t":"words","at":[x,y],"text":a label of at most 3 words}. Each may have "tone" 0 to 4 for a colour. Keep words clear of the lines. A good drawing, "How a lens bends light": {"kind":"draw","strokes":[{"t":"path","points":[[50,8],[45,20],[43,32],[45,44],[50,56],[55,44],[57,32],[55,20]],"close":true,"tone":2},{"t":"words","at":[50,4],"text":"Lens"},{"t":"line","a":[8,20],"b":[49,20],"tone":3},{"t":"line","a":[8,32],"b":[50,32],"tone":3},{"t":"line","a":[8,44],"b":[49,44],"tone":3},{"t":"arrow","a":[49,20],"b":[86,32],"tone":3},{"t":"arrow","a":[50,32],"b":[86,32],"tone":3},{"t":"arrow","a":[49,44],"b":[86,32],"tone":3},{"t":"circle","at":[86,32],"r":2,"tone":4},{"t":"words","at":[86,40],"text":"Focus","tone":4},{"t":"words","at":[20,14],"text":"Light"}]}`;
/** For the prompt. The models and algorithms are named from the lists themselves, so a new one is known at once. A drawing is only offered when they ask for one: a loose sketch explains less than a flow. */
export const howToShow = (draws: boolean) => `"show": what you put on the large board beside you, or null. Choose what explains it best, and use it whenever they want something explained that has parts, steps, a shape or a process. null for small talk and for short answers. One of:
{"kind":"model","id":one of ${LABS.map((l) => l.id).join(", ")}} for exactly those things, in 3D
{"kind":"run","id":one of ${Object.keys(RUNS).join(", ")}} for exactly those algorithms, animated
{"kind":"map","middle":the topic,"branches":[3 to 5 of {"label":1 to 3 words,"text":one sentence of at most 130 characters that you say about it,"say":"" or the Devanagari version as above,"points":[2 to 4 of at most 5 words]}]} for a subject with several sides
{"kind":"flow","steps":[3 to 6 of {"label":1 to 4 words,"text":one sentence of at most 130 characters that says what happens there and why,"say":as above}],"links":[[from,to,"" or a short label]]} for a process, counting steps from 1${draws ? `\n${DRAWING}` : ""}`;

/** The beats of a lesson: first what is said now, and then one for every branch. */
export function beatsOf(show: AiShow, said: { text: string; say: string }): Beat[] {
  const first = { say: said.say, text: said.text };
  if (show.kind === "model") return [{ ...first, show: { kind: "model", id: show.id } }];
  // The words are the AI's, and the steps are worked out by our own program, so they are always right.
  if (show.kind === "run") { const [head, ...rest] = runLesson(show.id)?.beats ?? []; return [{ ...first, ...(head?.show ? { show: head.show } : {}) }, ...rest.filter((b) => b.show?.kind === "run")]; }
  if (show.kind === "draw") return [{ ...first, show: { kind: "draw", strokes: show.strokes as Stroke[] }, focus: "all" }];
  if (show.kind === "flow") {
    const n = show.steps.length, seen = new Set<string>(), links = (show.links ?? []).flatMap(([a, b, label]): [number, number, string][] => { const key = `${a}-${b}`; if (a === b || a < 1 || b < 1 || a > n || b > n || seen.has(key)) return []; seen.add(key); return [[a - 1, b - 1, label.replace(/\s+/g, " ").trim().slice(0, 18)]]; });
    return [{ ...first, show: { kind: "flow", nodes: show.steps.map((s) => s.label), links: links.length ? links : show.steps.slice(1).map((_, i): [number, number, string] => [i, i + 1, ""]) }, focus: "all" }, ...show.steps.flatMap((s, i) => (s.text ? [{ say: s.say || s.text, text: s.text, focus: `s${i}` }] : []))];
  }
  const nodes: MapNode[] = [{ id: "top", label: show.middle }, ...show.branches.flatMap((b, i): MapNode[] => [{ id: `b${i}`, label: b.label, note: b.text, to: "top" }, ...b.points.map((p, k) => ({ id: `b${i}p${k}`, label: p, to: `b${i}` }))])];
  return [{ ...first, show: { kind: "map", nodes }, focus: "top" }, ...show.branches.map((b, i) => ({ say: b.say || b.text || `${b.label}. ${b.points.join(", ")}.`, text: b.text || `${b.label}: ${b.points.join(", ")}.`, focus: `b${i}` }))];
}
