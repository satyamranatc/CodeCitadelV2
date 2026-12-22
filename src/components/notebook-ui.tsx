"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  countWords,
  DEFAULT_CRITERIA,
  NOTEBOOK_TEMPLATES,
  notebookHtmlToText,
  sanitizeNotebookHtml,
  type NotebookAiReview,
  type NotebookConfig,
  type NotebookTemplate,
  type NotebookTheme,
} from "@/lib/notebook-templates";
import { evaluateStudentNotebook, saveClasswork, saveWork, unsubmitWork } from "@/server/actions/classes";
import { LinkFields, Modal, useAction } from "./client";
import { Badge, Button, Check, Field, cx } from "./ui";

type Links = { label: string; url: string }[];

export const NOTEBOOK_THEMES: Record<
  NotebookTheme,
  { name: string; swatch: string; accent: string; paperStyle: React.CSSProperties; marginColor: string; inkClass: string; badgeClass: string }
> = {
  cream: {
    name: "Warm Cream",
    swatch: "bg-[#fff8e7] border-[#e7d6b5]",
    accent: "from-[#fef3c7] to-[#fff8e7] dark:from-[#33260a] dark:to-[#1f190d]",
    paperStyle: {
      backgroundColor: "#fffdf6",
      backgroundImage: "repeating-linear-gradient(transparent, transparent 31px, #efe4ce 31px, #efe4ce 32px)",
      backgroundPositionY: "10px",
    },
    marginColor: "#f3b3b3",
    inkClass: "text-[#2c2520]",
    badgeClass: "bg-gold-soft text-gold",
  },
  classic: {
    name: "Classic Ruled",
    swatch: "bg-white border-line-strong/40",
    accent: "from-[#eef2ff] to-[#f8fafc] dark:from-[#1e1b4b] dark:to-[#16161b]",
    paperStyle: {
      backgroundColor: "#ffffff",
      backgroundImage: "repeating-linear-gradient(transparent, transparent 31px, #e3ecf8 31px, #e3ecf8 32px)",
      backgroundPositionY: "10px",
    },
    marginColor: "#fca5a5",
    inkClass: "text-[#0f172a]",
    badgeClass: "bg-brand-soft text-brand-strong",
  },
  grid: {
    name: "Study Grid",
    swatch: "bg-[#f5f7fb] border-line-strong/40",
    accent: "from-[#eef2ff] to-[#f5f7fb] dark:from-[#1e1b4b] dark:to-[#16161b]",
    paperStyle: {
      backgroundColor: "#fafbfe",
      backgroundImage:
        "linear-gradient(to right, #e6eaf3 1px, transparent 1px), linear-gradient(to bottom, #e6eaf3 1px, transparent 1px)",
      backgroundSize: "24px 24px",
    },
    marginColor: "#c7d2fe",
    inkClass: "text-[#0f172a]",
    badgeClass: "bg-sunken text-ink",
  },
  sky: {
    name: "Pastel Sky",
    swatch: "bg-[#eef2ff] border-brand-pale",
    accent: "from-[#e0e7ff] to-[#f5f7ff] dark:from-[#1e1b4b] dark:to-[#14172b]",
    paperStyle: {
      backgroundColor: "#f6f8ff",
      backgroundImage: "repeating-linear-gradient(transparent, transparent 31px, #dde5fb 31px, #dde5fb 32px)",
      backgroundPositionY: "10px",
    },
    marginColor: "#a5b4fc",
    inkClass: "text-[#0f172a]",
    badgeClass: "bg-brand-soft text-brand-strong",
  },
};

const NOTEBOOK_PROSE =
  "outline-none leading-8 text-[15px] [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-current [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:text-lg [&_h3]:font-semibold [&_p]:mb-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-0.5 [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-brand/60 [&_blockquote]:bg-brand-soft/45 [&_blockquote]:px-3.5 [&_blockquote]:py-1.5 [&_blockquote]:rounded-r-xl [&_blockquote]:italic [&_code]:rounded-md [&_code]:bg-[#0f172a]/8 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_mark]:rounded [&_mark]:bg-[#fef08a] [&_mark]:px-1 [&_mark]:text-[#1c1917] [&_hr]:my-4 [&_hr]:border-[#0f172a]/15";

function SpiralRings() {
  return (
    <div aria-hidden className="flex items-center justify-around border-b border-line/80 bg-sunken/80 px-6 py-2 select-none">
      {Array.from({ length: 14 }).map((_, i) => (
        <span key={i} className="flex flex-col items-center gap-0.5">
          <span className="h-3.5 w-1.5 rounded-full bg-gradient-to-b from-brand-mid/70 via-brand-pale to-brand/70" />
          <span className="size-1.5 rounded-full bg-line-strong/45" />
        </span>
      ))}
    </div>
  );
}

function RichToolbar({
  editorRef,
  onSync,
  compact,
}: {
  editorRef: React.RefObject<HTMLDivElement | null>;
  onSync: () => void;
  compact?: boolean;
}) {
  const exec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    onSync();
  };

  const wrapCode = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    const selected = sel?.toString() || "code";
    document.execCommand("insertHTML", false, `<code>${selected.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</code>&nbsp;`);
    onSync();
  };

  const toggleHighlight = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    const selected = sel?.toString();
    if (selected) {
      document.execCommand("insertHTML", false, `<mark>${selected.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</mark>&nbsp;`);
      onSync();
    } else {
      exec("hiliteColor", "#fef08a");
    }
  };

  const btn =
    "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold text-ink/85 hover:bg-brand-soft hover:text-brand-strong active:scale-95 transition";

  return (
    <div className={cx("flex flex-wrap items-center gap-1 border-b border-line bg-surface px-2.5 py-1.5", compact ? "rounded-t-xl" : "rounded-t-2xl")}>
      <button type="button" className={btn} title="Heading" onMouseDown={(e) => { e.preventDefault(); exec("formatBlock", "H2"); }}>H2</button>
      <button type="button" className={btn} title="Subheading" onMouseDown={(e) => { e.preventDefault(); exec("formatBlock", "H3"); }}>H3</button>
      <button type="button" className={btn} title="Normal text" onMouseDown={(e) => { e.preventDefault(); exec("formatBlock", "P"); }}>P</button>
      <span className="mx-1 h-4 w-px bg-line" />
      <button type="button" className={cx(btn, "font-bold")} title="Bold" onMouseDown={(e) => { e.preventDefault(); exec("bold"); }}>B</button>
      <button type="button" className={cx(btn, "italic font-serif")} title="Italic" onMouseDown={(e) => { e.preventDefault(); exec("italic"); }}>I</button>
      <button type="button" className={cx(btn, "underline")} title="Underline" onMouseDown={(e) => { e.preventDefault(); exec("underline"); }}>U</button>
      <button type="button" className={cx(btn, "bg-gold-soft text-gold hover:brightness-95")} title="Highlight" onMouseDown={(e) => { e.preventDefault(); toggleHighlight(); }}>Hi</button>
      <span className="mx-1 h-4 w-px bg-line" />
      <button type="button" className={btn} title="Bullet list" onMouseDown={(e) => { e.preventDefault(); exec("insertUnorderedList"); }}>• List</button>
      <button type="button" className={btn} title="Numbered list" onMouseDown={(e) => { e.preventDefault(); exec("insertOrderedList"); }}>1. List</button>
      <button type="button" className={btn} title="Quote" onMouseDown={(e) => { e.preventDefault(); exec("formatBlock", "BLOCKQUOTE"); }}>&ldquo;Quote&rdquo;</button>
      <button type="button" className={cx(btn, "font-mono")} title="Inline code" onMouseDown={(e) => { e.preventDefault(); wrapCode(); }}>&lt;/&gt;</button>
      <button type="button" className={btn} title="Section divider" onMouseDown={(e) => { e.preventDefault(); exec("insertHorizontalRule"); }}>—</button>
    </div>
  );
}

/** Editable rich-text surface. When `blockPaste` is true, paste and drop are strictly blocked. */
function RichNotebookEditor({
  initialHtml,
  onChange,
  placeholder,
  blockPaste,
  theme,
  editorRef,
  minHeight = "min-h-40",
}: {
  initialHtml: string;
  onChange: (html: string) => void;
  placeholder: string;
  blockPaste?: boolean;
  theme?: NotebookTheme;
  editorRef?: React.RefObject<HTMLDivElement | null>;
  minHeight?: string;
}) {
  const internalRef = useRef<HTMLDivElement | null>(null);
  const ref = editorRef ?? internalRef;
  const [empty, setEmpty] = useState(!notebookHtmlToText(initialHtml).trim());
  const [pasteNotice, setPasteNotice] = useState(false);

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== initialHtml) {
      ref.current.innerHTML = initialHtml;
      setEmpty(!notebookHtmlToText(initialHtml).trim());
    }
    // Only initialize on mount or when external reset changes key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sync = () => {
    const html = ref.current?.innerHTML ?? "";
    setEmpty(!notebookHtmlToText(html).trim());
    onChange(html);
  };

  const warnPaste = (msg: string) => {
    setPasteNotice(true);
    toast.error(msg, { id: "notebook-no-paste" });
  };

  const styleMeta = theme ? NOTEBOOK_THEMES[theme] : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <RichToolbar editorRef={ref} onSync={sync} compact={!theme} />
      {theme && <SpiralRings />}
      {pasteNotice && blockPaste && (
        <div className="flex items-center justify-between gap-2 bg-warn-soft px-4 py-2 text-xs font-medium text-warn">
          <span>Copy-paste is turned off in notebooks. Please write your answers in your own words.</span>
          <button type="button" className="underline" onClick={() => setPasteNotice(false)}>Dismiss</button>
        </div>
      )}
      <div className="relative" style={styleMeta?.paperStyle}>
        {styleMeta && (
          <div
            aria-hidden
            className="pointer-events-none absolute top-0 bottom-0 left-9 hidden w-[1.5px] sm:block"
            style={{ backgroundColor: styleMeta.marginColor }}
          />
        )}
        {empty && (
          <p className={cx("pointer-events-none absolute top-4 text-sm text-muted/75 select-none", styleMeta ? "left-5 sm:left-14" : "left-4")}>
            {placeholder}
          </p>
        )}
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          onInput={sync}
          onPaste={
            blockPaste
              ? (e) => {
                  e.preventDefault();
                  warnPaste("Copy-paste is disabled in this notebook — write your notes in your own words!");
                }
              : undefined
          }
          onDrop={
            blockPaste
              ? (e) => {
                  e.preventDefault();
                  warnPaste("Drag-and-drop is disabled — type directly in your notebook.");
                }
              : undefined
          }
          onBeforeInput={
            blockPaste
              ? (e) => {
                  const native = e.nativeEvent as InputEvent;
                  if (native.inputType === "insertFromPaste" || native.inputType === "insertFromDrop") {
                    e.preventDefault();
                    warnPaste("Copy-paste is disabled in this notebook — write your notes in your own words!");
                  }
                }
              : undefined
          }
          onKeyDown={
            blockPaste
              ? (e) => {
                  if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") || (e.shiftKey && e.key === "Insert")) {
                    e.preventDefault();
                    warnPaste("Copy-paste is disabled in this notebook — write your notes in your own words!");
                  }
                }
              : undefined
          }
          className={cx(
            NOTEBOOK_PROSE,
            minHeight,
            "px-5 py-4",
            styleMeta ? cx("sm:pl-14 sm:pr-7", styleMeta.inkClass) : "px-4 py-3 text-ink",
          )}
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * 1. TEACHER: Template Gallery + Rich-Text Notebook Assignment Modal
 * ============================================================================ */

export interface NotebookWorkValues {
  classworkId?: string;
  title: string;
  instructions: string;
  topic: string;
  links: Links;
  points: number | null;
  dueAt: string;
  allowLate: boolean;
  status: "draft" | "published";
  notebook: NotebookConfig;
}

const BLANK_NOTEBOOK: NotebookWorkValues = {
  title: "",
  instructions: "",
  topic: "",
  links: [],
  points: 50,
  dueAt: "",
  allowLate: true,
  status: "published",
  notebook: {
    topics: [],
    criteria: [...DEFAULT_CRITERIA],
    templateId: "",
    theme: "cream",
  },
};

export function NotebookAssignmentModal({
  classId,
  topics,
  value,
  trigger,
}: {
  classId: string;
  topics: string[];
  value?: NotebookWorkValues;
  trigger: ReactNode;
}) {
  const { pending, run } = useAction();
  const router = useRouter();
  const [step, setStep] = useState<"gallery" | "editor">(value ? "editor" : "gallery");
  const [editorKey, setEditorKey] = useState(0);
  const [w, setW] = useState<NotebookWorkValues>(value ?? BLANK_NOTEBOOK);
  const [newTopic, setNewTopic] = useState("");
  const [newCriterion, setNewCriterion] = useState("");

  const set = (p: Partial<NotebookWorkValues>) => setW((x) => ({ ...x, ...p }));
  const setNb = (p: Partial<NotebookConfig>) => setW((x) => ({ ...x, notebook: { ...x.notebook, ...p } }));

  const applyTemplate = (tpl: NotebookTemplate) => {
    const htmlInstructions = tpl.instructions.trim().startsWith("<") ? tpl.instructions : `<p>${tpl.instructions}</p>`;
    setW({
      ...BLANK_NOTEBOOK,
      title: tpl.title,
      instructions: htmlInstructions,
      topic: tpl.category.split("·")[0]?.trim() || "",
      points: tpl.points,
      notebook: {
        topics: [...tpl.topics],
        criteria: [...tpl.criteria],
        templateId: tpl.id,
        theme: tpl.theme,
      },
    });
    setEditorKey((k) => k + 1);
    setStep("editor");
  };

  const startFromScratch = () => {
    setW(BLANK_NOTEBOOK);
    setEditorKey((k) => k + 1);
    setStep("editor");
  };

  const addTopic = () => {
    const clean = newTopic.trim();
    if (!clean) return;
    if (w.notebook.topics.length >= 25) return toast.error("Maximum 25 topics allowed.");
    setNb({ topics: [...w.notebook.topics, clean] });
    setNewTopic("");
  };

  const addCriterion = () => {
    const clean = newCriterion.trim();
    if (!clean) return;
    if (w.notebook.criteria.length >= 12) return toast.error("Maximum 12 criteria allowed.");
    setNb({ criteria: [...w.notebook.criteria, clean] });
    setNewCriterion("");
  };

  return (
    <Modal wide title={value ? "Edit notebook assignment" : step === "gallery" ? "Template Gallery — Notebook Assignments" : "Create notebook assignment"} trigger={trigger}>
      {(close) => {
        const save = (status: "draft" | "published") => {
          if (!w.title.trim()) return toast.error("Give your assignment a title.");
          run(
            () =>
              saveClasswork({
                id: classId,
                classworkId: w.classworkId,
                type: "assignment",
                title: w.title,
                instructions: w.instructions,
                topic: w.topic,
                links: w.links.filter((l) => l.url.trim()),
                points: w.points,
                dueAt: w.dueAt,
                allowLate: w.allowLate,
                status,
                practice: [],
                code: null,
                notebook: {
                  topics: w.notebook.topics,
                  criteria: w.notebook.criteria.length ? w.notebook.criteria : [...DEFAULT_CRITERIA],
                  templateId: w.notebook.templateId ?? "",
                  theme: w.notebook.theme ?? "cream",
                },
              }),
            () => {
              close();
              if (!value) {
                setW(BLANK_NOTEBOOK);
                setStep("gallery");
              }
              router.refresh();
            },
          );
        };

        if (step === "gallery") {
          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-pale/70 bg-brand-soft/60 px-4 py-3.5">
                <div>
                  <p className="font-semibold text-ink">Pick a ready-made template or start fresh</p>
                  <p className="text-sm text-muted">Students answer in a distraction-free digital notebook (no copy-paste) and AI evaluates against your topics & criteria.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={startFromScratch}>Start from scratch</Button>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {NOTEBOOK_TEMPLATES.map((tpl) => {
                  const th = NOTEBOOK_THEMES[tpl.theme];
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface text-left transition hover:border-brand active:scale-[0.99]"
                    >
                      <div className={cx("h-1.5 w-full bg-gradient-to-r", th.accent)} />
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-muted">{tpl.category}</span>
                            <span className={cx("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", th.badgeClass)}>{tpl.badge}</span>
                          </div>
                          <h4 className="font-semibold text-ink group-hover:text-brand-strong">{tpl.title}</h4>
                          <p className="mt-1.5 line-clamp-2 text-xs text-muted">{notebookHtmlToText(tpl.instructions)}</p>
                          <ul className="mt-3 space-y-1">
                            {tpl.topics.slice(0, 3).map((t) => (
                              <li key={t} className="flex items-start gap-1.5 text-xs text-ink/80">
                                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand" />
                                <span className="line-clamp-1">{t}</span>
                              </li>
                            ))}
                            {tpl.topics.length > 3 && <li className="text-[11px] font-medium text-muted">+{tpl.topics.length - 3} more topics</li>}
                          </ul>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-line pt-2.5 text-xs text-muted">
                          <span className="num flex items-center gap-1.5">
                            <span className={cx("inline-block size-3.5 rounded-full border", th.swatch)} />
                            {th.name} · {tpl.points} pts
                          </span>
                          <span className="font-semibold text-brand-strong">Use template →</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }

        return (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              save("published");
            }}
          >
            {!value && (
              <div className="flex items-center justify-between rounded-xl bg-sunken px-3.5 py-2 text-xs">
                <span className="text-muted">Customizing your notebook assignment</span>
                <button type="button" className="font-semibold text-brand-strong underline underline-offset-2" onClick={() => setStep("gallery")}>
                  ← Back to Template Gallery
                </button>
              </div>
            )}

            <Field label="Assignment title">
              <input
                className="field"
                required
                maxLength={200}
                placeholder="e.g. Use Cases of Generative AI in Web Development"
                value={w.title}
                onChange={(e) => set({ title: e.target.value })}
              />
            </Field>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">Instructions (rich text)</label>
              <RichNotebookEditor
                key={editorKey}
                initialHtml={w.instructions}
                onChange={(instructions) => set({ instructions })}
                placeholder="Write a friendly prompt explaining what students should cover in their notebook..."
                minHeight="min-h-32"
              />
            </div>

            {/* Topics to cover */}
            <div className="rounded-2xl border border-line bg-sunken/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink">Topics to cover ({w.notebook.topics.length})</p>
                  <p className="text-xs text-muted">Students see these as a clickable checklist inside their notebook, and AI checks coverage.</p>
                </div>
              </div>
              {w.notebook.topics.length > 0 && (
                <ul className="space-y-1.5">
                  {w.notebook.topics.map((t, idx) => (
                    <li key={idx} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-1.5 text-sm">
                      <span className="num text-xs font-semibold text-brand-strong">{idx + 1}.</span>
                      <input
                        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                        value={t}
                        onChange={(e) => {
                          const next = [...w.notebook.topics];
                          next[idx] = e.target.value;
                          setNb({ topics: next });
                        }}
                      />
                      <button
                        type="button"
                        className="text-xs text-muted hover:text-danger"
                        onClick={() => setNb({ topics: w.notebook.topics.filter((_, i) => i !== idx) })}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2">
                <input
                  className="field flex-1"
                  placeholder="Add a topic (e.g. AI-powered chatbots in web apps)"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTopic();
                    }
                  }}
                />
                <Button type="button" variant="secondary" onClick={addTopic}>Add</Button>
              </div>
            </div>

            {/* Evaluation Criteria */}
            <div className="rounded-2xl border border-line bg-sunken/40 p-4 space-y-3">
              <div>
                <p className="text-sm font-semibold text-ink">AI Evaluation Criteria ({w.notebook.criteria.length})</p>
                <p className="text-xs text-muted">AI grades every submitted notebook on each criterion and writes actionable feedback.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {w.notebook.criteria.map((c, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium">
                    {c}
                    <button
                      type="button"
                      className="text-muted hover:text-danger"
                      aria-label={`Remove ${c}`}
                      onClick={() => setNb({ criteria: w.notebook.criteria.filter((_, i) => i !== idx) })}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  className="field flex-1"
                  placeholder="Add custom evaluation criterion..."
                  value={newCriterion}
                  onChange={(e) => setNewCriterion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCriterion();
                    }
                  }}
                />
                <Button type="button" variant="secondary" onClick={addCriterion}>Add</Button>
              </div>
            </div>

            {/* Paper Theme */}
            <div>
              <p className="mb-2 text-sm font-medium text-ink">Default notebook paper style</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(Object.keys(NOTEBOOK_THEMES) as NotebookTheme[]).map((k) => {
                  const th = NOTEBOOK_THEMES[k];
                  const active = (w.notebook.theme ?? "cream") === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setNb({ theme: k })}
                      className={cx(
                        "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition",
                        active ? "border-brand bg-brand-soft/60 text-brand-strong ring-1 ring-brand" : "border-line bg-surface text-ink hover:bg-sunken",
                      )}
                    >
                      <span className={cx("size-4 shrink-0 rounded-full border", th.swatch)} />
                      {th.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <LinkFields value={w.links} onChange={(links) => set({ links })} />

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Topic group (optional)">
                <input className="field" list="nb-topics" maxLength={80} value={w.topic} onChange={(e) => set({ topic: e.target.value })} />
                <datalist id="nb-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
              </Field>
              <Field label="Points">
                <input
                  className="field"
                  type="number"
                  min={1}
                  max={1000}
                  value={w.points ?? ""}
                  onChange={(e) => set({ points: e.target.value ? Number(e.target.value) : null })}
                />
              </Field>
              <Field label="Due date (optional)" hint="India time.">
                <input className="field" type="datetime-local" value={w.dueAt} onChange={(e) => set({ dueAt: e.target.value })} />
              </Field>
            </div>

            <Check label="Accept late submissions" hint="Late notebooks are marked as late." checked={w.allowLate} onChange={(e) => set({ allowLate: e.target.checked })} />

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" disabled={pending} onClick={() => save("draft")}>Save draft</Button>
              <Button type="submit" disabled={pending}>{value ? "Save changes" : "Publish notebook assignment"}</Button>
            </div>
          </form>
        );
      }}
    </Modal>
  );
}

/* ============================================================================
 * 2. STUDENT: Aesthetic Digital Notebook (Strict No Copy-Paste)
 * ============================================================================ */

export function StudentNotebook({
  classId,
  workId,
  title,
  config,
  status,
  initialHtml,
  initialLinks,
  locked,
}: {
  classId: string;
  workId: string;
  title: string;
  config: NotebookConfig;
  status: string;
  initialHtml: string;
  initialLinks: Links;
  locked: boolean;
}) {
  const { pending, run } = useAction();
  const router = useRouter();
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [html, setHtml] = useState(initialHtml);
  const [links, setLinks] = useState<Links>(initialLinks);
  const [showLinks, setShowLinks] = useState(initialLinks.length > 0);
  const [theme, setTheme] = useState<NotebookTheme>(config.theme ?? "cream");

  const plainText = notebookHtmlToText(html);
  const words = countWords(plainText);

  const insertTopicHeading = (topic: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const safe = topic.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const snippet = `<h2>${safe}</h2><p></p>`;
    // Append at end if cursor isn't inside editor
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
      document.execCommand("insertHTML", false, snippet);
    } else {
      el.innerHTML = `${el.innerHTML}${snippet}`;
    }
    const next = el.innerHTML;
    setHtml(next);
  };

  const isTopicTouched = (topic: string) => {
    const lower = plainText.toLowerCase();
    const keywords = topic
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4);
    if (!keywords.length) return lower.includes(topic.toLowerCase());
    const hits = keywords.filter((k) => lower.includes(k)).length;
    return hits >= Math.min(2, keywords.length);
  };

  const save = (turnIn: boolean) =>
    run(
      () =>
        saveWork({
          id: classId,
          classworkId: workId,
          text: plainText,
          notebookHtml: html,
          links: links.filter((l) => l.url.trim()),
          turnIn,
        }),
      () => router.refresh(),
    );

  if (status === "turned_in") {
    return (
      <div className="space-y-4">
        <NotebookPreview html={html} theme={theme} title={title} />
        {initialLinks.length > 0 && (
          <ul className="space-y-1">
            {initialLinks.map((l) => (
              <li key={l.url}>
                <a className="break-all text-sm font-medium text-brand-strong underline" href={l.url} target="_blank" rel="noreferrer">
                  {l.label || l.url}
                </a>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted">Your notebook is turned in. Unsubmit anytime before your teacher returns it.</p>
          <Button variant="secondary" size="sm" disabled={pending} onClick={() => run(() => unsubmitWork({ id: classId, classworkId: workId }), () => router.refresh())}>
            Unsubmit to edit
          </Button>
        </div>
      </div>
    );
  }

  if (locked) {
    return <p className="rounded-xl bg-sunken p-4 text-sm text-muted">The due date has passed and late submissions aren&rsquo;t accepted.</p>;
  }

  return (
    <div className="space-y-4">
      {/* Notebook Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-ink">My Study Notebook</span>
          <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-[11px] font-semibold text-warn">
            No copy-paste · Own words
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="num text-xs font-medium text-muted">{words} {words === 1 ? "word" : "words"}</span>
          <span className="h-3.5 w-px bg-line" />
          <div className="flex items-center gap-1" role="group" aria-label="Paper style">
            {(Object.keys(NOTEBOOK_THEMES) as NotebookTheme[]).map((k) => (
              <button
                key={k}
                type="button"
                title={NOTEBOOK_THEMES[k].name}
                onClick={() => setTheme(k)}
                className={cx(
                  "size-5 rounded-full border transition",
                  NOTEBOOK_THEMES[k].swatch,
                  theme === k ? "ring-2 ring-brand ring-offset-1 scale-105" : "opacity-75 hover:opacity-100",
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Clickable Topics Checklist */}
      {config.topics.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface/80 p-3.5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
            Topics to cover — click any topic to insert its heading into your notebook
          </p>
          <div className="flex flex-wrap gap-2">
            {config.topics.map((t, i) => {
              const done = isTopicTouched(t);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => insertTopicHeading(t)}
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition active:scale-95",
                    done
                      ? "border-brand-pale bg-brand-soft text-brand-strong"
                      : "border-line bg-surface text-ink hover:border-brand hover:bg-brand-soft/40",
                  )}
                >
                  <span>{done ? "✓" : "+"}</span>
                  <span>{t}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Aesthetic Spiral Digital Notebook */}
      <RichNotebookEditor
        editorRef={editorRef}
        initialHtml={initialHtml}
        onChange={setHtml}
        placeholder={`Start writing your notes for "${title}" here... Click a topic above to add a heading!`}
        blockPaste
        theme={theme}
        minHeight="min-h-[26rem]"
      />

      {/* Optional Links */}
      <div>
        {!showLinks ? (
          <button type="button" className="text-xs font-medium text-brand-strong underline underline-offset-4" onClick={() => setShowLinks(true)}>
            + Attach reference link (optional)
          </button>
        ) : (
          <LinkFields value={links} onChange={setLinks} />
        )}
      </div>

      {/* Save / Submit Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-muted">When you submit, AI reviews your notebook against the teacher&rsquo;s topics and criteria.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={pending} onClick={() => save(false)}>Save draft</Button>
          <Button disabled={pending || words === 0} onClick={() => save(true)}>
            {status === "returned" ? "Submit updated notebook" : "Submit notebook"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. SHARED: Read-only Notebook Viewer & AI Evaluation Report
 * ============================================================================ */

export function NotebookPreview({
  html,
  theme = "cream",
  title,
}: {
  html: string;
  theme?: NotebookTheme;
  title?: string;
}) {
  const safeHtml = sanitizeNotebookHtml(html);
  const words = countWords(notebookHtmlToText(safeHtml));
  const styleMeta = NOTEBOOK_THEMES[theme] ?? NOTEBOOK_THEMES.cream;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2.5 text-xs">
        <span className="font-semibold text-ink">{title ? `${title} — Notebook` : "Submitted Notebook"}</span>
        <span className="num text-muted">{words} {words === 1 ? "word" : "words"}</span>
      </div>
      <SpiralRings />
      <div className="relative" style={styleMeta.paperStyle}>
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 bottom-0 left-9 hidden w-[1.5px] sm:block"
          style={{ backgroundColor: styleMeta.marginColor }}
        />
        <div
          className={cx(NOTEBOOK_PROSE, "max-h-[34rem] overflow-y-auto px-5 py-4 sm:pl-14 sm:pr-7", styleMeta.inkClass)}
          dangerouslySetInnerHTML={{ __html: safeHtml || "<p><em>No written notes.</em></p>" }}
        />
      </div>
    </div>
  );
}

export function NotebookAiReport({
  review,
  classId,
  workId,
  studentId,
  canRefresh,
  waiting,
}: {
  review: NotebookAiReview | null | undefined;
  classId: string;
  workId: string;
  studentId?: string;
  canRefresh?: boolean;
  waiting?: boolean;
}) {
  const { pending, run } = useAction();
  const router = useRouter();

  const triggerAi = () => {
    if (!studentId) return;
    run(() => evaluateStudentNotebook({ id: classId, classworkId: workId, studentId }), () => router.refresh());
  };

  if (!review) {
    if (canRefresh && studentId) {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-brand/40 bg-brand-soft/30 p-4">
          <div>
            <p className="text-sm font-semibold text-ink">AI Notebook Evaluation</p>
            <p className="text-xs text-muted">Run AI to score this notebook on every criterion and suggest marks & feedback.</p>
          </div>
          <Button size="sm" disabled={pending} onClick={triggerAi}>
            {pending ? "Evaluating..." : "Run AI evaluation"}
          </Button>
        </div>
      );
    }
    if (waiting) {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/25 bg-brand-soft/35 p-4">
          <div>
            <p className="text-sm font-semibold text-brand-strong">AI is evaluating your notebook...</p>
            <p className="text-xs text-muted">This usually takes a few seconds. Refresh to see your score and feedback.</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => router.refresh()}>Check feedback</Button>
        </div>
      );
    }
    return null;
  }

  const pct = review.maxMarks > 0 ? Math.round((review.marks / review.maxMarks) * 100) : 0;

  return (
    <div className="space-y-4 rounded-2xl border border-brand-pale/80 bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="brand">AI Notebook Review</Badge>
            <span className="num text-xs font-semibold text-muted">{pct}%</span>
          </div>
          <p className="mt-2 text-sm text-ink">{review.summary}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-brand-soft px-3.5 py-2 text-right">
            <p className="num text-xl font-bold text-brand-strong">
              {review.marks}
              <span className="text-xs font-normal text-muted"> / {review.maxMarks}</span>
            </p>
            <p className="text-[11px] text-brand-strong/80">AI score</p>
          </div>
          {canRefresh && studentId && (
            <Button size="sm" variant="secondary" disabled={pending} onClick={triggerAi}>
              {pending ? "Evaluating..." : "Re-run AI"}
            </Button>
          )}
        </div>
      </div>

      {review.criteriaScores.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {review.criteriaScores.map((c, i) => {
            const ratio = c.max > 0 ? Math.min(100, Math.round((c.score / c.max) * 100)) : 0;
            return (
              <div key={i} className="rounded-xl border border-line bg-sunken/50 p-3">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="text-ink">{c.name}</span>
                  <span className="num text-brand-strong">{c.score}/{c.max}</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line/70">
                  <div className="grow-x h-full rounded-full bg-brand" style={{ width: `${ratio}%` }} />
                </div>
                {c.note && <p className="mt-1.5 text-xs text-muted">{c.note}</p>}
              </div>
            );
          })}
        </div>
      )}

      {(review.strengths.length > 0 || review.improvements.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {review.strengths.length > 0 && (
            <div className="rounded-xl border border-brand-pale/70 bg-brand-soft/45 p-3.5">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-brand-strong">Strengths</p>
              <ul className="space-y-1 text-xs text-ink/90">
                {review.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-brand-strong">✓</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {review.improvements.length > 0 && (
            <div className="rounded-xl border border-gold/25 bg-gold-soft/55 p-3.5">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gold">How to improve</p>
              <ul className="space-y-1 text-xs text-ink/90">
                {review.improvements.map((s, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-gold">→</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
