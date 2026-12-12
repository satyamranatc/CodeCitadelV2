import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { CallbackForm } from "./form";
/** Kept out of Google: people looking for courses should find theprimestep.com, not this form. */
export const metadata: Metadata = seo({ path: "/callback", title: "Ask for a Call From The Prime Step", description: "Leave your number and someone from The Prime Step, Indore will call you back.", index: false });
export default function Page() {
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl">Ask for a call</h1><p className="mt-2 mb-8 text-muted">Tell us how to reach you. We&rsquo;ll talk about courses, timings and fees.</p><CallbackForm />
    </div>
  );
}
