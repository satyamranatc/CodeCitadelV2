"use client";
import { lazy, Suspense } from "react";

const Emojis = lazy(() => import("./community-emoji").then((m) => ({ default: m.Emojis })));
/** Words with our own emojis in them, for what comes up on every page. The drawings arrive with the first words, so a page without any stays light. */
export const Words = ({ text }: { text: string }) => <Suspense fallback={text}><Emojis text={text} /></Suspense>;
