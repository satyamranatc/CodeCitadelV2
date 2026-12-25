"use client";
import type { ReactNode } from "react";
import { quietBrowser } from "@/lib/browser-push";
import { forgetMe } from "./reading";
import { LEFT } from "./out-of-date";
import { forgetUnlock } from "./unlock";

/** Called as someone signs out: other tabs, and pages kept behind the back button, learn that they are out of date, and this browser stops being told their news. */
export function leave() { quietBrowser(); forgetUnlock(); forgetMe(); try { localStorage.setItem(LEFT, String(Date.now())); } catch { /* private window */ } }
/**
 * Signs out. An ordinary form to an ordinary address, and never a server action: Next.js follows an action's redirect on the server,
 * so the browser would never be told to drop the session, and the person would still be signed in behind the home page.
 */
export const SignOutForm = ({ children, className }: { children: ReactNode; className?: string }) => <form action="/auth/logout" method="get" onSubmit={leave} className={className}>{children}</form>;
