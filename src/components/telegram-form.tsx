"use client";
import { useState } from "react";
import { plural } from "@/lib/format";
import { sendTelegram } from "@/server/actions/telegram";
import { ActionButton } from "./client";
import { Send } from "./icons";
import { Field, Panel } from "./ui";

export function TelegramForm({ groups, left, most }: { /** Everyone first, with no id. */ groups: { id: string; name: string; people: number }[]; left: number; most: number }) {
  const [to, setTo] = useState(""), [text, setText] = useState(""), g = groups.find((x) => x.id === to) ?? groups[0]!, ready = Boolean(text.trim()) && g.people > 0 && g.people <= left;
  return (
    <Panel className="space-y-5 p-5 sm:p-7">
      <Field label="To"><select className="field" value={to} onChange={(e) => setTo(e.target.value)}>{groups.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.people})</option>)}</select></Field>
      <Field label="Message"><textarea className="field min-h-36" maxLength={most} value={text} onChange={(e) => setText(e.target.value)} placeholder="Tomorrow's class starts at 5 pm." /></Field>
      <div className="flex flex-wrap items-center justify-between gap-3"><p role="status" className="num text-muted">{!g.people ? "Nobody here has connected Telegram yet." : g.people > left ? `Needs ${plural(g.people, "message")}, and only ${left} are left this month.` : `Goes to ${plural(g.people, "person", "people")}.`}</p>
        {ready ? <ActionButton action={async () => { const r = await sendTelegram({ batch: to || null, text }); if (r.ok) setText(""); return r; }} confirm={{ title: `Send to ${g.name}?`, body: `${plural(g.people, "person gets", "people get")} this on Telegram now. It can't be taken back.`, cta: "Send" }}><Send aria-hidden />Send</ActionButton>
          : <button type="button" disabled className="min-h-11 rounded-lg bg-sunken px-4 font-medium text-muted">Send</button>}</div>
    </Panel>
  );
}
