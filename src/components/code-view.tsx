"use client";
import { useMemo } from "react";
import { colorLines, type Kind } from "@/lib/code-color";
import { useCodeLook } from "./code-look";
import { cx } from "./ui";

const TINT: Record<Kind, string> = { word: "text-brand-strong", text: "text-[#0f766e] dark:text-[#5eead4]", number: "text-[#b45309] dark:text-[#fcd34d]", note: "text-muted italic", call: "text-[#0369a1] dark:text-[#7dd3fc]", "": "" };
/** Code to read, in the same colours as the editor. Without `lang` it is plain text, such as what a program prints. */
export function CodeView({ code, lang, className }: { code: string; lang?: string; className?: string }) {
  const { dark } = useCodeLook(), lines = useMemo(() => (lang ? colorLines(code, lang, "") : null), [code, lang]);
  return <pre className={cx("overflow-x-auto rounded-xl border border-line bg-surface px-4 py-3 font-mono text-base leading-relaxed whitespace-pre text-ink [tab-size:4]", dark && "dark", className)}>{lines ? lines.map((l, i) => <span key={i} className="block min-h-[1.6em]">{l.map(([k, t], j) => <span key={j} className={TINT[k]}>{t}</span>)}</span>) : code}</pre>;
}
