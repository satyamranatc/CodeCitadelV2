"use client";
import { Moon, Sun } from "./icons";
import { cx } from "./ui";

/** In its own file, so public pages don't download the dialogs and forms that live in client.tsx. */
export function ThemeToggle({ className }: { className?: string }) {
  return (
    <button type="button" aria-label="Switch between light and dark" className={cx("grid size-10 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink", className)} onClick={() => {
      const dark = document.documentElement.classList.toggle("dark");
      try { localStorage.theme = dark ? "dark" : "light"; } catch {}
      document.querySelector("meta[name=theme-color]")?.setAttribute("content", dark ? "#000000" : "#ffffff");
    }}><Moon className="size-5 dark:hidden" /><Sun className="hidden size-5 dark:block" /></button>
  );
}
