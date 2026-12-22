"use client";
import { flipCodeLook, useCodeLook } from "./code-look";
import { Moon, Sun } from "./icons";
import { cx } from "./ui";

/** Switches every code editor between black and white. Hidden while the whole site is dark, where there is nothing to choose. */
export function CodeLookButton({ className }: { className?: string }) {
  const { dark, fixed } = useCodeLook();
  if (fixed) return null;
  return <button type="button" onClick={flipCodeLook} aria-label={dark ? "Use a white screen for code" : "Use a black screen for code"} title={dark ? "White screen" : "Black screen"} className={cx("grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink", className)}>{dark ? <Sun className="size-4.5" aria-hidden /> : <Moon className="size-4.5" aria-hidden />}</button>;
}
