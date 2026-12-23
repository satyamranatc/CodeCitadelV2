"use client";
import dynamic from "next/dynamic";
import type { Stage as Data } from "@/lib/path/types";

const Wait = () => <div className="h-72 animate-pulse rounded-2xl bg-sunken" />;
// Only the family of parts a scene needs is downloaded.
const GitLab = dynamic(() => import("./git-lab").then((x) => x.GitLab), { loading: () => <Wait /> });
const Moving = dynamic(() => import("./moving").then((x) => x.Moving), { loading: () => <Wait /> });
const Machine = dynamic(() => import("./machines").then((x) => x.Machine), { loading: () => <Wait /> });
const Pictures = dynamic(() => import("./pictures").then((x) => x.Pictures), { loading: () => <Wait /> });
const KeyLesson = dynamic(() => import("./keyboard").then((x) => x.KeyLesson), { loading: () => <Wait /> });
const Maths = dynamic(() => import("./maths").then((x) => x.Maths), { loading: () => <Wait /> });

/** The part of a scene that can be touched. */
export function Stage({ stage, onDone }: { stage: Data; onDone?: () => void }) {
  switch (stage.v) {
    case "git": return <GitLab start={stage.start} task={stage.task} goal={stage.goal} tips={stage.tips} onDone={onDone} />;
    case "wire": case "net": case "envelope": case "speed": case "subnet": case "order": case "lanes": return <Moving stage={stage} />;
    case "pics": return <Pictures win={stage.win} mac={stage.mac} />;
    case "keys": return <KeyLesson ids={stage.ids} />;
    case "fit": case "slope": case "descent": case "curve": case "wall": case "squash": case "matrix": case "mini": case "race": case "filter": case "focus": case "heat": case "work": case "code": return <Maths stage={stage} />;
    default: return <Machine stage={stage} />;
  }
}
