import type { Metadata } from "next";
import { CallbackForm } from "./form";
export const metadata: Metadata = { alternates: { canonical: "/callback" }, title: "Ask for a call", description: "Talk to The Prime Step, Indore about courses, timings and fees." };
export default function Page() {
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl">Ask for a call</h1><p className="mt-2 mb-8 text-muted">Tell us how to reach you. We&rsquo;ll talk about courses, timings and fees.</p><CallbackForm />
    </div>
  );
}
