"use client";

import { useState, type ReactNode } from "react";
import { ActionButton, Modal, useAction } from "@/components/client";
import { ChevronLeft, ChevronRight, ExternalLink, Plus, X } from "@/components/icons";
import Link from "@/components/link";
import { Badge, Button, Field, cx } from "@/components/ui";
import { PROJECT_SECTION_ACCENTS } from "@/lib/project-sections";
import type { ProjectSectionAccent } from "@/lib/types";
import {
  deleteProjectSection,
  moveProjectSection,
  saveProjectSection,
  seedStarterSections,
  toggleProjectSection,
} from "@/server/actions/projects";
import type { ProjectSectionView } from "@/server/projects";

const ACCENT_STYLES: Record<
  ProjectSectionAccent,
  { bar: string; badge: string; ring: string; tint: string }
> = {
  indigo: {
    bar: "from-[#4f46e5] to-[#818cf8]",
    badge: "bg-brand-soft text-brand-strong",
    ring: "border-brand ring-2 ring-brand/20",
    tint: "bg-[#4f46e5]/[0.04] dark:bg-[#818cf8]/[0.08]",
  },
  teal: {
    bar: "from-teal-600 to-teal-400",
    badge: "bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300",
    ring: "border-teal-600 ring-2 ring-teal-500/20 dark:border-teal-400",
    tint: "bg-teal-500/[0.04] dark:bg-teal-400/[0.08]",
  },
  violet: {
    bar: "from-violet-600 to-purple-400",
    badge: "bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300",
    ring: "border-violet-600 ring-2 ring-violet-500/20 dark:border-violet-400",
    tint: "bg-violet-500/[0.04] dark:bg-violet-400/[0.08]",
  },
  sky: {
    bar: "from-sky-600 to-cyan-400",
    badge: "bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
    ring: "border-sky-600 ring-2 ring-sky-500/20 dark:border-sky-400",
    tint: "bg-sky-500/[0.04] dark:bg-sky-400/[0.08]",
  },
  amber: {
    bar: "from-amber-500 to-yellow-400",
    badge: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    ring: "border-amber-500 ring-2 ring-amber-500/20 dark:border-amber-400",
    tint: "bg-amber-500/[0.05] dark:bg-amber-400/[0.08]",
  },
  rose: {
    bar: "from-rose-600 to-pink-400",
    badge: "bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    ring: "border-rose-600 ring-2 ring-rose-500/20 dark:border-rose-400",
    tint: "bg-rose-500/[0.04] dark:bg-rose-400/[0.08]",
  },
};

interface SectionFormState {
  name: string;
  badge: string;
  subtitle: string;
  accent: ProjectSectionAccent;
  tagsText: string;
  subjectsText: string;
  ctaUrl: string;
  published: boolean;
}

const BLANK_FORM: SectionFormState = {
  name: "",
  badge: "",
  subtitle: "",
  accent: "indigo",
  tagsText: "",
  subjectsText: "",
  ctaUrl: "",
  published: true,
};

/** Architect-only modal to create or edit a dynamic card section on /projects. */
export function ProjectSectionForm({
  section,
  subjects,
  children,
}: {
  section?: ProjectSectionView;
  subjects: string[];
  children: ReactNode;
}) {
  const { pending, run } = useAction();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<SectionFormState>(BLANK_FORM);

  const set = (patch: Partial<SectionFormState>) => setF((prev) => ({ ...prev, ...patch }));

  const onOpenChange = (next: boolean) => {
    if (next) {
      setF(
        section
          ? {
              name: section.name,
              badge: section.badge,
              subtitle: section.subtitle,
              accent: section.accent,
              tagsText: section.tags.join(", "),
              subjectsText: section.subjects.join(", "),
              ctaUrl: section.ctaUrl,
              published: section.published,
            }
          : BLANK_FORM,
      );
    }
    setOpen(next);
  };

  const addSubjectChip = (subject: string) => {
    const current = f.subjectsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (current.some((s) => s.toLowerCase() === subject.toLowerCase())) return;
    set({ subjectsText: [...current, subject].join(", ") });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(
      () =>
        saveProjectSection({
          id: section?.id,
          name: f.name,
          badge: f.badge,
          subtitle: f.subtitle,
          accent: f.accent,
          tags: f.tagsText.split(","),
          subjects: f.subjectsText.split(","),
          ctaUrl: f.ctaUrl.trim(),
          published: f.published,
        }),
      () => setOpen(false),
    );
  };

  return (
    <Modal
      wide
      title={section ? `Edit "${section.name}" section` : "Add project section card"}
      open={open}
      onOpenChange={onOpenChange}
      trigger={children}
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Section name" hint="e.g. React, Backend, Full Stack, AI">
            <input
              className="field"
              required
              maxLength={50}
              value={f.name}
              onChange={(e) => set({ name: e.target.value })}
              placeholder="React"
            />
          </Field>

          <Field label="Badge (optional)" hint="Short pill on the top-left of the card">
            <input
              className="field"
              maxLength={32}
              value={f.badge}
              onChange={(e) => set({ badge: e.target.value })}
              placeholder="Frontend"
            />
          </Field>
        </div>

        <Field label="Description" hint="Shown cleanly on the card (1–2 lines).">
          <textarea
            className="field"
            rows={2}
            maxLength={240}
            value={f.subtitle}
            onChange={(e) => set({ subtitle: e.target.value })}
            placeholder="Build interactive interfaces, reusable components, hooks, and modern web apps."
          />
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Card accent</legend>
          <div className="flex flex-wrap gap-2">
            {PROJECT_SECTION_ACCENTS.map((a) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={f.accent === a.id}
                onClick={() => set({ accent: a.id })}
                className={cx(
                  "inline-flex min-h-9 items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  f.accent === a.id
                    ? "border-brand bg-brand-soft text-brand-strong"
                    : "border-line bg-surface text-muted hover:text-ink",
                )}
              >
                <span className={cx("size-2.5 rounded-full", a.dot)} aria-hidden />
                {a.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Card tags (optional)" hint="Comma-separated pills shown on the card (up to 6).">
            <input
              className="field"
              maxLength={180}
              value={f.tagsText}
              onChange={(e) => set({ tagsText: e.target.value })}
              placeholder="Components, Hooks, State, UI"
            />
          </Field>

          <Field
            label="Matched project subjects"
            hint="Ideas with these subjects appear when this card is clicked. Defaults to section name."
          >
            <input
              className="field"
              maxLength={240}
              value={f.subjectsText}
              onChange={(e) => set({ subjectsText: e.target.value })}
              placeholder="React"
            />
          </Field>
        </div>

        {subjects.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs text-muted">Quick-add existing subjects:</p>
            <div className="flex flex-wrap gap-1.5">
              {subjects.slice(0, 14).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addSubjectChip(s)}
                  className="rounded-md border border-line bg-sunken/70 px-2 py-0.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <Field
          label="Custom link URL (optional)"
          hint="Leave blank so clicking the card filters project ideas below. Set a URL to open an external guide or track."
        >
          <input
            type="url"
            className="field"
            maxLength={300}
            value={f.ctaUrl}
            onChange={(e) => set({ ctaUrl: e.target.value })}
            placeholder="https://"
          />
        </Field>

        <label className="flex items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={f.published}
            onChange={(e) => set({ published: e.target.checked })}
            className="size-4.5 accent-brand"
          />
          <span className="font-medium text-ink">Visible to students and teachers</span>
        </label>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" disabled={pending} onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending || !f.name.trim()}>
            {section ? "Save section" : "Create section"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Dynamic card section grid on /projects — Architect can add, edit, reorder, hide, or delete cards live. */
export function ProjectSectionsGrid({
  sections,
  countsBySlug,
  activeSlug,
  isArchitect,
  subjects,
}: {
  sections: ProjectSectionView[];
  countsBySlug: Record<string, number>;
  activeSlug: string;
  isArchitect: boolean;
  subjects: string[];
}) {
  if (!sections.length && !isArchitect) return null;

  return (
    <section aria-labelledby="project-tracks-heading" className="mb-8">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="project-tracks-heading" className="text-lg font-semibold">
            Project tracks
          </h2>
          <p className="text-sm text-muted">
            {isArchitect
              ? "Dynamic sections controlled by The Architect. Click a card to filter ideas below."
              : "Pick a track to explore matching project ideas."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSlug && (
            <Link
              href="/projects"
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              <X className="size-3.5" /> Show all sections
            </Link>
          )}
          {isArchitect && (
            <>
              {sections.length === 0 && (
                <ActionButton size="sm" variant="secondary" action={seedStarterSections.bind(null, {})}>
                  Add React &amp; Backend
                </ActionButton>
              )}
              <ProjectSectionForm subjects={subjects}>
                <Button size="sm" variant="secondary">
                  <Plus className="size-4" /> Add section
                </Button>
              </ProjectSectionForm>
            </>
          )}
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface/60 px-5 py-8 text-center text-sm text-muted">
          No dynamic project sections yet. Add a section like <strong>React</strong> or <strong>Backend</strong>.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((sec, idx) => {
            const style = ACCENT_STYLES[sec.accent] ?? ACCENT_STYLES.indigo;
            const active = activeSlug === sec.slug;
            const count = countsBySlug[sec.slug] ?? 0;
            const filterHref = active ? "/projects" : `/projects?section=${encodeURIComponent(sec.slug)}`;

            const cardBody = (
              <div className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {sec.badge && (
                      <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", style.badge)}>
                        {sec.badge}
                      </span>
                    )}
                    {!sec.published && <Badge tone="warn">Hidden</Badge>}
                  </div>
                  <span className="num text-xs font-medium text-muted">
                    {count} {count === 1 ? "idea" : "ideas"}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-semibold tracking-tight text-ink group-hover:text-brand-strong">
                  {sec.name}
                </h3>

                {sec.subtitle && (
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{sec.subtitle}</p>
                )}

                {sec.tags.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {sec.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-md bg-sunken px-2 py-0.5 text-xs font-medium text-muted"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between pt-4 text-xs font-semibold text-brand-strong">
                  <span>
                    {sec.ctaUrl
                      ? "Open track resource"
                      : active
                        ? "Showing this track (click to show all)"
                        : `Explore ${sec.name}`}
                  </span>
                  {sec.ctaUrl ? (
                    <ExternalLink className="size-3.5 shrink-0" />
                  ) : (
                    <ChevronRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  )}
                </div>
              </div>
            );

            return (
              <li
                key={sec.id}
                className={cx(
                  "relative flex flex-col overflow-hidden rounded-2xl border bg-surface transition-all",
                  active ? style.ring : "border-line hover:border-line-strong",
                  !sec.published && "opacity-75",
                  style.tint,
                )}
              >
                <div aria-hidden className={cx("h-1 w-full bg-gradient-to-r", style.bar)} />

                {sec.ctaUrl ? (
                  <a
                    href={sec.ctaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex-1"
                  >
                    {cardBody}
                  </a>
                ) : (
                  <Link href={filterHref} className="group flex-1">
                    {cardBody}
                  </Link>
                )}

                {isArchitect && (
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-line bg-surface/90 px-3.5 py-2 text-xs">
                    <div className="flex items-center gap-1">
                      <ProjectSectionForm key={JSON.stringify(sec)} section={sec} subjects={subjects}>
                        <button
                          type="button"
                          className="tap min-h-8 rounded-lg px-2 font-medium text-brand-strong hover:bg-brand-soft"
                        >
                          Edit
                        </button>
                      </ProjectSectionForm>
                      <ActionButton
                        size="sm"
                        variant="quiet"
                        className="tap min-h-8! px-2! text-xs!"
                        action={toggleProjectSection.bind(null, { id: sec.id, published: !sec.published })}
                      >
                        {sec.published ? "Hide" : "Publish"}
                      </ActionButton>
                      <ActionButton
                        size="sm"
                        variant="quiet"
                        className="tap min-h-8! px-2! text-xs! text-danger! hover:bg-danger-soft!"
                        action={deleteProjectSection.bind(null, { id: sec.id })}
                        confirm={{
                          title: `Remove "${sec.name}" section?`,
                          body: "This removes the dynamic card only — all project ideas inside it stay safe.",
                          cta: "Remove section",
                        }}
                      >
                        Delete
                      </ActionButton>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {idx > 0 && (
                        <ActionButton
                          size="sm"
                          variant="quiet"
                          className="tap min-h-8! px-1.5!"
                          action={moveProjectSection.bind(null, { id: sec.id, direction: "prev" })}
                        >
                          <ChevronLeft className="size-3.5" aria-hidden /><span className="sr-only">Move {sec.name} left</span>
                        </ActionButton>
                      )}
                      {idx < sections.length - 1 && (
                        <ActionButton
                          size="sm"
                          variant="quiet"
                          className="tap min-h-8! px-1.5!"
                          action={moveProjectSection.bind(null, { id: sec.id, direction: "next" })}
                        >
                          <ChevronRight className="size-3.5" aria-hidden /><span className="sr-only">Move {sec.name} right</span>
                        </ActionButton>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
