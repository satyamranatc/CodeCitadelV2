import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./ui";
export function Gate({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-10 flex items-center gap-2.5 text-lg font-semibold [font-stretch:114%]"><Logo />CodeCitadel</Link>
      <h1 className="text-3xl">{title}</h1>{children}
    </main>
  );
}
