"use client";
import { useState, useTransition } from "react";
import { createSheetKey, removeSheetKey } from "@/server/actions/account";
import { Button } from "./ui";

export function SheetKey() {
  const [key, setKey] = useState(""), [note, setNote] = useState(""), [busy, start] = useTransition();
  const make = () => start(async () => { const r = await createSheetKey(); setKey(r.ok ? (r.data ?? "") : ""); setNote(r.message ?? ""); });
  const copy = () => navigator.clipboard.writeText(key).then(() => setNote("Copied. Paste it in the attendance app."), () => setNote("Select the key and copy it."));
  return (
    <div className="grid gap-4">
      {key && <input readOnly value={key} aria-label="Your key" onFocus={(e) => e.target.select()} className="w-full rounded-xl border border-line bg-surface px-4 py-3 font-mono text-sm" />}
      <div className="flex flex-wrap gap-3">
        {key ? <Button type="button" onClick={copy}>Copy key</Button> : <Button type="button" variant="secondary" disabled={busy} onClick={make}>Make a key</Button>}
        <Button type="button" variant="secondary" disabled={busy} onClick={() => start(async () => { const r = await removeSheetKey(); setKey(""); setNote(r.message ?? ""); })}>Disconnect</Button>
      </div>
      <p role="status" className="text-sm text-muted">{note}</p>
    </div>
  );
}
