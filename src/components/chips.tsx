"use client";
import { useId, type ReactNode } from "react";
import { cx } from "./ui";

/** One answer out of a few, each a finger wide. They are real radio buttons, so the arrow keys and screen readers work. */
export function Chips<T extends string | number>({ label, items, value, onChange, hint, disabled, className }: { label: string; items: readonly (readonly [T, ReactNode])[]; value: T | ""; onChange: (v: T) => void; hint?: ReactNode; disabled?: boolean; className?: string }) {
  const name = useId();
  return (
    <fieldset className={className} disabled={disabled}>
      <legend className="mb-2 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">{items.map(([id, text]) => (
        <label key={id} className={cx("flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line-strong px-4 font-medium text-muted transition-colors hover:text-ink", "has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-strong has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand [&_svg]:size-4.5 [&_svg]:shrink-0")}>
          <input type="radio" name={name} className="sr-only" checked={value === id} onChange={() => onChange(id)} />{text}
        </label>
      ))}</div>
      {hint && <p className="mt-2 text-sm text-muted">{hint}</p>}
    </fieldset>
  );
}
