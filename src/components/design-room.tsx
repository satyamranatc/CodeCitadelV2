"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type UIEvent } from "react";
import { toast } from "sonner";
import { compare, PARTS, PASS, PERFECT, type Issue, type Part } from "@/lib/design/compare";
import type { Slip } from "@/lib/design/css-help";
import { findSlips, measure, PHONE } from "@/lib/design/measure";
import { BASE, coloursOf, givenCss, onlyCss, sheetOf, starterOf, type Task } from "@/lib/design/tasks";
import type { DesignReview } from "@/lib/types";
import { checkDesign, explainDesign, saveDesign } from "@/server/actions/design";
import { CodeLookButton } from "./code-look-button";
import { FocusButton } from "./focus";
import { SandboxEditor } from "./sandbox-editor";
import { Outline, Page, Stage, type Zoom } from "./design-stage";
import { ArrowRight, Check, CloudOff, Sparkle, X } from "./icons";
import { ActionButton } from "./client";
import { useStudyTime } from "./study-time";
import { Button, cx, LinkButton, Ring } from "./ui";

interface Saved { html: string; css: string; best: number; solved: boolean; review: DesignReview | null }
interface Result { points: number; parts: { part: Part; got: number; of: number }[]; issues: Issue[]; solved: boolean; isNew: boolean; best: number; next: { id: string; title: string } | null }
type Tab = "html" | "css" | "result";
/** A wide screen shows the goal and the output together. A phone shows one at a time. */
type View = "goal" | "yours" | "slide" | "overlap";
const LEVEL = ["", "Easy", "Medium", "Hard"], TOLD = ["Keep going", "Getting closer", "Nearly there", "Solved", "Pixel perfect"];
const told = (p: number) => TOLD[p >= PERFECT ? 4 : p >= PASS ? 3 : p >= 6 ? 2 : p >= 3 ? 1 : 0]!;
const Pills = <T extends string>({ label, items, value, onChange, className }: { label: string; items: (readonly [T, string])[]; value: T; onChange: (v: T) => void; className?: string }) => <div role="group" aria-label={label} className={cx("flex rounded-xl bg-sunken p-1", className)}>{items.map(([k, name]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)} className={cx("min-h-9 flex-1 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors", k === value ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>{name}</button>)}</div>;

/** Says what something on the design is made of: the size, the letters, the colours and the space inside. */
function factsOf(el: Element) {
  const s = el.ownerDocument.defaultView!.getComputedStyle(el), r = el.getBoundingClientRect(), hex = (c: string) => { const m = /^rgba?\(([\d.]+), ?([\d.]+), ?([\d.]+)(?:, ?([\d.]+))?\)/.exec(c); return !m || m[4] === "0" ? "" : `#${[m[1], m[2], m[3]].map((n) => Math.round(Number(n)).toString(16).padStart(2, "0")).join("")}`; };
  const box = (k: "padding" | "margin") => { const l = (["Top", "Right", "Bottom", "Left"] as const).map((x) => Math.round(parseFloat(s[`${k}${x}`]))); return l.every((n) => n === 0) ? "" : l.every((n) => n === l[0]) ? `${l[0]}px` : l[0] === l[2] && l[1] === l[3] ? `${l[0]}px ${l[1]}px` : l.map((n) => `${n}px`).join(" "); };
  const words = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) || /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName), bg = hex(s.backgroundColor);
  const rows: [string, string][] = [["Size", `${Math.round(r.width)} × ${Math.round(r.height)}`], ["From left", `${Math.round(r.left)}px`], ["From top", `${Math.round(r.top)}px`]];
  if (words) rows.push(["Letters", `${Math.round(parseFloat(s.fontSize))}px${Number(s.fontWeight) >= 600 ? " bold" : ""}`], ["Colour", hex(s.color)]);
  if (bg) rows.push(["Background", bg]);
  for (const [k, v] of [["Padding", box("padding")], ["Margin", box("margin")], ["Corners", s.borderTopLeftRadius === "0px" ? "" : s.borderTopLeftRadius], ["Gap", /flex|grid/.test(s.display) && s.gap !== "normal" ? s.gap : ""]] as const) if (v) rows.push([k, v]);
  const line = (["Top", "Left"] as const).map((k) => parseFloat(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== "none" ? `${Math.round(parseFloat(s[`border${k}Width`]))}px ${hex(s[`border${k}Color`])}` : "").find(Boolean);
  if (line) rows.push(["Border", line]);
  return { at: { x: r.left, y: r.top, w: r.width, h: r.height }, tag: el.tagName.toLowerCase(), rows };
}
type Facts = ReturnType<typeof factsOf>;

export function DesignRoom({ task: t, saved, hasAi }: { task: Task; saved: Saved | null; hasAi: boolean }) {
  useStudyTime("html");
  const start = useMemo(() => starterOf(t), [t]), htmlOnly = t.group === "html", given = onlyCss(t);
  const [html, setHtml] = useState(saved?.html ?? start.html), [css, setCss] = useState(saved?.css ?? start.css), [shown, setShown] = useState({ html, css });
  const [tab, setTab] = useState<Tab>(given ? "css" : "html"), [phone, setPhone] = useState(false), [view, setView] = useState<View>("goal"), [split, setSplit] = useState(50), [slide, setSlide] = useState(50), [resetKey, setResetKey] = useState(0);
  const [state, setState] = useState<"new" | "saving" | "saved" | "failed">(saved ? "saved" : "new"), [busy, setBusy] = useState(false), [live, setLive] = useState<number | null>(null), [met, setMet] = useState<boolean[]>([]);
  const [result, setResult] = useState<Result | null>(null), [review, setReview] = useState<DesignReview | null>(saved?.review ?? null), [reading, setReading] = useState(false), [spot, setSpot] = useState<Issue | null>(null), [facts, setFacts] = useState<(Facts & { on: "goal" | "yours" }) | null>(null), [zoom, setZoom] = useState<Zoom>("wide"), [scale, setScale] = useState(1), [done, setDone] = useState(saved?.solved ?? false), [slips, setSlips] = useState<Slip[]>([]);
  const now = useRef({ html, css, dirty: false, timer: undefined as ReturnType<typeof setTimeout> | undefined }), [tall, setTall] = useState({ want: t.height, got: t.height });
  const width = phone ? PHONE : t.width, sheet = sheetOf(t, shown.css), want = sheetOf(t, t.css), together = view === "goal" || view === "yours";
  const goalBox = useRef<HTMLDivElement>(null), yoursBox = useRef<HTMLDivElement>(null);

  const save = useCallback(async () => {
    const n = now.current; if (!n.dirty) return;
    n.dirty = false; setState("saving");
    const r = await saveDesign({ task: t.id, html: n.html, css: n.css }).catch(() => ({ ok: false as const, message: "" }));
    if (!r.ok) { n.dirty = true; if (r.message) toast.error(r.message); }
    setState(r.ok ? (n.dirty ? "saving" : "saved") : "failed");
  }, [t.id]);
  const write = (k: "html" | "css", v: string) => {
    const n = now.current; n[k] = v; n.dirty = true; (k === "html" ? setHtml : setCss)(v); setSpot(null);
    clearTimeout(n.timer); n.timer = setTimeout(() => void save(), 2500);
  };
  useEffect(() => { const id = setTimeout(() => setShown({ html, css }), 250); return () => clearTimeout(id); }, [html, css]);
  // The number at the top moves while you work. It is worked out here; only Submit sends anything.
  useEffect(() => {
    let off = false;
    const id = setTimeout(() => { if (shown.html !== start.html || shown.css !== start.css) void measure(t, shown.html, shown.css).then((m) => { if (off) return; setMet(m.must.map((x) => x.ok)); setLive(compare(t.group, m.views, m.must, m.start).points); }, () => {}); }, 450);
    return () => { off = true; clearTimeout(id); };
  }, [shown, t, start]);
  // Slips wait until the typing stops, so a line that is half written isn’t called wrong.
  useEffect(() => { const id = setTimeout(() => setSlips(findSlips(t, html, css)), slips.length ? 300 : 1300); return () => clearTimeout(id); }, [t, html, css, slips.length]);
  useEffect(() => {
    const leave = () => { if (document.visibilityState === "hidden") void save(); };
    const n = now.current; document.addEventListener("visibilitychange", leave);
    return () => { document.removeEventListener("visibilitychange", leave); clearTimeout(n.timer); void save(); };
  }, [save]);

  async function check() {
    const n = now.current; clearTimeout(n.timer); setBusy(true); setSpot(null);
    try {
      const m = await measure(t, n.html, n.css), own = compare(t.group, m.views, m.must, m.start);
      setSlips(findSlips(t, n.html, n.css));
      const r = await checkDesign({ task: t.id, html: n.html, css: n.css, parts: own.parts.map(({ part, got }) => ({ part, got })), found: own.issues.map((i) => i.text.slice(0, 200)) });
      if (!r.ok) return void toast.error(r.message);
      n.dirty = false; setState("saved"); setResult({ ...r.data!, issues: own.issues }); setLive(r.data!.points); setReview(null); setTab("result"); if (r.data!.solved) setDone(true);
      if (hasAi) { setReading(true); const a = await explainDesign({ task: t.id }).catch(() => null); if (a?.ok && a.data) setReview(a.data); setReading(false); }
    } catch { toast.error("The page couldn’t be checked. Try once more."); }
    finally { setBusy(false); }
  }
  const point = (e: PointerEvent<HTMLDivElement>, on: "goal" | "yours") => {
    const b = e.currentTarget.getBoundingClientRect(), doc = e.currentTarget.parentElement?.querySelector("iframe")?.contentDocument, el = doc?.elementFromPoint(((e.clientX - b.left) / b.width) * width, ((e.clientY - b.top) / b.height) * (on === "goal" ? tall.want : tall.got));
    if (el && el !== doc!.documentElement) setFacts({ ...factsOf(el), on });
  };
  const look = (i: Issue) => { setSpot(i); setView(i.at ? "goal" : "yours"); setFacts(null); if (t.phone) setPhone(Boolean(i.phone)); };
  const turn = (v: View) => { setView(v); setSpot(null); setFacts(null); };
  /** Scrolling one page moves the other, so the same part of both is in view. */
  const follow = (e: UIEvent<HTMLDivElement>) => { const other = e.currentTarget === goalBox.current ? yoursBox.current : goalBox.current; if (other && e.currentTarget.matches(":hover")) { other.scrollTop = e.currentTarget.scrollTop; other.scrollLeft = e.currentTarget.scrollLeft; } };
  const startAgain = async () => { write("html", start.html); write("css", start.css); setResetKey((k) => k + 1); setResult(null); setLive(null); setMet([]); setTab(given ? "css" : "html"); return { ok: true as const, message: "Back to the start" }; };
  const copy = (text: string) => void navigator.clipboard.writeText(text).then(() => toast.success(`${text} copied`), () => toast.error("Couldn’t copy. Select it by hand."));
  const onWant = useCallback((h: number) => setTall((x) => (x.want === h ? x : { ...x, want: h })), []), onGot = useCallback((h: number) => setTall((x) => (x.got === h ? x : { ...x, got: h })), []);
  const both = Math.max(tall.want, tall.got), wrong = spot && Boolean(spot.phone) === phone, match = live === null ? null : Math.round(live * 10);
  const paneHead = "flex min-h-11 shrink-0 items-center gap-3 border-b border-line px-4", canvas = "min-h-0 flex-1 overflow-auto overscroll-contain bg-sunken";

  /** Laid over a page: point at anything on it to measure it. */
  const ruler = (on: "goal" | "yours") => <div className="absolute inset-0 cursor-crosshair touch-pan-x touch-pan-y" onPointerMove={(e) => e.pointerType === "mouse" && point(e, on)} onPointerDown={(e) => point(e, on)} onPointerLeave={(e) => e.pointerType === "mouse" && setFacts(null)} />;
  const goal = (
    <section aria-label="The goal" className={cx("flex min-h-0 flex-1 flex-col", view !== "goal" && "max-lg:hidden")}>
      <header className={cx(paneHead, "max-lg:hidden")}><h2 className="text-sm">Goal</h2><p className="truncate text-sm text-muted">Point at anything to measure it</p><p className="num ml-auto shrink-0 text-sm text-muted">{width} × {tall.want} px</p></header>
      <div ref={goalBox} onScroll={follow} className={canvas}><Stage zoom={zoom} onScale={setScale} width={width} height={tall.want}><Page html={t.html} css={want} width={width} height={t.height} title="The goal" onSize={onWant} />
        {ruler("goal")}{facts?.on === "goal" && <Outline at={facts.at} label={facts.tag} />}{!facts && wrong && spot.at && <Outline at={spot.at} label="Look here" show />}</Stage></div>
    </section>
  );
  // Below both pages, so the two are always drawn at the same size.
  const measured = (
      <div className="flex min-h-13 shrink-0 items-center overflow-x-auto border-t border-line px-4 [scrollbar-width:none]">{facts ? <dl className="flex gap-x-4 text-sm whitespace-nowrap"><div className="font-medium text-brand-strong">{facts.on === "goal" ? "Goal" : "Yours"}</div>{facts.rows.map(([k, v]) => <div key={k} className="flex gap-1.5"><dt className="text-muted">{k}</dt><dd className="num font-medium">{v}</dd></div>)}</dl>
        : <ul aria-label="Colours in this design. Press one to copy it." className="flex gap-1.5">{coloursOf(t.css).map((c) => <li key={c}><button type="button" title="Copy" onClick={() => copy(c)} className="num flex min-h-9 items-center gap-2 rounded-lg border border-line px-2 font-mono text-[0.8125rem] transition-colors hover:border-brand"><span aria-hidden className="size-4 rounded border border-black/10" style={{ background: c }} />{c}</button></li>)}</ul>}</div>
  );
  const yours = (
    <section aria-label="Your output" className={cx("flex min-h-0 flex-1 flex-col lg:border-t lg:border-line", view !== "yours" && "max-lg:hidden")}>
      <header className={cx(paneHead, "max-lg:hidden")}><h2 className="text-sm">Your output</h2><p className="truncate text-sm text-muted">Changes as you type</p><p className="num ml-auto shrink-0 text-sm text-muted">{width} × {tall.got} px</p></header>
      <div ref={yoursBox} onScroll={follow} className={canvas}><Stage zoom={zoom} onScale={setScale} width={width} height={tall.got}><Page html={shown.html} css={sheet} width={width} height={t.height} title="Your output" onSize={onGot} />{ruler("yours")}{facts?.on === "yours" && <Outline at={facts.at} label={facts.tag} />}{!facts && wrong && spot.mine && <Outline at={spot.mine} label="Yours" show />}</Stage></div>
    </section>
  );
  const overlay = (
    <section aria-label="Compare" className="flex min-h-0 flex-1 flex-col">
      <div className={canvas}><Stage zoom={zoom} onScale={setScale} width={width} height={both}><Page html={t.html} css={want} width={width} height={t.height} title="The goal" onSize={onWant} />
        <div className="absolute inset-0" style={view === "slide" ? { clipPath: `inset(0 0 0 ${slide}%)` } : { mixBlendMode: "difference" }}><Page html={shown.html} css={sheet} width={width} height={t.height} title="Your output on top" onSize={onGot} /></div>
        {view === "slide" && <span aria-hidden className="absolute inset-y-0 bg-[#ec4899]" style={{ left: `${slide}%`, width: "calc(var(--px) * 2)" }} />}</Stage></div>
      <div className="flex min-h-13 shrink-0 items-center border-t border-line px-4 text-sm">{view === "slide" ? <label className="flex flex-1 items-center gap-3 text-muted">Goal<input type="range" aria-label="How much of the goal to show" min={0} max={100} value={slide} onChange={(e) => setSlide(Number(e.target.value))} className="min-h-9 flex-1 accent-(--brand)" />Yours</label> : <p className="text-muted">Black means it matches. Any other colour is a difference.</p>}</div>
    </section>
  );
  return (
    <div data-workspace className="flex flex-col lg:h-[calc(100dvh-2rem-var(--strip,0rem))] lg:min-h-[34rem]" onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !busy) { e.preventDefault(); void check(); } }}>
      <div className="mb-3 flex items-center gap-3">
        <div className="min-w-0 flex-1"><h1 className="truncate text-xl">{t.title}</h1><p className="flex items-center gap-1.5 text-sm text-muted" aria-live="polite"><span>{LEVEL[t.level]}</span><span aria-hidden>·</span>{state === "saved" ? <><Check className="size-4 text-brand" aria-hidden />Saved</> : state === "saving" ? "Saving" : state === "failed" ? <><CloudOff className="size-4 text-danger" aria-hidden />Not saved yet</> : "Saves by itself"}</p></div>
        {match !== null && <p className="flex items-center gap-2"><Ring key="live" value={match} className="size-12"><span className="num text-sm font-semibold">{match}</span></Ring><span className="text-sm text-muted max-sm:sr-only">% match</span></p>}
        <FocusButton />
        <Button onClick={() => void check()} disabled={busy} title="Command or Ctrl and Enter" className="min-w-28">{busy ? "Checking" : "Submit"}</Button>
      </div>
      <p className="mb-3 max-w-[110ch]">{t.ask}{t.step && <span className="mt-1.5 block text-muted"><span className="font-medium text-brand-strong">How.</span> {t.tip}</span>}</p>
      <ul aria-label="What your code needs" className="mb-3 flex flex-wrap gap-2">{t.must.map((m, i) => <li key={m.say} className={cx("flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors", met[i] ? "border-transparent bg-brand-soft font-medium text-brand-strong" : "border-line bg-surface text-muted")}>{met[i] ? <Check aria-label="Done" className="size-4" /> : <span aria-hidden className="size-2 rounded-full border border-line-strong" />}{m.say}</li>)}</ul>
      <div style={{ "--split": `${split}%` } as CSSProperties} className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row lg:gap-0">
        {/* On a phone the pages stay above the code, so both are in view while writing. */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface max-lg:h-[38dvh] max-lg:min-h-64 lg:order-3 lg:min-w-0 lg:flex-1">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line p-2">
            <Pills label="Show" className="max-sm:flex-1 lg:hidden" value={view} items={[["goal", "Goal"], ["yours", "Output"], ["slide", "Slide"], ["overlap", "Overlap"]]} onChange={turn} />
            <Pills label="Compare" className="max-lg:hidden" value={together ? "goal" : view} items={[["goal", "Both"], ["slide", "Slide"], ["overlap", "Overlap"]]} onChange={turn} />
            <div className="flex items-center gap-2 lg:ml-auto"><span className="num text-sm text-muted max-sm:sr-only">{scale > 0.995 ? "1 px is 1 px" : `Drawn at ${Math.round(scale * 100)}%`}</span><Pills label="Zoom" value={zoom === "all" || scale < 0.995 ? "all" : "real"} items={[["real", "Real size"], ["all", "See all"]]} onChange={(z) => { setZoom(z); setFacts(null); }} /></div>
            {t.phone && <Pills label="Width" value={phone ? "phone" : "wide"} items={[["wide", "Wide"], ["phone", "Phone"]]} onChange={(v) => { setPhone(v === "phone"); setFacts(null); setSpot(null); }} />}
          </div>
          {together ? <>{goal}{yours}{measured}</> : overlay}
        </div>
        <div role="separator" aria-label="Width of the code" aria-orientation="vertical" aria-valuenow={Math.round(split)} aria-valuemin={30} aria-valuemax={70} tabIndex={0} className="group order-2 hidden w-4 shrink-0 cursor-col-resize touch-none place-items-center outline-none lg:grid"
          onKeyDown={(e) => { const by = { ArrowLeft: -2, ArrowRight: 2 }[e.key]; if (by) { e.preventDefault(); setSplit((x) => Math.min(70, Math.max(30, x + by))); } }}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const b = e.currentTarget.parentElement!.getBoundingClientRect(); setSplit(Math.min(70, Math.max(30, ((e.clientX - b.left) / b.width) * 100))); }} onDoubleClick={() => setSplit(50)}><span className="h-12 w-1 rounded-full bg-line-strong transition-colors group-hover:bg-brand group-focus-visible:bg-brand" /></div>
        <div className={cx("flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:order-1 lg:w-(--split) lg:shrink-0", tab !== "result" && "max-lg:h-[48dvh] max-lg:min-h-80")}>
          <div className="flex shrink-0 items-center border-b border-line pr-2">{([["html", htmlOnly ? "index.html" : "Code"], ["result", "Result"]] as [Tab, string][]).map(([k, name]) => { const on = k === "result" ? tab === "result" : tab !== "result"; return <button key={k} type="button" aria-pressed={on} onClick={() => setTab(k)} className={cx("min-h-12 border-b-2 px-4 font-medium transition-colors max-sm:px-3", on ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink")}>{name}</button>; })}
            <CodeLookButton className="ml-auto" /><ActionButton variant="quiet" size="sm" action={startAgain} confirm={{ title: "Start again?", body: "Your code for this design goes back to how it was when you first opened it. Your best score stays.", cta: "Start again" }}>Reset</ActionButton></div>
          <div className={cx("min-h-0 flex-1", tab === "result" && "hidden")}>
            <SandboxEditor
              lang="html"
              label="HTML and CSS editor"
              resetKey={resetKey}
              files={htmlOnly ? [{ name: "index.html", content: html }] : given ? [{ name: "styles.css", content: css }, { name: "index.html", content: html }] : [{ name: "index.html", content: html }, { name: "styles.css", content: css }]}
              onChange={(files) => {
                const nextHtml = files.find((f) => f.name === "index.html")?.content;
                const nextCss = files.find((f) => f.name === "styles.css")?.content;
                if (typeof nextHtml === "string" && nextHtml !== now.current.html) write("html", nextHtml);
                if (!htmlOnly && typeof nextCss === "string" && nextCss !== now.current.css) write("css", nextCss);
              }}
            />
          </div>
          {tab !== "result" && slips[0] && <div role="status" className="flex shrink-0 items-start gap-2.5 border-t border-line bg-warn-soft px-4 py-2.5 text-sm"><span className="num shrink-0 font-medium text-warn">styles.css, line {slips[0].line}</span><span className="min-w-0 flex-1 break-words">{slips[0].text}</span>{slips.length > 1 && <button type="button" onClick={() => setTab("result")} className="shrink-0 font-medium text-brand-strong underline">{slips.length - 1} more</button>}</div>}
          {tab === "result" && <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6" aria-live="polite">{slips.length > 0 && <Slips slips={slips} />}{result ? <Found r={result} review={review} reading={reading} spot={spot} look={look} /> : <Before t={t} review={review} best={saved?.best ?? 0} />}{done && <Answer t={t} />}</div>}
        </div>
      </div>
    </div>
  );
}

/** A browser skips a line it can't read and says nothing. This says which line, and why. */
const Slips = ({ slips }: { slips: Slip[] }) => (
  <section className="mb-6 rounded-xl bg-warn-soft p-4"><h3 className="text-base">The browser is skipping {slips.length === 1 ? "a line" : "some lines"} of your CSS</h3>
    <ul className="mt-2 space-y-1.5">{slips.slice(0, 6).map((s, i) => <li key={i} className="flex gap-3"><span className="num shrink-0 font-medium text-warn">Line {s.line}</span><span className="min-w-0 break-words">{s.text}</span></li>)}</ul></section>
);
const Before = ({ t, review, best }: { t: Task; review: DesignReview | null; best: number }) => (
  <div className="space-y-6">
    {best > 0 && <p>Your best so far is <strong className="num">{best} of 10</strong>. Press Submit to see the differences again.</p>}
    {review && <Advice review={review} />}
    <div><h2 className="text-lg">What is checked</h2><ul className="mt-2.5 space-y-2">{t.must.map((m) => <li key={m.say} className="flex gap-2.5"><span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" />{m.say}</li>)}<li className="flex gap-2.5"><span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" />Places, sizes, colours and letters match the design{t.phone && ", on a wide screen and on a phone"}</li></ul></div>
    <p className="rounded-xl bg-brand-soft p-4"><span className="font-medium text-brand-strong">Tip.</span> {t.tip}</p>
    <details className="rounded-xl border border-line p-4"><summary className="flex items-center justify-between gap-3 font-medium">CSS that’s already set for you</summary><pre className="mt-3 overflow-x-auto font-mono text-sm">{BASE}{givenCss(t) && `\n\n${givenCss(t)}`}</pre></details>
    <p className="text-sm text-muted">{PASS} of 10 solves it. {PERFECT} or more is pixel perfect.</p>
  </div>
);
const Advice = ({ review }: { review: DesignReview }) => (
  <section className="space-y-3"><h3 className="flex items-center gap-2 text-base"><Sparkle aria-hidden className="size-5 text-brand" />What the AI teacher says</h3>
    {review.good.length > 0 && <ul className="space-y-1.5">{review.good.map((g) => <li key={g} className="flex gap-2.5"><Check aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />{g}</li>)}</ul>}
    {review.fix && <p className="rounded-xl bg-warn-soft p-4"><span className="block font-medium text-warn">{review.fix.file === "html" ? "index.html" : "styles.css"}{review.fix.line && `, line ${review.fix.line}`}</span>{review.fix.text}</p>}
    {review.next && <p className="text-muted">Next: {review.next}</p>}</section>
);
function Found({ r, review, reading, spot, look }: { r: Result; review: DesignReview | null; reading: boolean; spot: Issue | null; look: (i: Issue) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-5"><Ring key={`${r.points}`} value={r.points * 10} className="size-24"><strong className="num block text-2xl leading-none font-semibold">{r.points}</strong><span className="text-sm text-muted">of 10</span></Ring><div><h2 className="text-2xl">{told(r.points)}</h2><p className="text-muted">{r.isNew ? "One more point on the leaderboard." : r.solved ? (r.points >= PERFECT ? "You can’t tell them apart." : "Solved. Can you reach 9.5?") : `${PASS} points solve it. ${r.best > r.points ? `Your best is ${r.best}.` : ""}`}</p></div></div>
      {r.solved && r.next && <LinkButton href={`/design/${r.next.id}`}>Next: {r.next.title}<ArrowRight aria-hidden /></LinkButton>}
      <ul className="space-y-3">{r.parts.map((p) => <li key={p.part}><span className="mb-1 flex justify-between gap-3"><span>{PARTS[p.part]}</span><span className="num text-muted"><span className="font-semibold text-ink">{Math.round(p.got * 10) / 10}</span> of {p.of}</span></span><span className="block h-2 overflow-hidden rounded-full bg-sunken"><span className="grow-x block h-full rounded-full bg-brand" style={{ width: `${(p.got / p.of) * 100}%` }} /></span></li>)}</ul>
      {r.issues.length > 0 && <section><h3 className="text-base">What’s different</h3><p className="text-sm text-muted">Press one to see it on both pages.</p><ul className="mt-2.5 space-y-1.5">{r.issues.map((i, n) => <li key={n}>{i.at || i.mine ? <button type="button" onClick={() => look(i)} aria-pressed={spot === i} className={cx("flex min-h-11 w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors", spot === i ? "border-brand bg-brand-soft" : "border-line hover:border-brand-mid")}><X aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" /><span className="min-w-0 break-words">{i.text}{i.phone && <span className="text-muted"> (on a phone)</span>}</span></button> : <p className="flex items-start gap-2.5 rounded-xl bg-sunken px-3.5 py-2.5"><X aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />{i.text}</p>}</li>)}</ul></section>}
      {reading ? <p className="rounded-xl bg-sunken p-4 text-muted" role="status">The AI teacher is reading your code</p> : review && <Advice review={review} />}
    </div>
  );
}
const Answer = ({ t }: { t: Task }) => <details className="mt-6 rounded-xl border border-line p-4"><summary className="flex items-center justify-between gap-3 font-medium">See one way to build it</summary><p className="mt-2 text-sm text-muted">Yours can be different and still be right.</p><h4 className="mt-3 text-sm">index.html</h4><pre className="mt-1 overflow-x-auto rounded-lg bg-sunken p-3 font-mono text-sm">{t.html}</pre><h4 className="mt-3 text-sm">styles.css</h4><pre className="mt-1 overflow-x-auto rounded-lg bg-sunken p-3 font-mono text-sm">{t.css}</pre></details>;

/** For teachers: the design beside a student's page. */
export function StudentDesign({ task: t, html, css }: { task: Task; html: string; css: string }) {
  const [phone, setPhone] = useState(false), [tall, setTall] = useState({ want: t.height, got: t.height }), width = phone ? PHONE : t.width;
  const onWant = useCallback((h: number) => setTall((x) => (x.want === h ? x : { ...x, want: h })), []), onGot = useCallback((h: number) => setTall((x) => (x.got === h ? x : { ...x, got: h })), []);
  return <>{t.phone && <Pills label="Width" className="mb-3 w-fit" value={phone ? "phone" : "wide"} items={[["wide", "Wide"], ["phone", "Phone"]]} onChange={(v) => setPhone(v === "phone")} />}<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">{([["The design", t.html, sheetOf(t, t.css), tall.want, onWant], ["The student’s page", html, sheetOf(t, css), tall.got, onGot]] as const).map(([name, h, c, high, on]) => <section key={name} className="overflow-hidden rounded-2xl border border-line bg-surface"><h3 className="px-4 py-3 text-base">{name}</h3><div className="border-t border-line bg-sunken"><Stage width={width} height={high}><Page html={h} css={c} width={width} height={t.height} title={name} onSize={on} /></Stage></div></section>)}</div></>;
}
