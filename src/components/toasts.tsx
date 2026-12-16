"use client";
import dynamic from "next/dynamic";

// Small messages only appear after someone does something, so their code can come after the page itself.
const Toaster = dynamic(() => import("sonner").then((m) => m.Toaster), { ssr: false });
export const Toasts = () => <Toaster position="top-center" mobileOffset={{ top: "calc(env(safe-area-inset-top) + 4rem)" }} toastOptions={{ style: { background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-anek)", fontSize: "0.9375rem" } }} />;
