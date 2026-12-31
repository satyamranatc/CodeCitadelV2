"use client";
import { useEffect } from "react";
import { Toaster as Sonner, toast } from "sonner";

/** Closes the plain notices. One that asks something, and the cards with a way out of their own, stay until they are answered. */
export const closePlain = () => { for (const t of toast.getToasts()) if (!("dismiss" in t) && !t.jsx && !t.action && t.type !== "loading") toast.dismiss(t.id); };

/** Notices in the top middle. Each has a cross, and a click anywhere else closes all of them. */
export function Toaster() {
  useEffect(() => {
    // Heard before the page's own buttons, so a notice that this very click brings up stays. A click made by a key or by code has no count.
    const click = (e: MouseEvent) => { if (e.detail && !(e.target as Element).closest?.("[data-sonner-toast]")) closePlain(); };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);
  return <Sonner position="top-center" closeButton mobileOffset={{ top: "calc(env(safe-area-inset-top) + 4rem)" }} toastOptions={{ closeButtonAriaLabel: "Close", style: { background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-anek)", fontSize: "0.9375rem" } }} />;
}
