"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAction } from "@/components/client";
import { Sparkle } from "@/components/icons";
import Link from "@/components/link";
import { Badge, Button, Check, Empty, Facts, Field, List, Panel, Section, type Tone } from "@/components/ui";
import { fmtDateTime, plural } from "@/lib/format";
import { PICK, type PickType } from "@/lib/picks";
import {
  DOMAIN_META,
  REFLECTION_DOMAINS,
  type RecommendationSource,
  type ReflectionConfigView,
  type ReflectionDomain,
} from "@/lib/reflections";
import type { ReflectionRunStatus } from "@/lib/types";
import {
  approveReflectionRun,
  disableReflectionAction,
  triggerReflection,
  updateReflectionSettings,
} from "@/server/actions/reflections";
import type { ReflectionRunView } from "@/server/aethria-reflections";

const STATUS: Record<ReflectionRunStatus, { tone: Tone; label: string }> = {
  published: { tone: "brand", label: "Published" },
  pending: { tone: "gold", label: "Waiting for you" },
  rejected: { tone: "warn", label: "Not used" },
  failed: { tone: "danger", label: "Didn’t work" },
  disabled: { tone: "neutral", label: "Taken down" },
};
const topic = (d: ReflectionDomain) => DOMAIN_META[d]?.name ?? "Ideas";
const kindOf = (t: string) => PICK[t as PickType]?.name ?? "Source";

interface Props {
  initialConfig: ReflectionConfigView;
  initialRuns: ReflectionRunView[];
  sources: RecommendationSource[];
  aiReady: boolean;
}

export function AethriaInsightsAdmin({ initialConfig, initialRuns, sources, aiReady }: Props) {
  const [config, setConfig] = useState<ReflectionConfigView>(initialConfig);
  const [runs, setRuns] = useState<ReflectionRunView[]>(initialRuns);
  const [sourcePostId, setSourcePostId] = useState<string>("");
  const [domain, setDomain] = useState<string>("");
  const saving = useAction();
  const generating = useAction();
  const acting = useAction();

  const pending = runs.filter((r) => r.status === "pending");
  const publishedCount = runs.filter((r) => r.status === "published").length;

  const toggleDomain = (d: ReflectionDomain) => {
    setConfig((prev) => {
      const has = prev.enabledDomains.includes(d);
      if (has && prev.enabledDomains.length === 1) {
        toast.error("Keep at least one topic.");
        return prev;
      }
      return {
        ...prev,
        enabledDomains: has ? prev.enabledDomains.filter((x) => x !== d) : [...prev.enabledDomains, d],
      };
    });
  };

  const handleSave = () => {
    saving.run(
      () =>
        updateReflectionSettings({
          enabled: config.enabled,
          maxPerDay: config.maxPerDay,
          minGapHours: config.minGapHours,
          moderationMode: config.moderationMode,
          enabledDomains: config.enabledDomains,
        }),
      (saved) => {
        if (saved) setConfig(saved);
      },
    );
  };

  const handleGenerate = (publish: boolean) => {
    generating.run(
      () =>
        triggerReflection({
          ...(sourcePostId && { sourcePostId }),
          ...(domain && { domain: domain as ReflectionDomain }),
          publish,
        }),
      (created) => {
        if (created) setRuns((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
      },
    );
  };

  const handleApprove = (id: string) => {
    acting.run(
      () => approveReflectionRun({ id }),
      (updated) => {
        if (updated) setRuns((prev) => prev.map((r) => (r.id === id ? updated : r)));
      },
    );
  };

  const handleDisable = (id: string) => {
    acting.run(
      () => disableReflectionAction({ id }),
      (updated) => {
        if (updated) setRuns((prev) => prev.map((r) => (r.id === id ? updated : r)));
      },
    );
  };

  return (
    <div className="space-y-8">
      <Panel className="p-5 sm:p-6"><Facts items={[["Right now", config.enabled ? "On" : "Off"], ["Recommendations to write about", sources.length], ["Published", publishedCount], ["Waiting for you", pending.length]]} /></Panel>

      {pending.length > 0 && (
        <Section title="Waiting for you">
          <div className="space-y-4">{pending.map((r) => (
            <Panel key={r.id} className="p-5 sm:p-6">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted"><Badge tone="brand">{topic(r.domain)}</Badge>{r.label}, {fmtDateTime(r.createdAt)}</p>
              <h3 className="mt-3 text-lg">{r.title}</h3>
              <p className="mt-2 max-w-[70ch] leading-relaxed whitespace-pre-line">{r.reflection}</p>
              {r.question && <p className="mt-3 max-w-[70ch] rounded-xl bg-brand-soft/60 px-4 py-3 font-medium">{r.question}</p>}
              <p className="mt-3 text-sm text-muted">{kindOf(r.sourceType)}: {r.sourcePostId ? <Link href={`/community/${r.sourcePostId}`} className="tap font-medium text-brand-strong hover:underline">{r.sourceTitle}</Link> : <span className="font-medium text-ink">{r.sourceTitle}</span>}. {r.connection}</p>
              <div className="mt-5 flex justify-end gap-2"><Button variant="quiet" disabled={acting.pending} onClick={() => handleDisable(r.id)}>Don’t use it</Button><Button disabled={acting.pending} onClick={() => handleApprove(r.id)}>Publish</Button></div>
            </Panel>
          ))}</div>
        </Section>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-6">
        <Section title="When she writes" className="min-w-0">
          <Panel className="space-y-4 p-5">
            <Check label="Write ideas by herself" hint="Her other posts, comments and chats don’t change." checked={config.enabled} onChange={(e) => setConfig((c) => ({ ...c, enabled: e.target.checked }))} />
            <Check label="Show them to me first" hint="They wait on this page until you publish them." checked={config.moderationMode} onChange={(e) => setConfig((c) => ({ ...c, moderationMode: e.target.checked }))} />
            <div className="grid grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-2">
              <Field label="At most"><select value={config.maxPerDay} onChange={(e) => setConfig((c) => ({ ...c, maxPerDay: Number(e.target.value) }))} className="field">{[1, 2, 3].map((n) => <option key={n} value={n}>{n} a day</option>)}</select></Field>
              <Field label="Time between two"><select value={config.minGapHours} onChange={(e) => setConfig((c) => ({ ...c, minGapHours: Number(e.target.value) }))} className="field">{[6, 12, 18, 24, 48].map((h) => <option key={h} value={h}>{h} hours or more</option>)}</select></Field>
            </div>
            {/* A fieldset is as wide as its longest line unless it is told not to be. */}
            <fieldset className="min-w-0 border-t border-line pt-4">
              <legend className="float-left mb-1 w-full font-medium">What about</legend>
              <div className="clear-both divide-y divide-line">{REFLECTION_DOMAINS.map((d) => <Check key={d} label={topic(d)} hint={DOMAIN_META[d].focus} checked={config.enabledDomains.includes(d)} onChange={() => toggleDomain(d)} />)}</div>
            </fieldset>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1"><span className="text-sm text-muted">{config.updatedAt && `Changed ${fmtDateTime(config.updatedAt)}`}</span><Button variant="secondary" disabled={saving.pending} onClick={handleSave}>{saving.pending ? "Saving" : "Save"}</Button></div>
          </Panel>
        </Section>

        <Section title="Write one now" className="min-w-0">
          {!sources.length ? <Empty title="Nothing to write about yet" action={<Link href="/community?tab=picks" className="tap font-medium text-brand-strong hover:underline">Open Recommendations</Link>}>She writes about books, films, videos and links that teachers recommend in the community.</Empty> : (
            <Panel className="space-y-4 p-5">
              <p className="text-muted">She takes something a teacher recommended and writes a short thought about it.</p>
              <Field label="About"><select value={sourcePostId} onChange={(e) => setSourcePostId(e.target.value)} className="field"><option value="">Let her choose from {plural(sources.length, "recommendation")}</option>{sources.map((s) => <option key={s.postId} value={s.postId}>{s.title} ({kindOf(s.type)})</option>)}</select></Field>
              <Field label="Topic"><select value={domain} onChange={(e) => setDomain(e.target.value)} className="field"><option value="">The one that fits best</option>{config.enabledDomains.map((d) => <option key={d} value={d}>{topic(d)}</option>)}</select></Field>
              <div className="flex flex-wrap justify-end gap-2 pt-1"><Button variant="secondary" disabled={!aiReady || generating.pending} onClick={() => handleGenerate(true)}>Write and publish</Button><Button disabled={!aiReady || generating.pending} onClick={() => handleGenerate(false)}><Sparkle aria-hidden />{generating.pending ? "Writing" : "Write one to read first"}</Button></div>
              {!aiReady && <p className="text-sm text-warn">The AI isn’t set up here, so she can’t write.</p>}
            </Panel>
          )}
        </Section>
      </div>

      <Section title="Everything so far">
        {!runs.length ? <Empty title="Nothing yet">Every idea she writes is listed here, also the ones that weren’t good enough.</Empty> : (
          <List>{runs.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-t border-line px-4 py-4 first:border-0 sm:px-5">
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-semibold break-words">{r.title || `About ${r.sourceTitle}`}</p>
                <p className="mt-0.5 text-sm text-muted">{topic(r.domain)}, {r.triggeredBy === "schedule" ? "by herself" : "asked for"}, {fmtDateTime(r.createdAt)}</p>
                {(r.validationIssues.length > 0 || r.error) && <p className="mt-1 text-sm text-warn">{r.validationIssues.join(" ") || r.error}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5"><Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                {r.postId && <Link href={`/community/${r.postId}`} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-brand-strong hover:underline sm:min-h-9">Open</Link>}
                {r.status === "published" && <Button size="sm" variant="quiet" disabled={acting.pending} onClick={() => handleDisable(r.id)}>Take down</Button>}
              </div>
            </li>
          ))}</List>
        )}
      </Section>
    </div>
  );
}
