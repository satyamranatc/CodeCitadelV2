"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return <main className="mx-auto max-w-md px-4 py-24"><h1>This page didn&rsquo;t load</h1><p className="mt-2 text-muted">The server may be busy or your connection dropped. Your saved work is safe.</p><Button className="mt-6" onClick={reset}>Try again</Button>{error.digest && <p className="mt-6 text-sm text-muted">Reference {error.digest}</p>}</main>;
}
