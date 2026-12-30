import type { Metadata } from "next";
import Link from "@/components/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { WayIn } from "@/components/notes-progress";
import { LinkButton, Wordmark } from "@/components/ui";
import { AUTHOR, PRIME_STEP } from "@/lib/site";

export const metadata: Metadata = { robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } } };
const READ = [["/practice", "Practice"], ["/notes", "Notes"]] as const;

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header data-shell className="sticky top-0 z-30 bg-bg pt-[env(safe-area-inset-top)] lg:relative lg:bg-transparent"><div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-8 sm:py-4">
        <Link href="/" className="relative isolate inline-flex min-h-11 items-center before:pointer-events-none before:absolute before:-inset-x-7 before:-inset-y-3 before:-z-10 before:rounded-full before:bg-[radial-gradient(closest-side,var(--bg)_58%,transparent_100%)] before:opacity-95"><Wordmark /></Link>
        <nav className="flex items-center gap-1">
          {READ.map(([href, name]) => <LinkButton key={href} href={href} variant="quiet" className="max-lg:hidden">{name}</LinkButton>)}
          <ThemeToggle /><WayIn />
        </nav></div>
      </header>
      <main className="flex-1">{children}</main>
      <footer data-shell className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 pt-8 pb-[calc(2rem+env(safe-area-inset-bottom))] text-muted sm:px-8">
          <p>CodeCitadel is made by <a href={PRIME_STEP} target="_blank" rel="noopener" className="font-medium text-ink underline decoration-[#008080] underline-offset-4">The Prime Step</a> Computer Classes, Indore. Built and managed by <a href={AUTHOR.url} target="_blank" rel="author noopener" className="font-medium text-ink underline decoration-brand underline-offset-4">{AUTHOR.name}</a>.</p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">{READ.map(([href, name]) => <Link key={href} className="tap hover:text-ink" href={href}>{name}</Link>)}<Link className="tap hover:text-ink" href="/verify">Verify a certificate</Link><Link className="tap hover:text-ink" href="/privacy">Privacy</Link><Link className="tap hover:text-ink" href="/terms">Terms</Link><a className="tap hover:text-ink" href={PRIME_STEP} target="_blank" rel="noopener">theprimestep.com</a><Link className="tap hover:text-ink" href="/#app">Android app</Link><Link className="tap hover:text-ink" href="/callback">Ask for a call</Link><Link className="tap hover:text-ink" href="/hire">Hire from us</Link></p>
        </div>
      </footer>
    </div>
  );
}
