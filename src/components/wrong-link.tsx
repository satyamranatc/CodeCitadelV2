"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { withReturnTo } from "@/lib/nav";

/** Opens this same page again with another account. Plain link: the Auth0 routes are full-page redirects, not app pages. */
export function OtherAccount() {
  return <a className="inline-flex min-h-11 items-center font-medium text-brand-strong underline underline-offset-4" href={withReturnTo("/auth/login?prompt=login", usePathname())}>Use another account</a>;
}

const WHO: Record<string, string> = { teacher: "That page is only for teachers", admin: "That page is only for the office", student: "That page is only for students" };
/** Why someone landed on their home page instead of the page they opened. The address is tidied, so a refresh doesn't say it again. */
export function ClosedPage({ who }: { who?: string | string[] }) {
  const text = typeof who === "string" && Object.hasOwn(WHO, who) ? WHO[who] : null;
  useEffect(() => { if (text) window.history.replaceState(null, "", "/dashboard"); }, [text]);
  return text && <p role="status" className="mb-6 rounded-2xl border border-line bg-warn-soft px-5 py-4 text-warn">{text}, so we brought you to your home page.</p>;
}
