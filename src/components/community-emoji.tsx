"use client";
import { useEffect, useRef, useState } from "react";
import { CLASSIC_EMOJI_GROUPS, CUSTOM_EMOJI_GROUPS, CUSTOM_EMOJIS, customEmojiOf, cutEmojis, ownEmojiFor, type CustomEmojiDef } from "@/lib/community-emojis";
import { CUSTOM_REACTION_EMOJI, REACTIONS, type Reaction } from "@/lib/comments";
import { AethriaBody } from "./aethria-mascot";
import { CODE_LOGOS, type CodeLogo } from "./code-logos";
import { OwnEmojiArt } from "./emoji-art";
import { Search, Smile } from "./icons";
import { RoadArt } from "./roadmap-art";
import { cx, Logo } from "./ui";

const CODE_BY_NAME = new Map<string, CodeLogo>(CODE_LOGOS.map((l) => [l.name, l]));

/** Compact square brand emblem matching CodeCitadel's floating language cubes, legible even at 20px inline. */
function TechBadgeSvg({ logo }: { logo: CodeLogo }) {
  const len = logo.label?.length ?? 0;
  const size = logo.corner ? 46 : len > 3 ? 31 : len > 2 ? 38 : 52;
  return (
    <svg viewBox="0 0 100 100" className="size-full overflow-hidden rounded-[22%]" aria-hidden>
      <rect width="100" height="100" rx="22" fill={logo.bg} />
      {logo.glyph === "atom" ? (
        <g fill="none" stroke={logo.fg} strokeWidth="5.5">
          {[0, 60, -60].map((a) => <ellipse key={a} cx="50" cy="50" rx="36" ry="13.5" transform={`rotate(${a} 50 50)`} />)}
          <circle cx="50" cy="50" r="7.5" fill={logo.fg} stroke="none" />
        </g>
      ) : logo.glyph === "branch" ? (
        <g fill={logo.fg} stroke={logo.fg} strokeWidth="8" strokeLinecap="round">
          <path d="M34 22V78M34 60Q34 40 66 36" fill="none" />
          <circle cx="34" cy="22" r="10" /><circle cx="34" cy="78" r="10" /><circle cx="66" cy="36" r="10" />
        </g>
      ) : (
        <text
          x={logo.corner ? 88 : 50}
          y={logo.corner ? 88 : 54}
          fill={logo.fg}
          fontSize={size}
          fontWeight="800"
          fontFamily="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Arial, sans-serif"
          textAnchor={logo.corner ? "end" : "middle"}
          dominantBaseline={logo.corner ? "alphabetic" : "central"}
        >
          {logo.label}
        </text>
      )}
    </svg>
  );
}

/** Renders one of CodeCitadel's custom logo/mascot emojis inline or inside a picker/reaction tray. */
export function CustomEmoji({ code, className = "size-5" }: { code: string; className?: string }) {
  const def = customEmojiOf(code);
  if (!def) return null;
  const render = (d: CustomEmojiDef) => {
    if (d.spec.kind === "brand") return <Logo className="size-full" />;
    if (d.spec.kind === "aethria") return <AethriaBody mood={d.spec.mood} />;
    if (d.spec.kind === "code") {
      const logo = CODE_BY_NAME.get(d.spec.logoName);
      return logo ? <TechBadgeSvg logo={logo} /> : null;
    }
    if (d.spec.kind === "own") return <OwnEmojiArt name={d.spec.art} />;
    return <RoadArt name={d.spec.art} className="size-full" />;
  };
  return (
    <span
      role="img"
      data-emoji
      aria-label={def.label}
      title={`${def.label} (:${def.code}:)`}
      className={cx("inline-flex shrink-0 items-center justify-center align-[-0.24em] select-none", className)}
    >
      {render(def)}
    </span>
  );
}

/** Words with our own emojis in them, whether they were typed as `:rocket:` or as the system's rocket. One we don't have stays as it is. */
export const Emojis = ({ text }: { text: string }) => cutEmojis(text).map((p, i) => (typeof p === "string" ? p : <CustomEmoji key={i} code={p.code} className="size-[1.35em]" />));

/** Everyday emojis we have no drawing for. Picking any other one would show ours anyway. */
const CLASSIC = CLASSIC_EMOJI_GROUPS.map((g) => ({ label: g.label, items: g.items.filter(([em]) => !ownEmojiFor(em)) })).filter((g) => g.items.length > 0);

/** Renders a comment reaction: custom CodeCitadel SVG emblem for our custom reactions, Unicode emoji for classic ones. */
export function ReactionMark({ kind, size = "md" }: { kind: Reaction; size?: "sm" | "md" | "lg" }) {
  const custom = CUSTOM_REACTION_EMOJI[kind];
  if (custom) {
    const dim = size === "lg" ? "size-6" : size === "sm" ? "size-4" : "size-5";
    return <CustomEmoji code={custom} className={cx(dim, "align-middle!")} />;
  }
  const text = size === "lg" ? "text-[1.35rem]" : size === "sm" ? "text-sm" : "text-base";
  return <span aria-hidden className={cx(text, "leading-none")}>{REACTIONS[kind][0]}</span>;
}

/**
 * Community emoji picker featuring CodeCitadel's own logos & mascots right alongside classic Unicode emojis.
 * Supports instant search across both tabs and inserts `:shortcode:` or Unicode text cleanly at the cursor.
 */
export function CommunityEmojiPicker({
  onPick,
  align = "left",
  direction = "down",
  compact = false,
}: {
  onPick: (value: string) => void;
  align?: "left" | "right";
  direction?: "up" | "down";
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"citadel" | "classic">("citadel");
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    // On a phone there may be no room for it below the button, so the page moves up a little.
    root.current?.querySelector("[role=dialog]")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  // "Laugh" or a pasted system emoji finds ours too.
  const known = new Set(q ? CLASSIC_EMOJI_GROUPS.flatMap((g) => g.items).flatMap(([em, name]) => (name.toLowerCase().includes(q) ? [ownEmojiFor(em)] : [])).concat(ownEmojiFor(q)) : []);
  const matchedCustom = q
    ? CUSTOM_EMOJIS.filter((e) => e.code.includes(q) || e.label.toLowerCase().includes(q) || known.has(e.code))
    : CUSTOM_EMOJIS;
  const matchedClassic = q
    ? CLASSIC.flatMap((g) => g.items).filter(([em, name]) => name.toLowerCase().includes(q) || em.includes(q))
    : [];

  const choose = (val: string) => {
    onPick(val);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={root} className={cx("inline-flex", align === "right" || compact ? "relative" : "sm:relative")}>
      {compact ? (
        <button
          type="button"
          aria-label="Add emoji or CodeCitadel logo"
          title="Emojis & CodeCitadel logos"
          aria-expanded={open}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((v) => !v)}
          className={cx(
            "tap grid size-9 shrink-0 place-items-center rounded-xl transition-colors",
            open ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken hover:text-ink",
          )}
        >
          <Smile className="size-4.5" aria-hidden />
        </button>
      ) : (
        <button
          type="button"
          aria-expanded={open}
          title="Insert CodeCitadel logos & emojis"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((v) => !v)}
          className={cx(
            "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors sm:min-h-9",
            open ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-ink hover:border-brand-mid hover:bg-brand-soft hover:text-brand-strong",
          )}
        >
          <Smile className="size-4" aria-hidden />
          <span>Emojis</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Emoji and logo library"
          className={cx(
            "absolute z-40 scroll-mt-20 scroll-mb-24 w-[min(21rem,calc(100vw-2rem))] max-sm:inset-x-0! max-sm:mx-auto animate-[pop_150ms_ease-out] overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_18px_42px_-12px_rgb(15_23_42/0.35)]",
            align === "right" ? "right-0" : "left-0",
            direction === "up" ? "bottom-full mb-2" : "top-full mt-2",
          )}
        >
          {/* Tabs + Search */}
          <div className="border-b border-line bg-sunken/50 p-2">
            <div className="mb-2 flex gap-1 rounded-xl bg-sunken p-0.5">
              <button
                type="button"
                onClick={() => setTab("citadel")}
                className={cx(
                  "flex flex-1 items-center justify-center gap-1.5 min-h-10 rounded-lg py-1.5 text-sm font-semibold transition-colors",
                  tab === "citadel" ? "bg-surface text-brand-strong shadow-2xs" : "text-muted hover:text-ink",
                )}
              >
                <Logo className="size-4" />
                <span>CodeCitadel</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("classic")}
                className={cx(
                  "flex flex-1 items-center justify-center gap-1.5 min-h-10 rounded-lg py-1.5 text-sm font-semibold transition-colors",
                  tab === "classic" ? "bg-surface text-brand-strong shadow-2xs" : "text-muted hover:text-ink",
                )}
              >
                <span aria-hidden>👀</span>
                <span>Classic</span>
              </button>
            </div>
            <label className="relative block">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search, like fire or python"
                aria-label="Search logos or emojis"
                className="field min-h-10! py-1.5! pr-2.5! pl-9!"
              />
            </label>
          </div>

          {/* Grid body */}
          <div className="max-h-64 space-y-3 overflow-y-auto p-2.5">
            {q ? (
              <>
                {matchedCustom.length > 0 && (
                  <div>
                    <p className="mb-1.5 px-1 text-sm font-medium text-muted">CodeCitadel</p>
                    <div className="grid grid-cols-6 gap-1">
                      {matchedCustom.map((e) => (
                        <button
                          key={e.code}
                          type="button"
                          title={`${e.label} (:${e.code}:)`}
                          aria-label={e.label}
                          onClick={() => choose(`:${e.code}:`)}
                          className="grid size-11 place-items-center rounded-xl transition-[background-color,scale] hover:scale-110 hover:bg-brand-soft/70 active:scale-95"
                        >
                          <CustomEmoji code={e.code} className="size-7 align-middle!" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {matchedClassic.length > 0 && (
                  <div>
                    <p className="mb-1.5 px-1 text-sm font-medium text-muted">Classic</p>
                    <div className="grid grid-cols-6 gap-1">
                      {matchedClassic.map(([em, name]) => (
                        <button
                          key={em}
                          type="button"
                          title={name}
                          aria-label={name}
                          onClick={() => choose(em)}
                          className="grid size-11 place-items-center rounded-xl text-xl leading-none transition-[background-color,scale] hover:scale-115 hover:bg-sunken active:scale-95"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {matchedCustom.length === 0 && matchedClassic.length === 0 && (
                  <p className="py-6 text-center text-sm text-muted">Nothing found. Try another word.</p>
                )}
              </>
            ) : tab === "citadel" ? (
              CUSTOM_EMOJI_GROUPS.map((g) => (
                <div key={g.id}>
                  <p className="mb-1.5 px-1 text-sm font-medium text-muted">{g.label}</p>
                  <div className="grid grid-cols-6 gap-1">
                    {CUSTOM_EMOJIS.filter((e) => e.group === g.id).map((e) => (
                      <button
                        key={e.code}
                        type="button"
                        title={`${e.label} (:${e.code}:)`}
                        aria-label={e.label}
                        onClick={() => choose(`:${e.code}:`)}
                        className="grid size-11 place-items-center rounded-xl transition-[background-color,scale] hover:scale-110 hover:bg-brand-soft/70 active:scale-95"
                      >
                        <CustomEmoji code={e.code} className="size-7 align-middle!" />
                      </button>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              CLASSIC.map((g) => (
                <div key={g.label}>
                  <p className="mb-1.5 px-1 text-sm font-medium text-muted">{g.label}</p>
                  <div className="grid grid-cols-6 gap-1">
                    {g.items.map(([em, name]) => (
                      <button
                        key={em}
                        type="button"
                        title={name}
                        aria-label={name}
                        onClick={() => choose(em)}
                        className="grid size-11 place-items-center rounded-xl text-xl leading-none transition-[background-color,scale] hover:scale-115 hover:bg-sunken active:scale-95"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
