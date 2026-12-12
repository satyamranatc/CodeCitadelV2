import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { CallbackForm } from "./form";
export const metadata: Metadata = seo({ path: "/callback", title: "Ask for a Call About Course Fees and Timings", description: "Leave your number and The Prime Step, Indore will call you about coding courses, batch timings and fees. Tell us your goal and we will suggest where to begin." });
export default function Page() {
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl">Ask for a call</h1><p className="mt-2 mb-8 text-muted">Tell us how to reach you. We&rsquo;ll talk about courses, timings and fees.</p><CallbackForm />
    </div>
  );
}
