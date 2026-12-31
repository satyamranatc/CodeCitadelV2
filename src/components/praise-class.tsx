"use client";
import { useEffect, useState } from "react";
import { PRAISE_COMMENT_MAX, PRAISE_QUICK_NOTES, praiseTimeLeft, type ActivePraiseItem } from "@/lib/praise";
import { praiseStudent, removePraise } from "@/server/actions/praise";
import { AethriaBody } from "./aethria-mascot";
import { openWardrobe } from "./aethria-wardrobe";
import { Modal, useAction } from "./client";
import { Sparkle } from "./icons";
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
  const [comment, setComment] = useState(activePraise?.comment ?? "");

  useEffect(() => {
    setComment(activePraise?.comment ?? "");
  }, [activePraise?.comment]);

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
          <Sparkle aria-hidden className="size-3.5" />
          <span>{praised ? "Praised" : "Praise"}</span>
        </Button>
      }
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => praiseStudent({ classId, studentId: student.id, comment: comment.trim() }), () => close());
          }}
        >
          <div className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 to-indigo-50/70 p-3 dark:border-amber-500/30 dark:from-amber-950/30 dark:to-indigo-950/30">
            <div className="size-13 shrink-0">
              <AethriaBody mood="cheer" />
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold text-ink">{student.name}</p>
              <p className="text-muted">
                Shows in the top-right corner of Home with Aethria cheering for <strong>24 hours</strong>.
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

          <Field
            label="Comment (optional)"
            hint={`${comment.length}/${PRAISE_COMMENT_MAX} characters — leave empty to praise with just their name.`}
          >
            <textarea
              name="comment"
              rows={3}
              maxLength={PRAISE_COMMENT_MAX}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`e.g. Great explanation during today's class!`}
              className="field"
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button type="submit" disabled={pending}>
              <Sparkle aria-hidden className="size-4" />
              {praised ? "Update 24h praise" : "Send 24h praise"}
            </Button>
            {activePraise && (
              <Button
                type="button"
                variant="quiet"
                disabled={pending}
                onClick={() => run(() => removePraise({ classId, praiseId: activePraise.id }), () => close())}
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
 * Classroom Stream sidebar card:
 * - Teachers can quickly praise any student in the class without leaving Stream.
 * - Everyone in the class sees today's praised stars (within 24 hours).
 */
export function ClassPraiseCard({
  classId,
  canTeach,
  students,
  praises,
}: {
  classId: string;
  canTeach: boolean;
  students: StudentOption[];
  praises: ActivePraiseItem[];
}) {
  const { pending, run } = useAction();
  const [selectedId, setSelectedId] = useState(students[0]?.id ?? "");
  const [comment, setComment] = useState("");

  useEffect(() => {
    openWardrobe();
  }, []);

  if (!canTeach && praises.length === 0) return null;

  return (
    <Panel className="overflow-hidden border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-surface to-indigo-50/50 dark:border-amber-500/30 dark:from-amber-950/25 dark:via-surface dark:to-indigo-950/25">
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
        <h2 className="flex items-center gap-1.5 text-base!">
          <Sparkle aria-hidden className="size-4 text-amber-500" />
          <span>Class shoutouts</span>
        </h2>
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
                    Pick a student to celebrate — their name and optional note appear in the top-right corner of Home with Aethria cheering for <strong>24 hours</strong>.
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
                  <Sparkle aria-hidden className="size-4" />
                  Send 24h praise
                </Button>
              </form>
            )}
          </Modal>
        )}
      </div>

      {praises.length > 0 ? (
        <ul className="divide-y divide-amber-200/50 pb-1 dark:divide-amber-500/20">
          {praises.map((p) => (
            <li key={p.id} className="flex items-start gap-2.5 px-4 py-2.5">
              <Link href={`/community/people/${p.studentId}`} tabIndex={-1} aria-hidden className="mt-0.5 shrink-0">
                <Avatar name={p.studentName} photo={p.studentPhoto} className="size-8 text-xs ring-2 ring-amber-300/70" />
              </Link>
              <div className="min-w-0 flex-1 leading-snug">
                <div className="flex items-baseline justify-between gap-2">
                  <Link href={`/community/people/${p.studentId}`} className="truncate text-sm font-semibold hover:text-brand-strong hover:underline">
                    {p.studentName}
                  </Link>
                  <span className="shrink-0 text-[11px] text-muted">{praiseTimeLeft(p.expiresAt)}</span>
                </div>
                {p.comment && <p className="mt-0.5 line-clamp-2 text-xs text-muted">&ldquo;{p.comment}&rdquo;</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 pb-4 text-sm text-muted">
          Praise a student to feature them on Home with Aethria cheering for 24 hours.
        </p>
      )}
    </Panel>
  );
}
