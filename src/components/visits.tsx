"use client";
import { Analytics } from "@vercel/analytics/next";
import { plainAddress } from "@/lib/plain-address";

/** Counts visits to each page, with no cookies. */
export const Visits = () => <Analytics beforeSend={(e) => ({ ...e, url: plainAddress(e.url) })} />;
