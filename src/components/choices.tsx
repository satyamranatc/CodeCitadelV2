"use client";
import clsx from "clsx";
import { LayoutGroup } from "motion/react";
import * as m from "motion/react-m";
import { useId, type ReactNode } from "react";
import Link from "./link";

/** A few choices that change what a page shows. They are links, so a choice can be shared and Back undoes it. The white piece slides to the one chosen. */
export function Choices({ label, items }: { label: string; items: { href: string; label: ReactNode; on: boolean }[] }) {
  const id = useId();
  return (
    // Measured from its own row, so the piece never flies in from where the row stood before the page changed.
    <m.nav layoutRoot layoutScroll aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-sunken p-1 [scrollbar-width:none]">
      <LayoutGroup id={id}>{items.map((i) => (
        <Link key={i.href} href={i.href} scroll={false} aria-current={i.on ? "true" : undefined} className={clsx("relative isolate inline-flex min-h-10 shrink-0 items-center rounded-lg px-3.5 font-medium whitespace-nowrap transition-colors", i.on ? "text-ink" : "text-muted hover:text-ink")}>
          {i.on && <m.span layoutId="choice" aria-hidden className="absolute inset-0 -z-10 bg-surface shadow-sm" style={{ borderRadius: 8 }} transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          {i.label}
        </Link>
      ))}</LayoutGroup>
    </m.nav>
  );
}
