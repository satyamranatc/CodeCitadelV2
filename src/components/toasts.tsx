"use client";
import dynamic from "next/dynamic";

// Small messages only appear after someone does something, so their code can come after the page itself.
export const Toasts = dynamic(() => import("./toaster").then((m) => m.Toaster), { ssr: false });
