import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "./ui";
export function Gate({ title, art, children }: { title: string; /** A small still drawing above the title. */ art?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-10 inline-flex min-h-11 items-center"><Wordmark /></Link>
      {art}<h1 className="text-3xl">{title}</h1>{children}
    </main>
  );
}
