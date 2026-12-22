import type { ArtName } from "@/lib/roadmaps";
import type { ClassworkDoc } from "@/lib/types";
import { RoadArt } from "./roadmap-art";

/** Every kind of classwork has its own little friend, the same one wherever that kind appears. */
export const KINDS = {
  practice: ["Homework from Practice", "target"], assignment: ["Assignment", "rocket"], code: ["Coding problem", "keyboard"],
  course: ["Course homework", "browser"], notebook: ["Notebook", "editor"], material: ["Study material", "books"],
} as const satisfies Record<string, readonly [string, ArtName]>;
export type Kind = keyof typeof KINDS;
export const kindOf = (w: Pick<ClassworkDoc, "type" | "courseId" | "notebook" | "practice" | "code">): Kind => (w.courseId ? "course" : w.notebook ? "notebook" : w.practice?.length ? "practice" : w.code ? "code" : w.type === "material" ? "material" : "assignment");
export const WorkArt = ({ kind, className = "size-12" }: { kind: Kind; className?: string }) => <span aria-hidden className={`${className} shrink-0 [&>svg]:size-full`}><RoadArt name={KINDS[kind][1]} /></span>;
