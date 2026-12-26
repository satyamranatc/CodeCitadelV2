import type { Json, QuestionDoc } from "@/lib/types";
import { cx } from "./ui";
type Q = Pick<Json<QuestionDoc>, "question" | "imageUrl" | "codeSnippet" | "options" | "testCases" | "questionType"> & { correctAnswer?: string };

/** A question with its key. Pass `chosen` to also show what a student picked. */
export function QuestionBody({ q, chosen }: { q: Q; chosen?: string | null }) {
  return (
    <>
      <p className="prose-text font-medium">{q.question}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- teachers link images from any host */}
      {q.imageUrl && <img src={q.imageUrl} alt="Shown with the question" loading="lazy" decoding="async" className="mt-3 max-h-80 rounded-lg" />}
      {q.codeSnippet && <pre className="code-block mt-3">{q.codeSnippet}</pre>}
      {q.options.length > 0 && <ul className="mt-3 space-y-1.5">{q.options.map((o) => { const right = Boolean(q.correctAnswer) && o.id === q.correctAnswer, mine = chosen === o.id; return <li key={o.id} className={cx("flex items-baseline gap-3 rounded-lg px-3 py-2", right ? "bg-brand-soft" : mine ? (q.correctAnswer ? "bg-danger-soft" : "bg-sunken") : "")}><span className="font-semibold">{o.id}</span><span className="min-w-0 flex-1 break-words">{o.text}</span>{(right || mine) && <span className="text-sm whitespace-nowrap text-muted">{mine && right ? "Your answer, correct" : mine ? "Your answer" : chosen === undefined ? "Correct" : "Correct answer"}</span>}</li>; })}</ul>}
      {q.questionType === "practical" && q.testCases.length > 0 && <table className="mt-4 w-full text-left"><thead><tr className="text-sm text-muted"><th className="py-1 pr-4 font-medium">Input</th><th className="font-medium">Expected output</th></tr></thead><tbody className="font-mono text-sm">{q.testCases.map((t, i) => <tr key={i} className="border-t border-line align-top"><td className="py-2 pr-4 whitespace-pre-wrap">{t.input || "(none)"}</td><td className="py-2 whitespace-pre-wrap">{t.output}</td></tr>)}</tbody></table>}
    </>
  );
}
