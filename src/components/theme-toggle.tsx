"use client";
import { Moon, Sun } from "./icons";
import { cx } from "./ui";
import { setDark } from "./use-dark";

/** In its own file, so public pages don't download the dialogs and forms that live in client.tsx. */
export function ThemeToggle({ className }: { className?: string }) {
  return (
    <button type="button" aria-label="Switch between light and dark" className={cx("grid size-10 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink", className)} onClick={() => setDark(!document.documentElement.classList.contains("dark"))}><Moon className="size-5 dark:hidden" /><Sun className="hidden size-5 dark:block" /></button>
  );
}
