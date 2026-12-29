"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAction } from "@/components/client";
import { ExternalLink, Sparkle } from "@/components/icons";
import Link from "@/components/link";
import { Badge, Button, cx, Empty, Panel, Section, type Tone } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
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

const STATUS_TONE: Record<ReflectionRunStatus, { tone: Tone; label: string }> = {
  published: { tone: "brand", label: "Published" },
  pending: { tone: "gold", label: "Pending review" },
  rejected: { tone: "warn", label: "Rejected" },
  failed: { tone: "danger", label: "Failed" },
  disabled: { tone: "neutral", label: "Unpublished" },
};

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
  const architectSources = sources.filter((s) => s.fromArchitect).length;

  const toggleDomain = (d: ReflectionDomain) => {
    setConfig((prev) => {
      const has = prev.enabledDomains.includes(d);
      if (has && prev.enabledDomains.length === 1) {
        toast.error("Keep at least one intellectual domain enabled.");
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
      {/* Top KPI strip */}
      <Panel className="p-5 sm:p-6">
        <dl className="grid gap-5 sm:grid-cols-4">
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">Status</dt>
            <dd className="text-xl font-semibold">
              <Badge tone={config.enabled ? "brand" : "neutral"}>{config.enabled ? "Active" : "Paused"}</Badge>
            </dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">Library sources</dt>
            <dd className="num text-2xl font-semibold">
              {sources.length}
              <span className="ml-1.5 text-xs font-normal text-muted">({architectSources} Architect)</span>
            </dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">Published reflections</dt>
            <dd className="num text-2xl font-semibold">{publishedCount}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">Pending review</dt>
            <dd className="num text-2xl font-semibold">{pending.length}</dd>
          </div>
        </dl>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Settings Panel */}
        <Section title="Schedule & editorial controls">
          <Panel className="space-y-5 p-5">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span>
                <span className="block font-medium">Enable Ideas Worth Thinking About</span>
                <span className="block text-sm text-muted">
                  Independent from Aethria’s regular posts, comments, and chat. Turning this off pauses only reflections.
                </span>
              </span>
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig((c) => ({ ...c, enabled: e.target.checked }))}
                className="mt-1 size-5 accent-brand"
              />
            </label>

            <label className="flex cursor-pointer items-start justify-between gap-4 border-t border-line pt-4">
              <span>
                <span className="block font-medium">Moderation preview mode</span>
                <span className="block text-sm text-muted">
                  Hold scheduled reflections as pending previews so an administrator can approve them before publishing.
                </span>
              </span>
              <input
                type="checkbox"
                checked={config.moderationMode}
                onChange={(e) => setConfig((c) => ({ ...c, moderationMode: e.target.checked }))}
                className="mt-1 size-5 accent-brand"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted">Max reflections / day</span>
                <select
                  value={config.maxPerDay}
                  onChange={(e) => setConfig((c) => ({ ...c, maxPerDay: Number(e.target.value) }))}
                  className="field"
                >
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n} per day
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted">Minimum spacing</span>
                <select
                  value={config.minGapHours}
                  onChange={(e) => setConfig((c) => ({ ...c, minGapHours: Number(e.target.value) }))}
                  className="field"
                >
                  {[6, 12, 18, 24, 48].map((h) => (
                    <option key={h} value={h}>
                      {h} hours
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <fieldset className="border-t border-line pt-4">
              <legend className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Enabled intellectual domains</legend>
              <div className="space-y-2">
                {REFLECTION_DOMAINS.map((d) => {
                  const checked = config.enabledDomains.includes(d);
                  return (
                    <label
                      key={d}
                      className={cx(
                        "flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors",
                        checked ? "border-brand/40 bg-brand-soft/35" : "border-line bg-surface hover:bg-sunken/50",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDomain(d)}
                        className="mt-0.5 size-4 accent-brand"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{DOMAIN_META[d].name}</span>
                        <span className="block truncate text-xs text-muted">{DOMAIN_META[d].focus}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex items-center justify-between gap-3 pt-1">
              {config.updatedAt ? (
                <span className="text-xs text-muted">Updated {fmtDateTime(config.updatedAt)}</span>
              ) : (
                <span />
              )}
              <Button disabled={saving.pending} onClick={handleSave}>
                {saving.pending ? "Saving…" : "Save settings"}
              </Button>
            </div>
          </Panel>
        </Section>

        {/* Manual Generate & Preview Panel */}
        <Section title="Generate & preview reflection">
          <Panel className="space-y-4 p-5">
            <p className="text-sm text-muted">
              Aethria draws from actual teacher recommendations (prioritizing The Architect’s library) and validates every draft for source honesty and editorial tone before publishing.
            </p>

            {!sources.length ? (
              <Empty title="No recommendations in the library yet">
                Add books, movies, videos, PDFs, or links under Community → Recommendations first.
              </Empty>
            ) : (
              <>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted">Recommendation source</span>
                  <select value={sourcePostId} onChange={(e) => setSourcePostId(e.target.value)} className="field">
                    <option value="">Auto-select next diverse recommendation ({sources.length} available)</option>
                    {sources.map((s) => (
                      <option key={s.postId} value={s.postId}>
                        {s.fromArchitect ? "[Architect] " : ""}
                        {s.title} ({PICK[s.type]?.name ?? s.type})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted">Intellectual domain</span>
                  <select value={domain} onChange={(e) => setDomain(e.target.value)} className="field">
                    <option value="">Auto-match least-recently-used fitting domain</option>
                    {config.enabledDomains.map((d) => (
                      <option key={d} value={d}>
                        {DOMAIN_META[d].name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <Button variant="secondary" disabled={!aiReady || generating.pending} onClick={() => handleGenerate(false)}>
                    <Sparkle className="size-4" aria-hidden />
                    {generating.pending ? "Generating…" : "Generate preview"}
                  </Button>
                  <Button disabled={!aiReady || generating.pending} onClick={() => handleGenerate(true)}>
                    {generating.pending ? "Working…" : "Generate & publish"}
                  </Button>
                </div>
                {!aiReady && <p className="text-xs text-warn">AI provider is not configured in this environment.</p>}
              </>
            )}
          </Panel>
        </Section>
      </div>

      {/* Pending Moderation Queue */}
      {pending.length > 0 && (
        <Section title={`Pending review (${pending.length})`}>
          <div className="space-y-4">
            {pending.map((r) => (
              <Panel key={r.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sunken/40 px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{DOMAIN_META[r.domain].name}</Badge>
                    <Badge tone="neutral">{r.label}</Badge>
                    <span className="text-xs text-muted">{fmtDateTime(r.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="quiet" disabled={acting.pending} onClick={() => handleDisable(r.id)}>
                      Discard
                    </Button>
                    <Button size="sm" disabled={acting.pending} onClick={() => handleApprove(r.id)}>
                      Publish to Community
                    </Button>
                  </div>
                </div>
                <div className="space-y-3 p-5">
                  <h3 className="text-lg font-semibold">{r.title}</h3>
                  <p className="text-[0.95rem] leading-relaxed whitespace-pre-line text-ink/90">{r.reflection}</p>
                  {r.question && (
                    <p className="rounded-xl border-l-2 border-brand bg-brand-soft/45 px-3.5 py-2 text-sm font-medium">
                      {r.question}
                    </p>
                  )}
                  <div className="rounded-xl border border-line bg-sunken/35 px-3.5 py-2.5 text-xs text-muted">
                    <p>
                      Source: <strong className="text-ink">{r.sourceTitle}</strong> ({PICK[r.sourceType as PickType]?.name ?? r.sourceType})
                      {r.sourcePostId && (
                        <>
                          {" · "}
                          <Link href={`/community/${r.sourcePostId}`} className="font-medium text-brand-strong hover:underline">
                            View recommendation
                          </Link>
                        </>
                      )}
                    </p>
                    <p className="mt-1">{r.connection}</p>
                  </div>
                </div>
              </Panel>
            ))}
          </div>
        </Section>
      )}

      {/* Publication & Observability History */}
      <Section title="Generation & publication history">
        {!runs.length ? (
          <Empty title="No generations logged yet">
            Once Aethria runs on schedule or you generate a preview above, every attempt, source attribution, and validation result appears here.
          </Empty>
        ) : (
          <Panel className="overflow-hidden">
            <ul>
              {runs.map((r) => {
                const st = STATUS_TONE[r.status];
                return (
                  <li key={r.id} className="border-t border-line px-4 py-3.5 first:border-0 sm:px-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={st.tone}>{st.label}</Badge>
                          <span className="text-xs font-medium text-brand-strong">{DOMAIN_META[r.domain].name}</span>
                          <span className="text-xs text-muted">· {r.label}</span>
                          <span className="text-xs text-muted">· {r.triggeredBy === "schedule" ? "Scheduled" : "Manual"}</span>
                          <span className="text-xs text-muted">· {fmtDateTime(r.createdAt)}</span>
                        </div>
                        <p className="font-semibold text-ink">{r.title || "(No title generated)"}</p>
                        <p className="text-sm text-muted">
                          Source: <span className="font-medium text-ink">{r.sourceTitle}</span>
                          {r.sourcePostId && (
                            <>
                              {" · "}
                              <Link href={`/community/${r.sourcePostId}`} className="text-brand-strong hover:underline">
                                Recommendation
                              </Link>
                            </>
                          )}
                          {r.postId && (
                            <>
                              {" · "}
                              <Link href={`/community/${r.postId}`} className="inline-flex items-center gap-1 font-medium text-brand-strong hover:underline">
                                <span>Live post</span>
                                <ExternalLink className="size-3.5" aria-hidden />
                              </Link>
                            </>
                          )}
                        </p>
                        {r.validationIssues.length > 0 && (
                          <p className="text-xs text-warn">Validation: {r.validationIssues.join(" ")}</p>
                        )}
                        {r.error && <p className="text-xs text-danger">Error: {r.error}</p>}
                      </div>

                      {r.status === "published" && (
                        <Button size="sm" variant="quiet" disabled={acting.pending} onClick={() => handleDisable(r.id)}>
                          Unpublish
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      </Section>
    </div>
  );
}
