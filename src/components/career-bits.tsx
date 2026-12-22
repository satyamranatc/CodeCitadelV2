import { band, type Check } from "@/lib/career";
import { Check as Tick, X } from "./icons";
import { RoadArt } from "./roadmap-art";
import { cx, Empty, Meter, PageHeader, Ring } from "./ui";

export const CareerClosed = () => <><PageHeader title="Career" art={<RoadArt name="trophy" />} /><Empty title="Career is closed during your exam">It opens again as soon as you submit.</Empty></>;

export const ScoreRing = ({ score, className = "size-36" }: { score: number; className?: string }) => <Ring value={score} className={className}><strong className="num block text-4xl font-semibold [font-stretch:112%]">{score}</strong><span className="block text-sm text-muted">out of 100</span></Ring>;
export const tone = (score: number) => (score >= 65 ? "brand" : score >= 45 ? "gold" : "danger") as "brand" | "gold" | "danger";
export const ScoreRow = ({ label, score, note }: { label: string; score: number; note?: string }) => (
  <li><p className="mb-1.5 flex items-baseline justify-between gap-3"><span className="font-medium">{label}</span><span><span className="text-sm text-muted">{band(score)}</span> <span className="num ml-1 font-semibold">{score}</span></span></p><Meter value={score} tone={tone(score)} label={`${label}, ${score} out of 100`} />{note && <p className="mt-2 text-muted">{note}</p>}</li>
);
export const Mark = ({ ok }: { ok: boolean }) => <span className={cx("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full [&_svg]:size-4", ok ? "bg-brand-soft text-brand-strong" : "bg-danger-soft text-danger")}>{ok ? <Tick aria-hidden /> : <X aria-hidden />}<span className="sr-only">{ok ? "Yes" : "No"}</span></span>;
export const Checks = ({ checks }: { checks: Check[] }) => <ul className="space-y-3">{[...checks].sort((a, b) => Number(a.ok) - Number(b.ok)).map((c) => <li key={c.label} className="flex gap-3"><Mark ok={c.ok} /><span><span className="font-medium">{c.label}</span>{!c.ok && <span className="block text-muted">{c.fix}</span>}</span></li>)}</ul>;
export const Points = ({ items, ok }: { items: string[]; ok: boolean }) => <ul className="space-y-3">{items.map((t) => <li key={t} className="flex gap-3"><Mark ok={ok} /><span>{t}</span></li>)}</ul>;
/** A line as it is now, and how it could read. */
export const Change = ({ before, after, why }: { before: string; after: string; why?: string }) => (
  <li className="rounded-xl border border-line p-4"><p className="text-muted line-through decoration-danger/60">{before}</p><p className="mt-1.5 font-medium">{after}</p>{why && <p className="mt-1.5 text-sm text-muted">{why}</p>}</li>
);
export const Todo = ({ items }: { items: { title: string; how: string }[] }) => <ol className="space-y-5">{items.map((s, i) => <li key={s.title} className="flex gap-4"><span aria-hidden className="num grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft font-semibold text-brand-strong">{i + 1}</span><span><span className="font-semibold">{s.title}</span><span className="mt-0.5 block text-muted">{s.how}</span></span></li>)}</ol>;
