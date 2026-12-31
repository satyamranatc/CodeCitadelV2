"use client";
import { useEffect, useState } from "react";
import {
  PEER_CHEER_NOTES,
  PRAISE_CHEER_MAX,
  PRAISE_COMMENT_MAX,
  PRAISE_QUICK_NOTES,
  praiseTimeLeft,
  type ActivePraiseItem,
} from "@/lib/praise";
import { cheerPraise, praiseStudent, removePraise, reorderClassPraises, togglePraiseLike } from "@/server/actions/praise";
import { AethriaBody } from "./aethria-mascot";
import { openWardrobe } from "./aethria-wardrobe";
import { Modal, useAction } from "./client";
import { Heart, Sparkle } from "./icons";
import Link from "./link";
import { Avatar, Button, cx, Field, Panel } from "./ui";

interface StudentOption {
  id: string;
  name: string;
  photo?: string;
}

/**
 * Per-student "Praise" button shown in Classroom → People for teachers/admins.
 * Opens a compact modal with happy Aethria preview, optional comment, and quick-praise chips.
 */
export function PraiseStudentButton({
  classId,
  student,
  activePraise,
}: {
  classId: string;
  student: StudentOption;
  activePraise?: ActivePraiseItem | null;
}) {
  const { pending, run } = useAction();
  const [draft, setDraft] = useState<string | null>(null);
  const comment = draft ?? activePraise?.comment ?? "";

  useEffect(() => {
    openWardrobe();
  }, []);

  const praised = Boolean(activePraise);

  return (
    <Modal
      title={praised ? `Update praise for ${student.name}` : `Praise ${student.name}`}
      trigger={
        <Button
          size="sm"
          variant={praised ? "secondary" : "quiet"}
          className={cx(
            "gap-1.5",
            praised
              ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
              : "text-amber-700 hover:bg-amber-50 hover:text-amber-900 dark:text-amber-300 dark:hover:bg-amber-500/15",
          )}
        >
          <Sparkle filled={praised} aria-hidden className="size-3.5" />
          <span>{praised ? "Praised" : "Praise"}</span>
        </Button>
      }
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => praiseStudent({ classId, studentId: student.id, comment: comment.trim() }),
              () => {
                setDraft(null);
                close();
              },
            );
          }}
        >
          <div className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 to-indigo-50/70 p-3 dark:border-amber-500/30 dark:from-amber-950/30 dark:to-indigo-950/30">
            <div className="size-13 shrink-0">
              <AethriaBody mood="cheer" />
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold text-ink">{student.name}</p>
              <p className="text-muted">
                Shows in Class shoutouts &amp; Home top-right with Aethria cheering for <strong>24 hours</strong>, ranked by exam scorecard.
              </p>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted">Quick notes (optional)</p>
            <div className="flex flex-wrap gap-1.5">
              {PRAISE_QUICK_NOTES.map((note) => (
                <button
                  key={note}
                  type="button"
                  onClick={() => setDraft(note)}
                  className={cx(
                    "cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    comment === note
                      ? "border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/25 dark:text-amber-100"
                      : "border-line bg-sunken text-ink hover:border-amber-300 hover:bg-amber-50/60 dark:hover:bg-amber-500/10",
                  )}
                >
                  {note}
                </button>
              ))}
            </div>
          </div>

          <Field
            label="Comment (optional)"
            hint={`${comment.length}/${PRAISE_COMMENT_MAX} characters — leave empty to praise with just their name.`}
          >
            <textarea
              name="comment"
              rows={3}
              maxLength={PRAISE_COMMENT_MAX}
              value={comment}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`e.g. Great explanation during today's class!`}
              className="field"
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button type="submit" disabled={pending}>
              <Sparkle filled aria-hidden className="size-4" />
              {praised ? "Update 24h praise" : "Send 24h praise"}
            </Button>
            {activePraise && (
              <Button
                type="button"
                variant="quiet"
                disabled={pending}
                onClick={() =>
                  run(
                    () => removePraise({ classId, praiseId: activePraise.id }),
                    () => {
                      setDraft(null);
                      close();
                    },
                  )
                }
              >
                Remove praise
              </Button>
            )}
          </div>
        </form>
      )}
    </Modal>
  );
}

/**
 * Classroom Stream sidebar card ("Class shoutouts"):
 * - Automatically ranked by exam results & scorecard; teachers can move shoutouts up/down or reset to score rank.
 * - Other students can like and praise/cheer each shoutout (recorded in the praised student's personal Community Activity).
 */
export function ClassPraiseCard({
  classId,
  me,
  canTeach,
  students,
  praises,
}: {
  classId: string;
  me: string;
  canTeach: boolean;
  students: StudentOption[];
  praises: ActivePraiseItem[];
}) {
  const { pending, run } = useAction();
  const [selectedId, setSelectedId] = useState(students[0]?.id ?? "");
  const [comment, setComment] = useState("");
  const [items, setItems] = useState<ActivePraiseItem[]>(praises);
  const [prevProp, setPrevProp] = useState(praises);
  const [cheerOpenId, setCheerOpenId] = useState<string | null>(null);
  const [cheerDraft, setCheerDraft] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  if (praises !== prevProp) {
    setPrevProp(praises);
    setItems(praises);
  }

  useEffect(() => {
    openWardrobe();
  }, []);

  if (!canTeach && items.length === 0) return null;

  const hasCustomOrder = items.some((p) => p.manualOrder !== null);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    const withOrder = next.map((p, i) => ({ ...p, manualOrder: i }));
    setItems(withOrder);
    run(() => reorderClassPraises({ classId, mode: "manual", orderedIds: withOrder.map((p) => p.id) }));
  };

  const resetAutoOrder = () => {
    run(() => reorderClassPraises({ classId, mode: "auto" }));
  };

  const handleLike = (praiseId: string) => {
    if (busyId === praiseId) return;
    setBusyId(praiseId);
    setItems((prev) =>
      prev.map((p) =>
        p.id === praiseId
          ? { ...p, likedByMe: !p.likedByMe, likeCount: Math.max(0, p.likeCount + (p.likedByMe ? -1 : 1)) }
          : p,
      ),
    );
    run(
      () => togglePraiseLike({ praiseId }),
      (data) => {
        if (data) {
          setItems((prev) =>
            prev.map((p) => (p.id === praiseId ? { ...p, likedByMe: data.liked, likeCount: data.likeCount } : p)),
          );
        }
        setBusyId(null);
      },
    );
  };

  const handleCheer = (praiseId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    run(
      () => cheerPraise({ praiseId, text: clean }),
      (created) => {
        if (created) {
          setItems((prev) =>
            prev.map((p) => (p.id === praiseId ? { ...p, cheers: [created, ...p.cheers] } : p)),
          );
        }
        setCheerDraft("");
        setCheerOpenId(null);
      },
    );
  };

  return (
    <Panel className="overflow-hidden border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-surface to-indigo-50/50 dark:border-amber-500/30 dark:from-amber-950/25 dark:via-surface dark:to-indigo-950/25">
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-1.5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-1.5 text-base!">
            <Sparkle filled aria-hidden className="size-4 text-amber-500" />
            <span>Class shoutouts</span>
          </h2>
          {items.length > 0 && (
            <p className="mt-0.5 text-[11px] text-muted">
              {hasCustomOrder ? "Custom teacher order" : "Ranked by exam scorecard"}
            </p>
          )}
        </div>
        {canTeach && students.length > 0 && (
          <Modal
            title="Praise a student"
            trigger={
              <Button
                size="sm"
                variant="secondary"
                className="gap-1 border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
              >
                <Sparkle aria-hidden className="size-3.5" />
                Praise
              </Button>
            }
          >
            {(close) => (
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const sid = selectedId || students[0]?.id;
                  if (!sid) return;
                  run(
                    () => praiseStudent({ classId, studentId: sid, comment: comment.trim() }),
                    () => {
                      setComment("");
                      close();
                    },
                  );
                }}
              >
                <div className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 to-indigo-50/70 p-3 dark:border-amber-500/30 dark:from-amber-950/30 dark:to-indigo-950/30">
                  <div className="size-13 shrink-0">
                    <AethriaBody mood="cheer" />
                  </div>
                  <p className="text-sm text-muted">
                    Pick a student to celebrate — ranked automatically by exam scorecard with Aethria cheering for <strong>24 hours</strong>.
                  </p>
                </div>

                <Field label="Student">
                  <select
                    name="studentId"
                    value={selectedId}
                    onChange={(e) => setSelectedId(e.target.value)}
                    required
                    className="field"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted">Quick notes (optional)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {PRAISE_QUICK_NOTES.map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() => setComment(note)}
                        className={cx(
                          "cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                          comment === note
                            ? "border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/25 dark:text-amber-100"
                            : "border-line bg-sunken text-ink hover:border-amber-300 hover:bg-amber-50/60 dark:hover:bg-amber-500/10",
                        )}
                      >
                        {note}
                      </button>
                    ))}
                  </div>
                </div>

                <Field label="Comment (optional)" hint={`${comment.length}/${PRAISE_COMMENT_MAX} characters`}>
                  <textarea
                    name="comment"
                    rows={3}
                    maxLength={PRAISE_COMMENT_MAX}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Optional note about what they did great..."
                    className="field"
                  />
                </Field>

                <Button type="submit" disabled={pending || !students.length}>
                  <Sparkle filled aria-hidden className="size-4" />
                  Send 24h praise
                </Button>
              </form>
            )}
          </Modal>
        )}
      </div>

      {canTeach && hasCustomOrder && items.length > 1 && (
        <div className="px-4 pb-2">
          <button
            type="button"
            disabled={pending}
            onClick={resetAutoOrder}
            className="cursor-pointer text-[11px] font-medium text-amber-800 underline underline-offset-2 hover:text-amber-600 dark:text-amber-300"
          >
            Reset to automatic exam score order
          </button>
        </div>
      )}

      {items.length > 0 ? (
        <ul className="divide-y divide-amber-200/50 pb-1 dark:divide-amber-500/20">
          {items.map((p, idx) => {
            const isSelf = p.studentId === me;
            const cheerOpen = cheerOpenId === p.id;
            return (
              <li key={p.id} className="px-4 py-3">
                <div className="flex items-start gap-2.5">
                  <div className="relative mt-0.5 shrink-0">
                    <Link href={`/community/people/${p.studentId}`} tabIndex={-1} aria-hidden>
                      <Avatar
                        name={p.studentName}
                        photo={p.studentPhoto}
                        className={cx("size-9 text-xs", idx === 0 ? "ring-2 ring-amber-400" : "ring-1 ring-amber-300/70")}
                      />
                    </Link>
                    <span
                      className={cx(
                        "num absolute -top-1 -left-1 grid size-4.5 place-items-center rounded-full text-[10px] font-bold shadow-2xs",
                        idx === 0
                          ? "bg-amber-500 text-white"
                          : "border border-amber-300 bg-white text-amber-900 dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-200",
                      )}
                    >
                      {idx + 1}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 leading-snug">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link
                        href={`/community/people/${p.studentId}`}
                        className="truncate text-sm font-semibold hover:text-brand-strong hover:underline"
                      >
                        {p.studentName}
                      </Link>
                      <span className="shrink-0 text-[11px] text-muted">{praiseTimeLeft(p.expiresAt)}</span>
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {p.examAvgPercent !== null && (
                        <span className="num rounded-full bg-teal-50 px-1.5 py-0.5 font-semibold text-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
                          {p.examAvgPercent}% {p.examScope === "class" ? "class avg" : "scorecard"}
                        </span>
                      )}
                      {p.examCount > 0 && (
                        <span className="num text-muted">
                          {p.examCount} {p.examCount === 1 ? "exam" : "exams"}
                        </span>
                      )}
                    </div>

                    {p.comment && (
                      <p className="mt-1 line-clamp-2 text-xs text-ink/90">&ldquo;{p.comment}&rdquo;</p>
                    )}

                    {/* Peer Like + Praise + Teacher Reorder row */}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleLike(p.id)}
                          aria-pressed={p.likedByMe}
                          className={cx(
                            "inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-full border px-2 text-xs font-medium transition-colors",
                            p.likedByMe
                              ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300"
                              : "border-line bg-surface/80 text-muted hover:border-rose-200 hover:text-rose-600",
                          )}
                        >
                          <Heart filled={p.likedByMe} className="size-3.5" />
                          <span className="num">{p.likeCount || "Like"}</span>
                        </button>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => {
                              setCheerOpenId(cheerOpen ? null : p.id);
                              setCheerDraft("");
                            }}
                            aria-expanded={cheerOpen}
                            className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-full border border-line bg-surface/80 px-2 text-xs font-medium text-muted transition-colors hover:border-amber-300 hover:text-amber-800 dark:hover:text-amber-200"
                          >
                            <Sparkle className="size-3.5" />
                            <span>Praise{p.cheers.length > 0 ? ` (${p.cheers.length})` : ""}</span>
                          </button>
                        )}
                      </div>

                      {canTeach && items.length > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0 || pending}
                            onClick={() => moveItem(idx, -1)}
                            title="Move up"
                            aria-label={`Move ${p.studentName} up`}
                            className="grid size-6 cursor-pointer place-items-center rounded border border-line bg-surface text-xs text-muted hover:bg-sunken hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={idx === items.length - 1 || pending}
                            onClick={() => moveItem(idx, 1)}
                            title="Move down"
                            aria-label={`Move ${p.studentName} down`}
                            className="grid size-6 cursor-pointer place-items-center rounded border border-line bg-surface text-xs text-muted hover:bg-sunken hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            ↓
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Inline Peer Praise composer */}
                    {cheerOpen && !isSelf && (
                      <div className="mt-2.5 space-y-2 rounded-xl border border-amber-200/80 bg-surface p-2.5 dark:border-amber-500/30">
                        <div className="flex flex-wrap gap-1">
                          {PEER_CHEER_NOTES.map((note) => (
                            <button
                              key={note}
                              type="button"
                              disabled={pending}
                              onClick={() => handleCheer(p.id, note)}
                              className="cursor-pointer rounded-full border border-line bg-sunken px-2 py-0.5 text-[11px] font-medium text-ink hover:border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/15"
                            >
                              {note}
                            </button>
                          ))}
                        </div>
                        <form
                          className="flex gap-1.5"
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleCheer(p.id, cheerDraft);
                          }}
                        >
                          <input
                            type="text"
                            maxLength={PRAISE_CHEER_MAX}
                            value={cheerDraft}
                            onChange={(e) => setCheerDraft(e.target.value)}
                            placeholder={`Praise ${p.studentName.split(" ")[0]}…`}
                            className="field min-h-8! py-1! text-xs!"
                          />
                          <Button type="submit" size="sm" disabled={pending || !cheerDraft.trim()}>
                            Send
                          </Button>
                        </form>
                      </div>
                    )}

                    {/* Peer praises list */}
                    {p.cheers.length > 0 && (
                      <ul className="mt-2 space-y-1 border-t border-amber-200/40 pt-2 dark:border-amber-500/20">
                        {p.cheers.slice(0, 3).map((c, ci) => (
                          <li key={`${c.fromId}-${ci}`} className="text-[11px] leading-snug text-muted">
                            <Link
                              href={`/community/people/${c.fromId}`}
                              className="font-semibold text-ink hover:text-brand-strong hover:underline"
                            >
                              {c.fromName}
                            </Link>
                            {": "}
                            <span>{c.text}</span>
                          </li>
                        ))}
                        {p.cheers.length > 3 && (
                          <li className="text-[11px] text-muted">+{p.cheers.length - 3} more praises</li>
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-4 pb-4 text-sm text-muted">
          Praise a student to feature them on Home with Aethria cheering for 24 hours.
        </p>
      )}
    </Panel>
  );
}
