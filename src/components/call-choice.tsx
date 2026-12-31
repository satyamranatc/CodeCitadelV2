"use client";
import { useState } from "react";
import { type Call, CALLS, wayOf } from "@/lib/aethria-says";
import { chooseCall } from "@/server/actions/account";
import { calledNow } from "./aethria-you";
import { useAction } from "./client";
import { Button, cx } from "./ui";

/** How a teacher or somebody from management wants Aethria to call them, each shown with their own name. */
export function CallChoice({ name, call, onChosen }: { name: string; call: Call | null; onChosen?: (you: string) => void }) {
  const { pending, run } = useAction(), [on, setOn] = useState(call);
  const choose = (c: Call) => run(() => chooseCall({ call: c }), (r) => { if (!r) return; setOn(c); calledNow(r.you); onChosen?.(r.you); });
  return <div role="group" aria-label="What should Aethria call you?" className="flex flex-wrap gap-2">{CALLS.map((c) => <Button key={c} size="sm" variant="secondary" className={cx("max-sm:min-h-11", on === c && "border-brand bg-brand-soft text-brand-strong")} aria-pressed={on === c} disabled={pending} onClick={() => choose(c)}>{wayOf(c, name)}</Button>)}</div>;
}
