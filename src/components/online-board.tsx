"use client";
import { useState } from "react";
import useSWR from "swr";
import { agoLine, type Area, type OnlineNow, type Present } from "@/lib/presence";
import { roleLabel, ROLES, type Role } from "@/lib/rbac";
import { Avatar, Badge, cx, Empty, List, Panel, Row, Section, type Tone } from "./ui";

const fetcher = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as OnlineNow; };
const AREA: Partial<Record<Area, [string, Tone]>> = { exam: ["Exam", "danger"], live: ["Live class", "gold"], practice: ["Practice", "brand"], learn: ["Learning", "brand"], talk: ["Community", "neutral"], work: ["Class work", "neutral"] };
const Person = ({ p, gone }: { p: Present; gone?: boolean }) => (
  <Row lead={<span className="relative shrink-0"><Avatar name={p.name} photo={p.photo} className="size-11 text-base" />{!gone && <span aria-hidden className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-surface bg-[#10b981]" />}</span>}
    title={<>{p.name}<span className="ml-2 text-sm font-normal text-muted">{roleLabel(p.role as Role)}</span></>} sub={<>{gone && "Last: "}{p.text}{p.about && <>: <span className="text-ink">{p.about}</span></>}</>}
    end={<span className="flex flex-col items-end gap-1">{!gone && AREA[p.area] && <Badge tone={AREA[p.area]![1]}>{AREA[p.area]![0]}</Badge>}<span className="num text-sm text-muted">{gone ? agoLine(p.ago) : p.since < 1 ? "Just came" : `Here ${p.since} min`}</span></span>} />
);
export function OnlineBoard({ first }: { first: OnlineNow }) {
  const { data = first, error } = useSWR<OnlineNow>("/api/admin/online", fetcher, { fallbackData: first, refreshInterval: 10_000, revalidateOnMount: false }), [role, setRole] = useState("");
  const { here, left } = data, fits = (p: Present) => !role || p.role === role, roles = ROLES.filter((r) => [...here, ...left].some((p) => p.role === r)), now = here.filter(fits), past = left.filter(fits);
  return (
    <div className="space-y-8">
      <Panel className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-5"><p role="status"><span className="num text-3xl font-semibold">{here.length}</span> <span className="text-muted">online now</span></p>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">{["", ...roles].map((r) => <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)} className={cx("min-h-10 rounded-full border px-4 text-sm font-medium transition-colors", role === r ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-muted hover:border-line-strong")}>{r ? roleLabel(r as Role) : "Everyone"} <span className="num">{here.filter((p) => !r || p.role === r).length}</span></button>)}</div></Panel>
      {error && <p role="alert" className="text-warn">Can’t reach the server. This list may be old, and it tries again by itself.</p>}
      <Section title="Online now">{now.length ? <List>{now.map((p) => <Person key={p.id} p={p} />)}</List> : <Empty title="Nobody right now">People show up here within a minute of opening CodeCitadel.</Empty>}</Section>
      {past.length > 0 && <Section title="Left in the last hour"><List>{past.map((p) => <Person key={p.id} p={p} gone />)}</List></Section>}
    </div>
  );
}
