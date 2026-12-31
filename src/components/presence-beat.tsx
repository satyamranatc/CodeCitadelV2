"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { BEAT_MS } from "@/lib/presence";
import { know, known } from "./signed-in";

/** Pages anybody can read without an account, and the meetings a guest may be in. On these it stays silent until this browser has been signed in once. */
const OPEN = /^\/($|login|notes|practice|privacy|terms|verify$|verify\/|callback|hire|delete-account|onboarding|pending|verify-email|name|invite|meet\/|live\/)/;

/** Someone going from page to page is told about this often at most. Kept outside the component, because each page starts it again. */
const GAP_MS = 20_000;
let told = 0;

/** Says "I'm here, on this page" when a page opens and every two minutes after that, only while somebody can see it. */
export function PresenceBeat() {
  const path = usePathname();
  useEffect(() => {
    let off = false, last = 0;
    const beat = async () => {
      if (off || document.hidden || Date.now() - last < BEAT_MS / 2 || (OPEN.test(path) && !known())) return;
      last = told = Date.now();
      try { const r = await fetch("/api/presence", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ path }), keepalive: true, priority: "low" }); if (r.ok) know(true); else if (r.status === 401) { off = true; know(false); } } catch { /* No internet. The next one will tell. */ }
    };
    // Going through pages quickly tells only about the one they stay on, and it never competes with the page itself.
    const first = setTimeout(beat, Math.max(2500, told + GAP_MS - Date.now())), t = setInterval(beat, BEAT_MS), back = () => void beat();
    document.addEventListener("visibilitychange", back);
    return () => { off = true; clearTimeout(first); clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [path]);
  return null;
}
