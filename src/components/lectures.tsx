"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { dayKey, fmtDay, plural } from "@/lib/format";
import { WATCHED } from "@/lib/recording";
import { deleteLecture, saveLecture, updateLectureTopics } from "@/server/actions/classes";
import type { LectureView, SyllabusSection } from "@/server/lectures";
import { ActionButton, Modal, useAction } from "./client";
import { CalendarClock, Check, ChevronLeft, ChevronRight, ExternalLink, Play, Plus, Trash2 } from "./icons";
import Link from "./link";
import { Player } from "./recording";
import { Badge, Button, cx, Field, Meter, Panel } from "./ui";

const monthLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

/** Multi-select checklist of Syllabus sections and their topics for tagging a lecture. */
function SyllabusTopicPicker({
  sections,
  selected,
  onChange,
}: {
  sections: SyllabusSection[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [filter, setFilter] = useState("");
  const chosen = useMemo(() => new Set(selected), [selected]);
  const q = filter.trim().toLowerCase();

  const shown = useMemo(() => {
    if (!q) return sections;
    return sections
      .map((s) => {
        if (s.title.toLowerCase().includes(q)) return s;
        return { ...s, topics: s.topics.filter((t) => t.toLowerCase().includes(q)) };
      })
      .filter((s) => s.topics.length > 0);
  }, [sections, q]);

  const toggleTopic = (topic: string) => {
    const next = new Set(chosen);
    if (next.has(topic)) next.delete(topic);
    else next.add(topic);
    onChange([...next]);
  };

  const toggleSection = (sec: SyllabusSection) => {
    const allIn = sec.topics.every((t) => chosen.has(t));
    const next = new Set(chosen);
    for (const t of sec.topics) {
      if (allIn) next.delete(t);
      else next.add(t);
    }
    onChange([...next]);
  };

  if (!sections.length) return null;

  return (
    <div className="space-y-2.5 rounded-2xl border border-line bg-sunken/40 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">Syllabus sections &amp; topics covered</span>
        <div className="flex items-center gap-2">
          {selected.length > 0 && (
            <>
              <Badge tone="brand">{plural(selected.length, "topic")}</Badge>
              <button type="button" onClick={() => onChange([])} className="cursor-pointer text-xs font-medium text-muted hover:text-ink">
                Clear
              </button>
            </>
          )}
        </div>
      </div>
      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter syllabus sections or topics…"
        aria-label="Filter syllabus topics"
        className="field min-h-9! text-sm"
      />
      <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
        {shown.length ? shown.map((sec) => {
          const pickedCount = sec.topics.filter((t) => chosen.has(t)).length;
          const allIn = pickedCount === sec.topics.length;
          return (
            <div key={sec.title} className="rounded-xl border border-line bg-surface p-2.5">
              <label className="flex cursor-pointer items-center justify-between gap-2 font-medium">
                <span className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={allIn}
                    onChange={() => toggleSection(sec)}
                    className="size-4 accent-brand"
                  />
                  <span>{sec.title}</span>
                </span>
                <span className="num text-xs text-muted">{pickedCount}/{sec.topics.length}</span>
              </label>
              <div className="mt-2 ml-6 space-y-1.5">
                {sec.topics.map((topic) => (
                  <label key={topic} className="flex cursor-pointer items-start gap-2 text-xs leading-snug text-muted hover:text-ink">
                    <input
                      type="checkbox"
                      checked={chosen.has(topic)}
                      onChange={() => toggleTopic(topic)}
                      className="mt-0.5 size-3.5 shrink-0 accent-brand"
                    />
                    <span className={cx(chosen.has(topic) && "font-medium text-ink")}>{topic}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        }) : (
          <p className="py-3 text-center text-xs text-muted">No syllabus topics match &ldquo;{filter}&rdquo;.</p>
        )}
      </div>
    </div>
  );
}

function sectionNamesFor(sections: SyllabusSection[], selectedTopics: string[]) {
  const set = new Set(selectedTopics);
  return sections
    .filter((s) => s.topics.some((t) => set.has(t)))
    .map((s) => s.title)
    .join(", ")
    .slice(0, 300);
}

/** Teacher/Architect modal to edit covered syllabus topics on an existing lecture. */
function EditLectureTopicsButton({
  classId,
  lectureId,
  initialTopics,
  sections,
}: {
  classId: string;
  lectureId: string;
  initialTopics: string[];
  sections: SyllabusSection[];
}) {
  const { pending, run } = useAction();
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(initialTopics);
  if (!sections.length) return null;
  return (
    <Modal
      title="Syllabus topics covered"
      trigger={
        <Button size="sm" variant="secondary">
          {initialTopics.length ? `Edit topics (${initialTopics.length})` : "Tag syllabus topics"}
        </Button>
      }
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () =>
                updateLectureTopics({
                  id: classId,
                  lectureId,
                  moduleTitle: sectionNamesFor(sections, selected),
                  tags: selected,
                }),
              () => {
                close();
                router.refresh();
              },
            );
          }}
        >
          <SyllabusTopicPicker sections={sections} selected={selected} onChange={setSelected} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save topics"}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/** Teacher/Architect modal to add a day-by-day unlisted YouTube lecture directly from the Lectures tab. */
export function AddLectureButton({
  classes,
  defaultClassId,
  syllabusSections = [],
}: {
  classes: { id: string; name: string }[];
  defaultClassId?: string;
  syllabusSections?: SyllabusSection[];
}) {
  const { pending, run } = useAction();
  const router = useRouter();
  const [classId, setClassId] = useState(defaultClassId || classes[0]?.id || "");
  const [date, setDate] = useState(() => dayKey(new Date()));
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  if (!classes.length) return null;

  return (
    <Modal
      title="Add lecture"
      trigger={
        <Button>
          <Plus aria-hidden />
          Add lecture
        </Button>
      }
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(
              () =>
                saveLecture({
                  id: classId,
                  date,
                  title: String(f.get("title") ?? ""),
                  youtubeUrl: String(f.get("youtubeUrl") ?? ""),
                  notesUrl: String(f.get("notesUrl") ?? ""),
                  description: String(f.get("description") ?? ""),
                  moduleTitle: sectionNamesFor(syllabusSections, selectedTopics),
                  tags: selectedTopics,
                }),
              () => {
                setSelectedTopics([]);
                close();
                router.refresh();
              },
            );
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Class">
              <select className="field" value={classId} onChange={(e) => setClassId(e.target.value)} required>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Lecture date">
              <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </Field>
          </div>
          <Field label="Lecture name">
            <input className="field" name="title" required maxLength={200} placeholder="Day 12 · Joins & Subqueries" />
          </Field>
          <Field label="Unlisted YouTube link" hint="Paste the unlisted YouTube URL. It plays right inside CodeCitadel.">
            <input className="field" type="url" name="youtubeUrl" required maxLength={1000} placeholder="https://youtu.be/..." />
          </Field>
          <SyllabusTopicPicker sections={syllabusSections} selected={selectedTopics} onChange={setSelectedTopics} />
          <Field label="Notes link (optional)">
            <input className="field" type="url" name="notesUrl" maxLength={1000} placeholder="https://..." />
          </Field>
          <Field label="Short summary (optional)">
            <textarea className="field" name="description" rows={2} maxLength={4000} placeholder="Topics covered in today's class..." />
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save lecture"}
          </Button>
        </form>
      )}
    </Modal>
  );
}

/** Udemy-style split player + day-by-day curriculum sidebar matching CodeCitadel's warm card vibe. */
export function Lectures({ list, student, syllabusSections = [] }: { list: LectureView[]; student: boolean; syllabusSections?: SyllabusSection[] }) {
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<"newest" | "oldest">("newest");
  const [selectedId, setSelectedId] = useState<string>(list[0]?.id ?? "");

  const ordered = useMemo(() => {
    const base = order === "newest" ? list : [...list].reverse();
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.className.toLowerCase().includes(q) ||
        l.moduleTitle.toLowerCase().includes(q) ||
        l.tags.some((t) => t.toLowerCase().includes(q)) ||
        fmtDay(l.at).toLowerCase().includes(q),
    );
  }, [list, order, query]);

  const current = ordered.find((l) => l.id === selectedId) ?? list.find((l) => l.id === selectedId) ?? ordered[0] ?? list[0];
  const currentIdx = current ? ordered.findIndex((l) => l.id === current.id) : -1;
  const prev = currentIdx > 0 ? ordered[currentIdx - 1] : null;
  const next = currentIdx >= 0 && currentIdx < ordered.length - 1 ? ordered[currentIdx + 1] : null;

  // Group curriculum by Month & Year like Udemy sections
  const sections = useMemo(() => {
    const groups: { title: string; items: { lecture: LectureView; number: number }[] }[] = [];
    const byMonth = new Map<string, { title: string; items: { lecture: LectureView; number: number }[] }>();
    // Chronological day numbers (1 = earliest lecture in list)
    const chrono = [...list].sort((a, b) => a.at.localeCompare(b.at));
    const numOf = new Map(chrono.map((l, idx) => [l.id, idx + 1]));
    for (const l of ordered) {
      const m = monthLabel(l.at);
      let g = byMonth.get(m);
      if (!g) {
        g = { title: m, items: [] };
        byMonth.set(m, g);
        groups.push(g);
      }
      g.items.push({ lecture: l, number: numOf.get(l.id) ?? 1 });
    }
    return groups;
  }, [list, ordered]);

  if (!current) return null;

  const r = current.recording;
  const full = r !== null && r.percent >= WATCHED;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      {/* LEFT MAIN VIDEO STAGE (Udemy style) */}
      <div className="min-w-0 space-y-5 lg:col-span-8">
        <Panel className="overflow-hidden">
          {current.video ? (
            r ? (
              <div className="bg-black">
                <Player key={current.id} classId={current.classId} recording={r} title={`${current.title}, ${r.name}`} track={student} />
              </div>
            ) : (
              <div className="aspect-video bg-black">
                <iframe
                  key={current.id}
                  className="size-full"
                  src={`https://www.youtube-nocookie.com/embed/${current.video}?rel=0&modestbranding=1&playsinline=1`}
                  title={current.title}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </div>
            )
          ) : (
            <div className="grid aspect-video place-items-center bg-sunken p-6 text-center">
              <div>
                <p className="font-medium">External video link</p>
                {current.link && (
                  <a
                    href={current.link}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 font-medium text-on-brand"
                  >
                    Open video <ExternalLink className="size-4" aria-hidden />
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">{current.className}</Badge>
                <span className="num inline-flex items-center gap-1.5 text-sm text-muted">
                  <CalendarClock className="size-4" aria-hidden />
                  {fmtDay(current.at)}
                </span>
                {student && current.missed && !full && <Badge tone="warn">You were absent</Badge>}
                {student && full && <Badge tone="brand">Watched</Badge>}
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!prev}
                  onClick={() => prev && setSelectedId(prev.id)}
                  aria-label="Previous lecture"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                  Prev
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!next}
                  onClick={() => next && setSelectedId(next.id)}
                  aria-label="Next lecture"
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden />
                </Button>
              </div>
            </div>

            <h2 className="mt-3 text-xl leading-snug sm:text-2xl">{current.title}</h2>
            {current.about && <p className="prose-text mt-2 text-muted">{current.about}</p>}

            {(current.moduleTitle || current.tags.length > 0) && (
              <div className="mt-4 rounded-2xl border border-line bg-sunken/40 p-3.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Syllabus topics covered{current.moduleTitle ? ` · ${current.moduleTitle}` : ""}
                  </span>
                </div>
                {current.tags.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5">
                    {current.tags.map((t) => (
                      <li key={t} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand-strong">
                        <Check className="size-3" aria-hidden />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {r && (
              <div className="mt-4">
                <p className="num mb-1.5 text-sm text-muted">
                  {student
                    ? full
                      ? "Completed"
                      : r.percent
                        ? `${r.percent}% watched`
                        : "Not watched yet"
                    : `${r.watched} of ${current.size} watched${r.opened > r.watched ? `, ${r.opened - r.watched} in progress` : ""}`}
                </p>
                {student && r.percent > 0 && !full && <Meter value={r.percent} label={`${r.percent}% watched`} />}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <Link href={`/classes/${current.classId}/syllabus`} className="font-medium text-brand-strong hover:underline">
                  Open class syllabus
                </Link>
                {current.notes && (
                  <a href={current.notes} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-strong hover:underline">
                    Open notes <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                )}
                {current.link && (
                  <a href={current.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-strong hover:underline">
                    Open video <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                )}
              </div>
              {current.editable && (
                <div className="flex flex-wrap items-center gap-2">
                  <EditLectureTopicsButton
                    key={current.id + current.tags.join(",")}
                    classId={current.classId}
                    lectureId={current.id}
                    initialTopics={current.tags}
                    sections={syllabusSections}
                  />
                  <ActionButton
                    size="sm"
                    variant="quiet"
                    action={deleteLecture.bind(null, { id: current.classId, lectureId: current.id })}
                  confirm={{
                    title: `Delete "${current.title}"?`,
                    body: "Students will no longer see this lecture.",
                    cta: "Delete",
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                  Delete
                </ActionButton>
                </div>
              )}
            </div>
          </div>
        </Panel>
      </div>

      {/* RIGHT CURRICULUM SIDEBAR (Udemy-style day-by-day playlist) */}
      <Panel className="overflow-hidden lg:sticky lg:top-6 lg:col-span-4">
        <div className="border-b border-line p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base!">Course content</h2>
            <span className="num text-sm text-muted">{plural(list.length, "lecture")}</span>
          </div>
          <div className="mt-3 flex gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or date…"
              aria-label="Search lectures by name or date"
              className="field min-h-9! flex-1 py-1.5! text-sm!"
            />
            <button
              type="button"
              onClick={() => setOrder((o) => (o === "newest" ? "oldest" : "newest"))}
              title="Switch sort order"
              className="min-h-9 shrink-0 cursor-pointer rounded-xl border border-line-strong bg-surface px-3 text-xs font-medium text-muted transition-colors hover:bg-sunken hover:text-ink"
            >
              {order === "newest" ? "Newest" : "Day 1 →"}
            </button>
          </div>
        </div>

        <div className="max-h-[38rem] overflow-y-auto">
          {!sections.length ? (
            <p className="p-5 text-center text-sm text-muted">No lectures match &ldquo;{query}&rdquo;.</p>
          ) : (
            sections.map((sec) => (
              <div key={sec.title} className="border-b border-line last:border-0">
                <div className="flex items-center justify-between bg-sunken/70 px-4 py-2 text-xs font-semibold tracking-wide text-muted uppercase">
                  <span>{sec.title}</span>
                  <span className="num">{sec.items.length}</span>
                </div>
                <ul>
                  {sec.items.map(({ lecture: l, number }) => {
                    const active = l.id === current.id;
                    const watched = l.recording !== null && l.recording.percent >= WATCHED;
                    return (
                      <li key={l.id} className="border-t border-line first:border-0">
                        <button
                          type="button"
                          onClick={() => setSelectedId(l.id)}
                          aria-current={active ? "true" : undefined}
                          className={cx(
                            "flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors",
                            active ? "bg-brand-soft" : "hover:bg-sunken/60",
                          )}
                        >
                          <span
                            className={cx(
                              "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
                              active
                                ? "bg-brand text-on-brand"
                                : watched
                                  ? "bg-brand-soft text-brand-strong"
                                  : "bg-sunken text-muted",
                            )}
                          >
                            {watched ? <Check className="size-3.5" aria-hidden /> : active ? <Play filled className="size-3.5" aria-hidden /> : String(number).padStart(2, "0")}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={cx("block text-sm leading-snug font-medium break-words", active && "text-brand-strong")}>
                              {l.title}
                            </span>
                            <span className="num mt-0.5 block text-xs text-muted">
                              {fmtDay(l.at)} · {l.className}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </div>
      </Panel>
    </div>
  );
}
