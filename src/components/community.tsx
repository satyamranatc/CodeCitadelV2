"use client";
/* eslint-disable @next/next/no-img-element -- photos are already small, and private to members, so the public optimiser can't be used */
import { Book, Bookmark, BookOpen, Briefcase, Check, ChevronLeft, ChevronRight, Code2, ExternalLink, Film, Flag, Heart, ImagePlus, Layers, Link2, Marker, Maximize, MessageCircle, MoreHorizontal, Pause, Play, Plus, Repeat, Trash2, Video, X, type Icon } from "./icons";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { shrink, type Photo } from "@/lib/shrink";
import { clock, videoProblem } from "@/lib/video";
import { fmtAgo, fmtDateTime, plural } from "@/lib/format";
import { addName, callsAethria, cutAt, namedIn, type Mention } from "@/lib/mentions";
import { mix } from "@/lib/mix";
import { videoOf } from "@/lib/courses";
import { cleanLink, guessType, LIMIT, linkProblem, needsLink, PICK, PICKS, type PickMeta, type PickType } from "@/lib/picks";
import { DOMAIN_META, extractReflectionBody, type ReflectionMeta } from "@/lib/reflections";
import { inviteFor, kindFor, KINDS, PUBLIC_KINDS, tagsFor } from "@/lib/post-kinds";
import { cutCaption, extractFirstLink, hasFormattingSyntax, MAX_POST_IMAGES, plainWords, safeHttpUrl, tokenizeInline, youtubeId } from "@/lib/post-format";
import type { PostKind, Role, SocialLinks } from "@/lib/types";
import { SOCIAL_ITEMS, SocialIcon } from "./social-links";
import type { FeedPage, Person, PostView, Profile } from "@/server/community";
import { checkOldPosts, clearReports, createPost, deletePost, deleteReply, dropDraftVideo, follow, followList, markSeen, pausePosting, removeMember, report, repost, saveBio, savePicksHeading, savePick, savePost, startVideo, type FollowPerson } from "@/server/actions/community";
import { joinGroup } from "@/server/actions/groups";
import { closeReport } from "@/server/actions/messages";
import { asked } from "./aethria-call";
import { colorOf, Rampart } from "./cover";
import { AethriaBadge } from "./role-badge";
import { CommunityEmojiPicker, CustomEmoji, Emojis } from "./community-emoji";
import { ActionButton, CodeInput, isOldPage, Modal, useAction, useInstant } from "./client";
import Link from "./link";
import { MentionBox } from "./mention-box";
import { useLikeNudge } from "./use-like-nudge";
import { Sparks } from "./sparks";
import { Avatar, Badge, Button, buttonClass, cx, Field, Panel } from "./ui";

export const profileOf = (p: Person) => (p.id ? `/community/people/${p.id}` : "/community");
import { roleLabel } from "@/lib/rbac";
export const RoleMark = ({ p: { role, ai } }: { p: Pick<Person, "role" | "ai"> }) => (ai ? <AethriaBadge size="sm" /> : role === "student" ? null : <Badge tone="brand">{roleLabel(role)}</Badge>);

/** Links (named or bare), #topics, **bold** / *bold*, ==highlight==, and `inline code` render cleanly as pure React nodes (never raw HTML). */
const Named = ({ text, all }: { text: string; all?: Mention[] }) => cutAt(text, all).map((p, i) => (typeof p === "string" ? <Emojis key={i} text={p} /> : <Link key={i} href={p.href} className="name-tag font-medium hover:underline">@{p.name}</Link>));
export function RichInline({ text, mentions }: { text: string; /** Who and what is named in it. */ mentions?: Mention[] }) {
  const tokens = tokenizeInline(text);
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.type === "text") return <Named key={i} text={tok.value} all={mentions} />;
        if (tok.type === "tag") return <Link key={i} href={`/community?tag=${encodeURIComponent(tok.value.slice(1).toLowerCase())}`} className="font-medium text-brand-strong hover:underline">{tok.value}</Link>;
        if (tok.type === "bold") return <strong key={i} className="font-semibold text-ink"><Named text={tok.value} all={mentions} /></strong>;
        if (tok.type === "highlight") return <mark key={i} className="rounded-md bg-amber-200/90 px-1.5 py-0.5 font-semibold text-[#1e1b4b] ring-1 ring-amber-300/70 dark:bg-amber-400/25 dark:text-amber-100 dark:ring-amber-400/35"><Named text={tok.value} all={mentions} /></mark>;
        if (tok.type === "code") return <code key={i} className="rounded bg-sunken px-1.5 py-0.5 font-mono text-[0.9em] text-ink">{tok.value}</code>;
        if (tok.type === "emoji") return <CustomEmoji key={i} code={tok.code} className="mx-0.5 size-[1.35em]" />;
        return <span key={i}><a href={tok.url} target="_blank" rel="noopener noreferrer nofollow ugc" className="font-medium text-brand-strong underline decoration-brand/45 underline-offset-4 hover:decoration-brand break-words"><Emojis text={tok.label} /></a>{tok.tail}</span>;
      })}
    </>
  );
}

export function RichText({ text, mentions, className, lead }: { text: string; mentions?: Mention[]; className?: string; /** Put in front of the first words, on the same line. */ lead?: ReactNode }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className={cx("space-y-3 leading-relaxed", className)}>
      {blocks.map((block, b) => {
        const lines = block.split("\n");
        const isList = lines.length > 1 && lines.every((l) => /^\s*[-•*]\s+/.test(l));
        if (isList) return <div key={b}>{b === 0 && lead}<ul className="list-disc space-y-1 pl-5">{lines.map((l, j) => <li key={j}><RichInline text={l.replace(/^\s*[-•*]\s+/, "")} mentions={mentions} /></li>)}</ul></div>;
        return <p key={b} className="whitespace-pre-wrap break-words">{b === 0 && lead}<RichInline text={block} mentions={mentions} /></p>;
      })}
    </div>
  );
}

/** From the photo CDN in the size this screen needs, or from our own server for photos that haven't moved there. */
const WIDTHS = [320, 480, 720, 1080];
function Picture({ image, alt, sizes, first, className }: { image: NonNullable<PostView["image"]>; alt: string; sizes: string; first?: boolean; className: string }) {
  const at = (w: number) => image.url!.replace("{w}", String(w));
  return <img {...(image.url ? { src: at(720), srcSet: WIDTHS.map((w) => `${at(w)} ${w}w`).join(", "), sizes } : { src: `/api/community/image/${image.id}` })} alt={alt} width={image.width} height={image.height} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} decoding="async" draggable={false} className={className} />;
}

/** A community video. Nothing of it is fetched until somebody presses play. */
function Film90({ image, by, first }: { image: NonNullable<PostView["image"]>; by: string; first?: boolean }) {
  const [on, setOn] = useState(false), [wait, setWait] = useState(false), film = image.video!;
  if (wait) return <button type="button" onClick={() => { setWait(false); setOn(true); }} className="grid size-full place-items-center bg-[#0b1020] p-6 text-center text-white"><span><strong className="block font-semibold">This video isn’t ready yet</strong><span className="mt-1 block text-sm text-white/80">New videos need a minute. Tap to try again.</span></span></button>;
  if (on) return <video src={film.url} poster={`/api/community/image/${image.id}`} controls autoPlay playsInline controlsList="nodownload" onError={() => setWait(true)} aria-label={`Video by ${by}`} className="size-full bg-[#0b1020] object-contain" />;
  return (
    <button type="button" aria-label={`Play the video by ${by}, ${clock(film.seconds)}`} onClick={() => setOn(true)} className="group block size-full bg-[#0b1020]">
      <Picture image={image} alt="" sizes="(min-width: 640px) 576px, 100vw" first={first} className="size-full object-contain" />
      <span aria-hidden className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-[#020617]/70 text-white transition-transform group-hover:scale-105"><Play filled className="size-8" /></span>
      <span aria-hidden className="num absolute right-3 bottom-3 rounded-md bg-[#020617]/75 px-2 py-0.5 text-sm font-medium text-white">{clock(film.seconds)}</span>
    </button>
  );
}

/* ---- Writing a post ---- */

interface Clip { /** Set once it has arrived. */ id: string | null; seconds: number | null; /** For looking at it here. */ url?: string; /** From 0 to 1. */ sent: number }
/** How long a video is, or null when this browser can't play its kind. */
const lengthOf = (url: string) => new Promise<number | null>((ok) => {
  const v = document.createElement("video"), late = setTimeout(() => ok(null), 6000), say = (n: number | null) => { clearTimeout(late); ok(n); };
  v.preload = "metadata"; v.onloadedmetadata = () => say(Number.isFinite(v.duration) ? v.duration : null); v.onerror = () => say(null); v.src = url;
});
/** Sends a file straight to Cloudinary, saying how far it is. */
function send(file: File, to: { url: string; fields: Record<string, string> }, x: XMLHttpRequest, far: (part: number) => void) {
  return new Promise<void>((ok, no) => {
    const form = new FormData(); for (const [k, v] of Object.entries(to.fields)) form.set(k, v); form.set("file", file);
    x.upload.onprogress = (e) => { if (e.lengthComputable) far(e.loaded / e.total); };
    x.onload = () => (x.status < 300 ? ok() : no(new Error(x.status === 400 ? "This kind of video can’t be used. Try an MP4." : "The video couldn’t be sent. Try again."))); x.onerror = () => no(new Error("The video couldn’t be sent. Check your internet and try again."));
    x.open("POST", to.url); x.send(form);
  });
}

/** A post that couldn't be sent because the site was updated while this page was open. It waits here while the page refreshes. */
const UNSENT = "unsent-post";
interface Draft { text: string; mentions?: Mention[]; code: string | null; photos: Photo[]; clip?: Pick<Clip, "id" | "seconds"> | null; tags: string[]; kind: PostKind; group?: string }

/** The small buttons over a post that is being written. */
const TOOL = "inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-ink text-sm font-medium transition-colors hover:border-brand-mid hover:bg-brand-soft hover:text-brand-strong sm:min-h-9";
function Compose({ name, face, role, group, start, lockedKind, canPostPlacement, placementSubjects = [], onPosted }: { name: string; face?: string; role?: Role; group?: string; start?: PostKind; lockedKind?: PostKind; canPostPlacement?: boolean; placementSubjects?: string[]; onPosted: (p: PostView) => void }) {
  const { pending, run } = useAction(), router = useRouter();
  const initialKind: PostKind = lockedKind ?? start ?? "talk";
  const [text, setText] = useState(""), [code, setCode] = useState<string | null>(null), [photos, setPhotos] = useState<Photo[]>([]), [tags, setTags] = useState<string[]>([]), [busy, setBusy] = useState(false), [open, setOpen] = useState(Boolean(start || lockedKind)), [kind, setKind] = useState<PostKind>(initialKind);
  const [company, setCompany] = useState(""), [subject, setSubject] = useState(""), [applyLink, setApplyLink] = useState("");
  const [linkOpen, setLinkOpen] = useState(false), [linkLabel, setLinkLabel] = useState(""), [linkUrl, setLinkUrl] = useState(""), [preview, setPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const names = useRef<Mention[]>([]), [kept, setKept] = useState<Mention[]>([]), picker = useRef<HTMLInputElement>(null), films = useRef<HTMLInputElement>(null), sending = useRef<XMLHttpRequest | null>(null), [clip, setClip] = useState<Clip | null>(null);
  const reset = () => { setText(""); setCode(null); setPhotos([]); forget(); setTags([]); setCompany(""); setSubject(""); setApplyLink(""); setLinkOpen(false); setLinkLabel(""); setLinkUrl(""); setPreview(false); setOpen(Boolean(lockedKind)); setKind(initialKind); };
  function forget() { sending.current?.abort(); sending.current = null; setClip((c) => { if (c?.url) URL.revokeObjectURL(c.url); return null; }); }
  async function film(file?: File) {
    if (!file) return;
    const url = URL.createObjectURL(file), seconds = await lengthOf(url), wrong = videoProblem(file, seconds);
    if (wrong) { URL.revokeObjectURL(url); toast.error(wrong); return; }
    forget(); setPhotos([]); setOpen(true); setClip({ id: null, seconds, url, sent: 0 });
    const x = new XMLHttpRequest(); sending.current = x;
    try {
      const place = await startVideo();
      if (!place.ok || !place.data) throw new Error(place.ok ? "The video couldn’t be sent. Try again." : place.message);
      if (sending.current !== x) return;
      await send(file, place.data, x, (sent) => { if (sending.current === x) setClip((c) => c && { ...c, sent }); });
      if (sending.current === x) setClip((c) => c && { ...c, sent: 1, id: place.data!.id });
    } catch (err) { if (sending.current === x) { forget(); toast.error(isOldPage(err) ? "CodeCitadel was just updated. Refresh this page, then add the video." : err instanceof Error ? err.message : "The video couldn’t be sent. Try again."); } }
  }
  const allowedKinds = canPostPlacement ? KINDS : PUBLIC_KINDS;
  const isPlacement = kind === "placement";
  const toggleTag = (t: string) => setTags((prev) => prev.includes(t) ? prev.filter((x) => x !== t) : prev.length < 10 ? [...prev, t] : prev);
  useEffect(() => {
    let d: (Draft & { photo?: Photo | null }) | null = null;
    try { d = JSON.parse(sessionStorage.getItem(UNSENT) ?? "null"); if (d && d.group === group) sessionStorage.removeItem(UNSENT); else d = null; } catch { /* private window */ }
    if (!d) return;
    const { text, code, photos: savedPhotos, photo: legacyPhoto, tags, kind, clip } = d; names.current = d.mentions ?? [];
    const restored = savedPhotos?.length ? savedPhotos : legacyPhoto ? [legacyPhoto] : [];
    queueMicrotask(() => { setText(text); setKept(names.current); setCode(code); setPhotos(restored); if (clip) setClip({ ...clip, sent: 1 }); setTags(tags); setKind(kind); setOpen(true); toast("CodeCitadel was just updated. Your post is still here, press Post again."); });
  }, [group]);
  /** The page is too old for the server. It keeps what was written, refreshes by itself, and puts the words back. */
  function keep(e: unknown): never {
    if (isOldPage(e)) { try { sessionStorage.setItem(UNSENT, JSON.stringify({ text, mentions: names.current, code, photos, clip: clip?.id ? { id: clip.id, seconds: clip.seconds } : null, tags, kind, group } satisfies Draft)); location.reload(); } catch { /* No room to keep it, so the person is asked to refresh. */ } }
    throw e;
  }
  function wrapSelection(prefix: string, suffix: string, fallback: string) {
    const el = textareaRef.current;
    setOpen(true);
    setPreview(false);
    const startIdx = el?.selectionStart ?? text.length;
    const endIdx = el?.selectionEnd ?? text.length;
    const selected = text.slice(startIdx, endIdx);
    let nextText: string, selStart: number, selEnd: number;
    if (selected && selected.startsWith(prefix) && selected.endsWith(suffix) && selected.length > prefix.length + suffix.length) {
      const inner = selected.slice(prefix.length, -suffix.length);
      nextText = text.slice(0, startIdx) + inner + text.slice(endIdx);
      selStart = startIdx;
      selEnd = startIdx + inner.length;
    } else {
      const inner = selected || fallback;
      const inserted = `${prefix}${inner}${suffix}`;
      nextText = text.slice(0, startIdx) + inserted + text.slice(endIdx);
      selStart = startIdx + prefix.length;
      selEnd = selStart + inner.length;
    }
    if (nextText.length > 1000) {
      toast.error("Your post can be at most 1000 characters.");
      return;
    }
    setText(nextText);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(selStart, selEnd);
    });
  }
  function insertLink() {
    const clean = safeHttpUrl(linkUrl);
    if (!clean) {
      toast.error("Enter a valid link, like https://example.com");
      return;
    }
    const el = textareaRef.current;
    const startIdx = el?.selectionStart ?? text.length;
    const endIdx = el?.selectionEnd ?? text.length;
    const label = linkLabel.trim();
    const snippet = label ? `[${label}](${clean})` : clean;
    const padBefore = startIdx > 0 && !/\s/.test(text[startIdx - 1]!) ? " " : "";
    const padAfter = endIdx < text.length && !/\s/.test(text[endIdx]!) ? " " : "";
    const nextText = text.slice(0, startIdx) + padBefore + snippet + padAfter + text.slice(endIdx);
    if (nextText.length > 1000) {
      toast.error("Your post can be at most 1000 characters.");
      return;
    }
    setText(nextText);
    setLinkLabel("");
    setLinkUrl("");
    setLinkOpen(false);
    setPreview(false);
    const caret = startIdx + padBefore.length + snippet.length + padAfter.length;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  }
  function insertToken(token: string) {
    const el = textareaRef.current;
    setOpen(true);
    const startIdx = el?.selectionStart ?? text.length;
    const endIdx = el?.selectionEnd ?? text.length;
    const isCode = token.startsWith(":") && token.endsWith(":");
    const padBefore = isCode && startIdx > 0 && !/\s/.test(text[startIdx - 1]!) ? " " : "";
    const padAfter = isCode && endIdx < text.length && !/\s/.test(text[endIdx]!) ? " " : "";
    const nextText = text.slice(0, startIdx) + padBefore + token + padAfter + text.slice(endIdx);
    if (nextText.length > 1000) {
      toast.error("Your post can be at most 1000 characters.");
      return;
    }
    setText(nextText);
    const caret = startIdx + padBefore.length + token.length + padAfter.length;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  }
  async function pick(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_POST_IMAGES - photos.length;
    if (room <= 0) {
      toast.error(`You can add up to ${MAX_POST_IMAGES} photos per post.`);
      return;
    }
    const chosen = [...files].slice(0, room);
    if (files.length > room) toast(`Only the first ${plural(room, "photo")} fit (max ${MAX_POST_IMAGES} per post).`);
    setBusy(true); setOpen(true);
    const added: Photo[] = [];
    let failed = 0;
    for (const file of chosen) {
      try { added.push(await shrink(file)); } catch { failed++; }
    }
    if (added.length) {
      forget();
      setPhotos((prev) => [...prev, ...added].slice(0, MAX_POST_IMAGES));
    }
    if (failed) toast.error(failed === chosen.length ? "That photo couldn't be opened. Try a JPEG or PNG." : `${plural(failed, "photo")} couldn't be opened.`);
    setBusy(false);
  }
  const canFormatPreview = hasFormattingSyntax(text);
  return (
    <Panel className="p-4 transition-[border-color] focus-within:border-brand-mid sm:p-5">
      <form onSubmit={(e) => { e.preventDefault(); run(() => createPost({ kind, group, text, mentions: namedIn(text, names.current), code: code ?? "", tags, images: photos.length ? photos.map(({ data, width, height }) => ({ data, width, height })) : undefined, video: clip?.id, ...(isPlacement && { placement: { company, subject, link: applyLink } }) }).catch(keep), (p) => { if (p) { onPosted(p); router.refresh(); if (callsAethria(text)) void asked({ where: "post", id: p.id, href: `/community/${p.id}` }); } reset(); }); }}>
        {isPlacement && (
          <div className="mb-4 grid grid-cols-1 gap-3 border-b border-line pb-4 sm:grid-cols-2">
            <Field label="Company"><input className="field" required maxLength={120} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Which company is hiring?" /></Field>
            <Field label="Subject or skill"><input className="field" required list="placement-subjects" maxLength={100} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Python, Java, SQL" /></Field>
            <datalist id="placement-subjects">{placementSubjects.map((s) => <option key={s} value={s} />)}</datalist>
            <div className="sm:col-span-2"><Field label="Link to apply (optional)"><input className="field" type="url" maxLength={500} value={applyLink} onChange={(e) => setApplyLink(e.target.value)} placeholder="https://..." /></Field></div>
          </div>
        )}
        <div className="flex gap-3">
          <Avatar name={name} photo={face} className="size-10 text-sm" />
          <MentionBox
            ref={textareaRef}
            id="write"
            names={kept}
            onName={(m) => { names.current = addName(names.current, m); }}
            aria-label={isPlacement ? "Placement description" : "Write a post"}
            className="min-h-11 w-full resize-none bg-transparent py-2 text-lg leading-snug outline-none [field-sizing:content]"
            rows={open ? 3 : 1}
            maxLength={1000}
            placeholder={open ? kindFor(kind, role).ask : inviteFor(role)}
            value={text}
            onFocus={() => setOpen(true)}
            onText={setText}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "b") {
                e.preventDefault();
                wrapSelection("**", "**", "bold text");
              } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "h") {
                e.preventDefault();
                wrapSelection("==", "==", "highlighted text");
              }
            }}
          />
        </div>
        {open && (
          <div className="relative mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-line/70 pt-2.5">
            <button type="button" title="Bold (Ctrl B)" onMouseDown={(e) => e.preventDefault()} onClick={() => wrapSelection("**", "**", "bold text")} className={cx(TOOL, "font-bold!")}>Bold</button>
            <button type="button" title="Highlight (Ctrl Shift H)" onMouseDown={(e) => e.preventDefault()} onClick={() => wrapSelection("==", "==", "highlighted text")} className={TOOL}><Marker className="size-4 text-gold" aria-hidden />Highlight</button>
            <button type="button" aria-expanded={linkOpen} title="Add a link" onClick={() => {
              if (!linkOpen) {
                const el = textareaRef.current;
                const sel = el ? text.slice(el.selectionStart, el.selectionEnd).trim() : "";
                if (sel && !/^https?:\/\//i.test(sel)) setLinkLabel(sel);
              }
              setLinkOpen((v) => !v);
            }} className={cx(TOOL, linkOpen && "border-brand! bg-brand-soft text-brand-strong")}><Link2 className="size-4" aria-hidden />Link</button>
            <CommunityEmojiPicker onPick={insertToken} />
            {canFormatPreview && (
              <button type="button" aria-pressed={preview} onClick={() => setPreview((v) => !v)} className={cx("ml-auto inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors sm:min-h-9", preview ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken hover:text-ink")}>{preview ? "Hide preview" : "Preview"}</button>
            )}
          </div>
        )}
        {open && linkOpen && (
          <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-xl border border-line bg-sunken/60 p-3 sm:grid-cols-[1fr_1.4fr_auto]">
            <input className="field" maxLength={80} value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} placeholder="Link text (optional)" aria-label="Link text" />
            <input className="field" type="url" maxLength={400} value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); insertLink(); } }} placeholder="https://example.com" aria-label="Link" autoFocus />
            <div className="flex gap-1.5">
              <Button type="button" size="sm" onClick={insertLink}>Insert</Button>
              <Button type="button" size="sm" variant="quiet" onClick={() => setLinkOpen(false)}>Cancel</Button>
            </div>
          </div>
        )}
        {open && preview && canFormatPreview && (
          <div className="mt-2.5 rounded-xl border border-line bg-sunken/40 px-4 py-3">
            <p className="mb-1.5 text-sm font-medium text-muted">How it will look</p>
            <RichText text={text} mentions={namedIn(text, names.current)} />
          </div>
        )}
        {open && !lockedKind && <div role="group" aria-label="What is this post about?" className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">{allowedKinds.map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className={cx("min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors", k === kind ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-muted hover:border-brand-mid hover:text-ink")}>{kindFor(k, role).name}</button>)}</div>}
        {open && <div role="group" aria-label="Topics" className="fade-x -mx-4 mt-2 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-5 sm:px-5">{tagsFor(role).map((t) => { const on = tags.includes(t); return <button key={t} type="button" aria-pressed={on} onClick={() => toggleTag(t)} className={cx("min-h-10 shrink-0 rounded-full px-3 text-sm font-medium transition-colors", on ? "bg-brand text-on-brand" : "text-muted hover:bg-sunken hover:text-ink")}>#{t}</button>; })}</div>}
        {code !== null && <div className="relative mt-3"><CodeInput aria-label="Code" value={code} onChange={setCode} maxLength={4000} className="min-h-36" placeholder="Paste your code" /><button type="button" aria-label="Remove code" onClick={() => setCode(null)} className="absolute top-2 right-2 grid size-9 place-items-center rounded-lg bg-surface text-muted hover:text-ink"><X className="size-4" /></button></div>}
        {photos.length > 0 && (
          <div className="mt-3">
            <div className={cx("grid gap-1.5 rounded-2xl border border-line bg-sunken/60 p-1.5", photos.length === 1 ? "grid-cols-1" : photos.length <= 4 ? "grid-cols-2" : "grid-cols-3")}>
              {photos.map((p, idx) => (
                <div key={`${p.url}-${idx}`} className={cx("relative overflow-hidden rounded-xl bg-sunken", photos.length === 1 ? "max-h-96" : photos.length === 3 && idx === 0 ? "row-span-2 aspect-4/5" : "aspect-square")}>
                  <img src={p.url} alt={`Photo ${idx + 1} of ${photos.length}`} className="size-full object-cover" />
                  <button type="button" aria-label={`Remove photo ${idx + 1}`} onClick={() => setPhotos((prev) => prev.filter((_, j) => j !== idx))} className="tap absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-[#020617]/75 text-white transition-transform hover:scale-105"><X className="size-4" /></button>
                </div>
              ))}
            </div>
            {photos.length < MAX_POST_IMAGES && (
              <div className="mt-2 flex min-h-11 items-center justify-between gap-3 text-sm text-muted">
                <span>{photos.length} of {MAX_POST_IMAGES} photos added</span>
                <button type="button" disabled={busy} onClick={() => picker.current?.click()} className="tap inline-flex items-center gap-1 font-medium text-brand-strong hover:underline"><Plus className="size-4" aria-hidden />Add another</button>
              </div>
            )}
          </div>
        )}
        {clip && (
          <div className="mt-3 overflow-hidden rounded-2xl border border-line">
            {clip.url && <video src={clip.url} controls playsInline muted preload="metadata" aria-label="Your video" className="max-h-96 w-full bg-[#0b1020]" />}
            <div className="flex items-center gap-3 py-2 pr-2 pl-4">
              <div className="min-w-0 flex-1" role="status"><p className="text-sm font-medium">{clip.id ? "Video ready" : clip.sent >= 1 ? "Almost there" : `Sending the video, ${Math.round(clip.sent * 100)}%`}{clip.seconds ? <span className="num font-normal text-muted">{` (${clock(clip.seconds)})`}</span> : null}</p>{!clip.id && <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-sunken"><span className="block h-full origin-left rounded-full bg-brand transition-transform duration-300" style={{ transform: `scaleX(${clip.sent})` }} /></span>}</div>
              <button type="button" aria-label="Remove video" onClick={() => { if (clip.id) void dropDraftVideo({ id: clip.id }).catch(() => {}); forget(); }} className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-5" /></button>
            </div>
          </div>
        )}
        {!photos.length && !clip && youtubeId(text) && (
          <div className="mt-3 aspect-video overflow-hidden rounded-2xl border border-line bg-black">
            <iframe src={`https://www.youtube-nocookie.com/embed/${youtubeId(text)}`} title="YouTube video preview" className="size-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          </div>
        )}
        <div className="mt-3 flex items-center border-t border-line pt-3 sm:gap-1 [&_button]:max-sm:px-2.5">
          <input ref={picker} type="file" accept="image/*" multiple className="hidden" aria-label="Choose photos" onChange={(e) => { void pick(e.target.files); e.target.value = ""; }} />
          <Button variant="quiet" size="sm" disabled={busy || photos.length >= MAX_POST_IMAGES} onClick={() => picker.current?.click()}><ImagePlus />{busy ? "Preparing" : photos.length ? `Photos (${photos.length}/${MAX_POST_IMAGES})` : "Photos"}</Button>
          <input ref={films} type="file" accept="video/*" className="hidden" aria-label="Choose a video" onChange={(e) => { void film(e.target.files?.[0]); e.target.value = ""; }} />
          <Button variant="quiet" size="sm" disabled={Boolean(clip && !clip.id)} onClick={() => films.current?.click()}><Video />Video</Button>
          <Button variant="quiet" size="sm" onClick={() => { setOpen(true); setCode(code ?? ""); }}><Code2 />Code</Button>
          {open && <span className="ml-1 hidden min-w-0 truncate text-sm text-muted sm:inline">{clip ? "Up to 1 minute 30 seconds" : "Name people with @ and topics with #"}</span>}
          {text.length > 800 && <span className="num text-sm text-muted">{1000 - text.length}</span>}
          <Button type="submit" size="sm" className="ml-auto px-5!" disabled={pending || busy || Boolean(clip && !clip.id) || (!text.trim() && !code?.trim() && !photos.length && !clip) || (isPlacement && (!company.trim() || !subject.trim()))}>{pending ? "Checking" : isPlacement ? "Publish" : "Post"}</Button>
        </div>
      </form>
    </Panel>
  );
}

/* ---- Recommending something ---- */
const PICK_ICON: Record<PickType, Icon> = { movie: Film, video: Play, book: Book, pdf: BookOpen, link: Link2 };

/** The same small form adds a recommendation and changes one. */
function PickForm({ post, start = "video", onSaved }: { post?: PostView; start?: PickType; onSaved: (p: PostView) => void }) {
  const { pending, run } = useAction(), was = post?.pick;
  const [type, setType] = useState<PickType>(was?.type ?? start), [title, setTitle] = useState(was?.title ?? ""), [link, setLink] = useState(was?.link ?? ""), [why, setWhy] = useState(was?.why ?? ""), [problem, setProblem] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null), [kept, setKept] = useState(Boolean(post?.image)), [busy, setBusy] = useState(false), picker = useRef<HTMLInputElement>(null);
  async function choose(file?: File) {
    if (!file) return;
    setBusy(true);
    try { setPhoto(await shrink(file, 1080)); } catch { toast.error("That picture couldn't be opened. Try a JPEG or PNG."); }
    setBusy(false);
  }
  const shown = photo?.url ?? (kept && post?.image ? (post.image.url?.replace("{w}", "320") ?? `/api/community/image/${post.image.id}`) : null);
  /** Once somebody chooses the kind, a pasted link no longer changes it. */
  const chosen = useRef(Boolean(was)), box = useRef<HTMLInputElement>(null);
  return (
    <form className="space-y-5" onSubmit={(e) => {
      e.preventDefault();
      const wrong = linkProblem(type, link); setProblem(wrong);
      if (wrong) { box.current?.focus(); return; }
      run(() => savePick({ id: post?.id, type, title, link, why, ...(photo ? { image: { data: photo.data, width: photo.width, height: photo.height } } : post?.image && !kept ? { image: null } : {}) }), (p) => { if (p) onSaved(p); });
    }}>
      <div role="group" aria-label="What is it?" className="flex flex-wrap gap-1.5">{PICKS.map((t) => { const I = PICK_ICON[t]; return <button key={t} type="button" aria-pressed={t === type} onClick={() => { chosen.current = true; setType(t); setProblem(""); }} className={cx("inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors", t === type ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-muted hover:border-brand-mid hover:text-ink")}><I className="size-4.5" aria-hidden />{PICK[t].name}</button>; })}</div>
      <div>
        <Field label={needsLink(type) ? "Link" : "Link (optional)"}><input ref={box} className="field" type="text" inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={LIMIT.link} value={link} aria-invalid={Boolean(problem)} aria-describedby={problem ? "pick-link" : undefined} placeholder="https://" onChange={(e) => { setLink(e.target.value); setProblem(""); const seems = guessType(e.target.value); if (seems && !chosen.current) setType(seems); }} /></Field>
        {problem && <p id="pick-link" role="alert" className="mt-1 text-sm text-danger">{problem}</p>}
      </div>
      <Field label="Title"><input className="field" required maxLength={LIMIT.title} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={PICK[type].example} /></Field>
      <Field label="Why is it worth it?"><textarea className="field resize-none [field-sizing:content]" rows={2} required maxLength={LIMIT.why} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="One line is enough" /></Field>
      <div className="flex items-center gap-4">
        <input ref={picker} type="file" accept="image/*" className="hidden" aria-label="Choose a picture" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
        {shown ? <img src={shown} alt="The picture you chose" className="h-24 max-w-36 rounded-lg border border-line object-cover" /> : <span aria-hidden className="grid h-24 w-16 shrink-0 place-items-center rounded-lg border border-dashed border-line-strong text-muted"><ImagePlus className="size-6" /></span>}
        <div className="min-w-0"><p className="font-medium">Picture <span className="font-normal text-muted">(optional)</span></p><p className="text-sm text-muted">{type === "movie" ? "The poster, or a scene from it" : type === "book" ? "Its cover" : "Anything that shows what it is"}</p>
          <div className="mt-1.5 -ml-2 flex flex-wrap"><Button variant="quiet" size="sm" disabled={busy} onClick={() => picker.current?.click()}>{busy ? "Preparing" : shown ? "Change" : "Add a picture"}</Button>{shown && <Button variant="quiet" size="sm" onClick={() => { setPhoto(null); setKept(false); }}>Remove</Button>}</div></div>
      </div>
      <div className="flex justify-end"><Button type="submit" disabled={pending || busy || !title.trim() || !why.trim()}>{pending ? "Checking" : post ? "Save" : "Share"}</Button></div>
    </form>
  );
}
function PickBox({ start, onPosted }: { start?: PickType; onPosted: (p: PostView) => void }) {
  return (
    <Panel className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4 sm:px-5">
      <p className="min-w-0 flex-1 basis-44"><strong className="block font-semibold">Seen or read something good?</strong><span className="text-muted">Share it with the students.</span></p>
      <Modal title="Recommend something" trigger={<Button><Plus />Recommend</Button>}>{(close) => <PickForm start={start} onSaved={(p) => { close(); onPosted(p); }} />}</Modal>
    </Panel>
  );
}

const aKind = (t: PickType) => (t === "pdf" ? "a PDF" : `a ${PICK[t].name.toLowerCase()}`);

/** For a topic that is no longer in the list. One old post must never take the whole page down. */
const IDEA = { name: "Ideas", short: "Ideas" };
/** Editorial card for Aethria's "Ideas Worth Thinking About" intellectual reflections. */
function ReflectionView({ reflection, text }: { reflection: ReflectionMeta; text: string }) {
  const domain = DOMAIN_META[reflection.domain] ?? IDEA;
  const body = extractReflectionBody(text, reflection);
  const SourceIcon = reflection.sourceType !== "resource" && reflection.sourceType in PICK_ICON ? PICK_ICON[reflection.sourceType as PickType] : Book;
  const sourceLabel = reflection.sourceType !== "resource" && reflection.sourceType in PICK ? PICK[reflection.sourceType as PickType].name : "Resource";
  const safeExternal = reflection.sourceLink ? cleanLink(reflection.sourceLink) : null;
  return (
    <div className="mx-3 mb-2 overflow-hidden rounded-2xl border border-line bg-surface sm:mx-4">
      <div className="border-b border-line/70 bg-sunken/45 px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/community?tab=ideas&domain=${reflection.domain}`}
            className="tap inline-flex items-center rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand-strong transition-colors hover:bg-brand-pale"
          >
            <span>{domain.name}</span>
          </Link>
          <span className="text-sm text-muted">
            {reflection.label}
          </span>
        </div>
      </div>

      <div className="space-y-3.5 px-4 py-4 sm:px-5 sm:py-5">
        <h2 className="text-[1.15rem]! leading-snug font-semibold tracking-tight text-ink sm:text-xl!">
          {reflection.title}
        </h2>
        <div className="leading-relaxed break-words whitespace-pre-line">
          {body}
        </div>
        {reflection.question && (
          <div className="rounded-xl border-l-2 border-brand bg-brand-soft/45 px-3.5 py-2.5">
            <p className="text-sm font-semibold text-brand-strong">Think about it</p>
            <p className="mt-0.5 leading-snug font-medium text-ink">{reflection.question}</p>
          </div>
        )}
      </div>

      <div className="border-t border-line/70 bg-sunken/35 px-4 py-3 sm:px-5">
        <div className="flex items-start gap-2.5">
          <span aria-hidden className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-surface text-brand-strong">
            <SourceIcon className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted">{sourceLabel}: <span className="font-medium text-ink">{reflection.sourceTitle}</span></p>
            {reflection.connection && (
              <p className="mt-0.5 text-sm leading-relaxed text-muted">{reflection.connection}</p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-x-5 text-sm font-medium [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center sm:[&_a]:min-h-8">
              {reflection.sourcePostId && (
                <Link href={`/community/${reflection.sourcePostId}`} className="text-brand-strong hover:underline">
                  See the recommendation
                </Link>
              )}
              {safeExternal && (
                <a href={safeExternal} target="_blank" rel="noopener noreferrer nofollow ugc" className="gap-1 text-brand-strong hover:underline">
                  Open it<ExternalLink className="size-4" aria-hidden />
                </a>
              )}
              <Link href={`/community?tab=ideas&domain=${reflection.domain}`} className="text-muted hover:text-ink hover:underline">
                More in {domain.short}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
/**
 * What is recommended, set on a warm shelf of its own so it never looks like an ordinary post: a tall poster or cover beside the
 * words, or a wide picture above them. YouTube gives a picture, and nothing of YouTube's runs until someone presses play.
 */
function PickView({ pick, image, eager }: { pick: PickMeta; image: PostView["image"]; eager?: boolean }) {
  const video = videoOf(pick.link), [on, setOn] = useState(false), [bare, setBare] = useState(false), I = PICK_ICON[pick.type];
  const plays = video && (image || !bare), wide = plays || (image && image.width / image.height > 1.1), standing = pick.type === "movie" || pick.type === "book";
  /** For a video that is gone, YouTube answers with a grey picture 120 wide. It can arrive before the page is ready to hear about it, so it is also looked at once then. */
  const look = (el: HTMLImageElement | null) => { if (el?.complete && el.naturalWidth <= 120) setBare(true); };
  const still = image && <Picture image={image} alt={wide ? "" : `${PICK[pick.type].name}: ${pick.title}`} sizes={wide ? "(min-width: 640px) 544px, 100vw" : "160px"} first={eager} className="size-full object-cover" />;
  return (
    <div className="mx-3 mb-2 overflow-hidden rounded-2xl bg-gold-soft/55 sm:mx-4">
      {plays ? <div className="relative aspect-video w-full bg-sunken">{on
        ? <iframe src={`https://www.youtube-nocookie.com/embed/${video}?autoplay=1&rel=0&playsinline=1`} title={pick.title} className="size-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        : <button type="button" aria-label={`Play ${pick.title}`} onClick={() => setOn(true)} className="group block size-full overflow-hidden">
            {still || <img src={`https://i.ytimg.com/vi/${video}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" width={480} height={360} onError={() => setBare(true)} onLoad={(e) => look(e.currentTarget)} ref={look} className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />}
            <span aria-hidden className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-[#020617]/70 text-white transition-transform group-hover:scale-105"><Play filled className="size-8" /></span>
          </button>}</div>
        : wide && <div className="aspect-video w-full bg-sunken">{still}</div>}
      <div className={cx("grid gap-x-4 gap-y-3 p-4 sm:gap-x-5 sm:p-5", !wide && "grid-cols-[auto_1fr] sm:grid-rows-[auto_1fr]")}>
        {!wide && (still ? <div className="aspect-2/3 w-28 overflow-hidden rounded-lg bg-sunken shadow-lg sm:row-span-2 sm:w-36">{still}</div>
          : standing ? <div aria-hidden style={wall(pick.title)} className="relative isolate grid aspect-2/3 w-20 place-items-center overflow-hidden rounded-lg shadow-md sm:row-span-2 sm:w-24"><Rampart id={pick.title} fill={colorOf(pick.title)} strong={1.4} className="-z-10" /><I className="size-8 text-ink/70" /></div>
          : <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-surface text-gold sm:row-span-2"><I className="size-7" /></span>)}
        <div className={cx("min-w-0", !wide && "max-sm:self-center")}><p className="flex items-center gap-1.5 text-sm font-semibold text-gold"><I className="size-4" aria-hidden />{PICK[pick.type].name}</p><h2 className="mt-0.5 text-xl! leading-snug text-balance break-words">{pick.title}</h2></div>
        <div className={cx("min-w-0", !wide && "max-sm:col-span-2")}>
          <RichText text={pick.why} />
          {/* Checked again on its way to the page, so nothing but https can ever be pressed. */}
          {cleanLink(pick.link) && <a href={pick.link} target="_blank" rel="noopener noreferrer nofollow ugc" title={new URL(pick.link).hostname} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 text-sm font-semibold text-ink shadow-xs transition-colors hover:text-brand-strong">{PICK[pick.type].open}<ExternalLink className="size-4 text-gold" aria-hidden /></a>}
        </div>
      </div>
    </div>
  );
}

/* ---- Reading posts ---- */
function Mark({ on, count, label, offLabel, icon: Icon, act, tone }: { on: boolean; count?: number; label: string; offLabel: string; icon: typeof Heart; act: (on: boolean) => Promise<{ ok: boolean; message?: string }>; tone: string }) {
  const [now, change] = useInstant({ on, count }, (next) => act(next.on)), [hit, setHit] = useState(0);
  return (
    <button type="button" aria-pressed={now.on} aria-label={now.on ? offLabel : label} className={cx("flex min-h-11 min-w-11 items-center gap-2 rounded-full px-3 font-medium transition-colors", now.on ? tone : "text-muted hover:bg-sunken hover:text-ink")}
      onClick={() => { const next = { on: !now.on, count: now.count === undefined ? undefined : now.count + (now.on ? -1 : 1) }; setHit(hit + 1); change(next); }}>
      <Icon key={hit} filled={now.on} className={cx("size-5", hit > 0 && now.on && "ribbon")} aria-hidden />{now.count ? <span className="num">{now.count}</span> : null}
    </button>
  );
}

function Menu({ post, onGone, onEdit }: { post: PostView; onGone: () => void; onEdit?: () => void }) {
  const { pending, run } = useAction(); const [open, setOpen] = useState(false);
  const item = "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left font-medium hover:bg-sunken disabled:opacity-55 [&_svg]:size-5";
  return (
    <Modal title="Post" open={open} onOpenChange={setOpen} trigger={<button aria-label="More" className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><MoreHorizontal className="size-5" /></button>}>
      <button className={item} onClick={async () => { try { await navigator.clipboard.writeText(`${location.origin}/community/${post.id}`); toast.success("Link copied"); } catch { toast.error("Couldn't copy the link."); } setOpen(false); }}><Link2 aria-hidden />Copy link</button>
      {onEdit && <button className={item} onClick={() => { setOpen(false); onEdit(); }}><Marker aria-hidden />Change it</button>}
      {post.canDelete && <button className={cx(item, "text-danger")} disabled={pending} onClick={() => run(() => deletePost({ id: post.id }), () => { setOpen(false); onGone(); })}><Trash2 aria-hidden />Delete post and its replies</button>}
      <button className={item} disabled={pending || post.reported} onClick={() => run(() => report({ id: post.id, what: "post" }), () => setOpen(false))}><Flag aria-hidden />{post.reported ? "You've reported this" : "Report to a teacher"}</button>
    </Modal>
  );
}

/** Something short is shown large on a wall in the writer's colour, so a feed of words still looks like something. */
const SHORT = 180;
const wall = (id: string) => ({ background: `color-mix(in oklab, ${colorOf(id)} 11%, var(--surface))` });

/** Expandable interactive slideshow for viewing post photo collages with swipe, keyboard, autoplay, and thumbnails. */
function PhotoSlideshow({ photos, index, alt, onChange, onClose }: { photos: NonNullable<PostView["image"]>[]; index: number; alt: string; onChange: (n: number) => void; onClose: () => void }) {
  const [playing, setPlaying] = useState(false);
  const swipeX = useRef<number | null>(null);
  const step = (delta: number) => onChange((index + delta + photos.length) % photos.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && photos.length > 1) { setPlaying(false); onChange((index - 1 + photos.length) % photos.length); }
      else if (e.key === "ArrowRight" && photos.length > 1) { setPlaying(false); onChange((index + 1) % photos.length); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [index, photos.length, onChange]);

  useEffect(() => {
    if (!playing || photos.length <= 1) return;
    const t = setInterval(() => onChange((index + 1) % photos.length), 3500);
    return () => clearInterval(t);
  }, [playing, index, photos.length, onChange]);

  const current = photos[index];
  if (!current) return null;
  // Drawn over the whole page and not inside the post, so the page behind it stays still and the keyboard stays in here.
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 animate-[fade_180ms_ease-out] bg-[#050816]/94" /><Dialog.Content
      aria-describedby={undefined}
      onClick={onClose}
      onTouchStart={(e) => { swipeX.current = e.touches[0]?.clientX ?? null; }}
      onTouchEnd={(e) => {
        if (swipeX.current === null || photos.length <= 1) return;
        const dx = (e.changedTouches[0]?.clientX ?? swipeX.current) - swipeX.current;
        swipeX.current = null;
        if (Math.abs(dx) > 42) { setPlaying(false); step(dx < 0 ? 1 : -1); }
      }}
      className="fixed inset-0 z-50 flex animate-[fade_180ms_ease-out] flex-col items-center justify-between px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] outline-none sm:px-6"
    >
      <Dialog.Title className="sr-only">Photos</Dialog.Title>
      {/* Top bar: counter, slideshow autoplay toggle, close */}
      <div onClick={(e) => e.stopPropagation()} className="flex w-full max-w-4xl items-center justify-between gap-3">
        <span className="num inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 text-sm font-medium text-white">
          <Layers className="size-4 text-white/80" aria-hidden />
          {index + 1} of {photos.length}
        </span>
        <div className="flex items-center gap-2">
          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              className={cx("inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors", playing ? "bg-brand text-on-brand" : "bg-white/12 text-white hover:bg-white/20")}
            >
              {playing ? <Pause className="size-4" aria-hidden /> : <Play filled className="size-4" aria-hidden />}
              <span>{playing ? "Pause" : "Slideshow"}</span>
            </button>
          )}
          <button type="button" aria-label="Close" onClick={onClose} className="grid size-11 place-items-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/22"><X className="size-5" /></button>
        </div>
      </div>

      {/* Main slide stage */}
      <div className="relative flex min-h-0 w-full flex-1 items-center justify-center py-4">
        {photos.length > 1 && (
          <button type="button" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); setPlaying(false); step(-1); }} className="absolute left-0 z-10 grid size-11 place-items-center rounded-full bg-white/14 text-white backdrop-blur-xs transition-all hover:scale-105 hover:bg-white/25 sm:left-4"><ChevronLeft className="size-6" /></button>
        )}
        <div key={current.id} onClick={(e) => e.stopPropagation()} className="animate-[fade_220ms_ease-out] overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/15">
          <Picture image={current} first sizes="92vw" alt={`${alt} (${index + 1} of ${photos.length})`} className="max-h-[68dvh] max-w-[88vw] object-contain sm:max-h-[72dvh]" />
        </div>
        {photos.length > 1 && (
          <button type="button" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); setPlaying(false); step(1); }} className="absolute right-0 z-10 grid size-11 place-items-center rounded-full bg-white/14 text-white backdrop-blur-xs transition-all hover:scale-105 hover:bg-white/25 sm:right-4"><ChevronRight className="size-6" /></button>
        )}
      </div>

      {/* Bottom clickable filmstrip thumbnails */}
      {photos.length > 1 ? (
        <div onClick={(e) => e.stopPropagation()} className="flex max-w-full items-center gap-2 overflow-x-auto rounded-2xl bg-white/10 p-2 backdrop-blur-xs [scrollbar-width:none]">
          {photos.map((img, i) => (
            <button
              key={img.id}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => { setPlaying(false); onChange(i); }}
              className={cx("relative size-12 shrink-0 overflow-hidden rounded-xl transition-all sm:size-14", i === index ? "scale-105 opacity-100 ring-2 ring-white" : "opacity-55 hover:opacity-90")}
            >
              <Picture image={img} sizes="64px" alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      ) : <span aria-hidden className="h-2" />}
    </Dialog.Content></Dialog.Portal></Dialog.Root>
  );
}

/** A YouTube video in a post. It is only a picture until somebody presses play, so a page with ten of them stays light on a phone. */
function YouTube({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  return <div className="relative aspect-video w-full bg-[#0b1020]">{on ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`} title={title} className="size-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
    : <button type="button" aria-label={`Play: ${title}`} onClick={() => setOn(true)} className="group block size-full overflow-hidden"><img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" width={480} height={360} className="size-full object-cover" /><span aria-hidden className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-[#020617]/70 text-white transition-transform group-hover:scale-105"><Play filled className="size-8" /></span></button>}</div>;
}

/** The big part of a post: its cute photo collage / single photo, its code, a YouTube embed, or a short text wall. Tapping twice likes it. */
function Media({ post, whole, eager, onLike }: { post: PostView; whole?: boolean; eager?: boolean; onLike: () => void }) {
  const [hit, setHit] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const yt = youtubeId(post.text);
  const photos = post.images?.length ? post.images : post.image && !post.image.video ? [post.image] : [];
  const alt = post.text ? `Photo with the post: ${plainWords(post.text).slice(0, 80)}` : `Photo by ${post.author.name}`;
  const love = { onDoubleClick: () => { getSelection()?.removeAllRanges(); setHit(hit + 1); onLike(); }, className: "relative touch-manipulation" };
  const heart = hit > 0 && <span key={hit} aria-hidden className="love pointer-events-none absolute inset-0 grid place-items-center text-white"><Heart filled className="size-28" /></span>;
  if (post.image?.video) return <div className="relative bg-[#0b1020]" style={{ aspectRatio: Math.max(post.image.width / post.image.height, 0.8) }}><Film90 image={post.image} by={post.author.name} first={whole || eager} /></div>;
  if (photos.length > 1) {
    const shown = photos.slice(0, 4);
    const extra = photos.length - shown.length;
    return (
      <>
        <div {...love} className="relative mx-3 mb-1 touch-manipulation overflow-hidden rounded-2xl border border-line/80 bg-sunken/60 p-1.5 sm:mx-4">
          <div className="grid grid-cols-2 gap-1.5">
            {shown.map((img, idx) => {
              const moreHere = extra > 0 && idx === shown.length - 1;
              return (
                <button
                  key={img.id}
                  type="button"
                  aria-label={`Open photo ${idx + 1} of ${photos.length} in slideshow`}
                  onClick={() => setViewer(idx)}
                  className={cx(
                    "group relative block w-full overflow-hidden rounded-xl bg-surface text-left shadow-2xs ring-1 ring-black/5 dark:ring-white/10",
                    shown.length === 2 ? "aspect-[4/4.5]" : shown.length === 3 && idx === 0 ? "row-span-2 h-full min-h-60" : "aspect-square",
                  )}
                >
                  <Picture image={img} first={idx === 0 && (whole || eager)} sizes="(min-width: 640px) 280px, 48vw" alt={`${alt} (${idx + 1}/${photos.length})`} className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]" />
                  {moreHere && (
                    <span className="num absolute inset-0 grid place-items-center bg-[#050816]/58 text-2xl font-bold text-white backdrop-blur-[2px] transition-colors group-hover:bg-[#050816]/48">
                      +{extra}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setViewer(0)}
            className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#050816]/72 px-3 py-1.5 text-sm font-medium text-white shadow-sm backdrop-blur-xs transition-all hover:scale-[1.03] hover:bg-[#050816]/88 tap"
          >
            <Maximize className="size-4" aria-hidden />
            <span className="num">{photos.length} photos</span>
          </button>
          {heart}
        </div>
        {viewer !== null && <PhotoSlideshow photos={photos} index={viewer} alt={alt} onChange={setViewer} onClose={() => setViewer(null)} />}
      </>
    );
  }
  if (photos.length === 1) return (
    <>
      <div {...love} className="group relative touch-manipulation bg-sunken" style={{ aspectRatio: Math.max(photos[0]!.width / photos[0]!.height, 0.8) }}>
        <Picture image={photos[0]!} first={whole || eager} sizes="(min-width: 640px) 576px, 100vw" alt={alt} className="size-full object-cover" />
        <button type="button" aria-label="View full photo" onClick={() => setViewer(0)} className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-[#050816]/65 px-2.5 py-1 tap text-sm font-medium text-white backdrop-blur-xs transition-opacity hover:bg-[#050816]/85 focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100"><Maximize className="size-4" aria-hidden />Expand</button>
        {heart}
      </div>
      {viewer !== null && <PhotoSlideshow photos={photos} index={viewer} alt={alt} onChange={setViewer} onClose={() => setViewer(null)} />}
    </>
  );
  if (post.code) return <div {...love}><pre className={cx("code-block rounded-none! bg-[#1e1b4b]! px-5! py-6! text-[0.9375rem]! text-[#e0e7ff]", !whole && "max-h-96")}>{post.code}</pre>{heart}</div>;
  if (yt) return <YouTube id={yt} title={`Video shared by ${post.author.name}`} />;
  if (post.text.length <= SHORT && !extractFirstLink(post.text)) return <div {...love} style={wall(post.author.id)} className="relative isolate grid min-h-56 touch-manipulation place-items-center overflow-hidden px-6 py-10 sm:px-10"><Rampart id={post.id} fill={colorOf(post.author.id)} strong={1.1} className="-z-10" /><RichText text={post.text} mentions={post.mentions} className="text-center text-2xl leading-snug font-semibold text-balance [font-stretch:108%] sm:text-[1.75rem]" />{heart}</div>;
  return null;
}

function LinkCard({ url, label }: { url: string; label?: string }) {
  let host = url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0] ?? url;
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch {}
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow ugc" className="mt-3 flex items-center gap-3 rounded-xl border border-line bg-sunken/60 px-3.5 py-2.5 transition-colors hover:border-brand hover:bg-brand-soft/40">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-brand-strong"><Link2 className="size-4.5" aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{label ?? host}</span>
        <span className="block truncate text-sm text-muted">{label ? host : url.replace(/^https?:\/\/(www\.)?/, "")}</span>
      </span>
      {label && <ExternalLink className="size-4.5 shrink-0 text-brand-strong" aria-hidden />}
    </a>
  );
}

/** Offered only to people who haven't joined, and quietly: the post is what matters here. */
function JoinGroup({ id, joined }: { id: string; joined: boolean }) {
  const [now, change] = useInstant(joined, (on) => joinGroup({ id, on }));
  return joined ? null : <button type="button" aria-pressed={now} onClick={() => change(!now)} className={quietly(now)}>{now ? "Joined" : "Join"}</button>;
}
const quietly = (on: boolean) => cx("inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-sm font-semibold transition-colors", on ? "text-muted hover:text-ink" : "text-brand-strong hover:underline");

const TONE: Record<PostKind, string> = { talk: "", built: "text-brand-strong", found: "text-gold", help: "text-danger", win: "text-warn", placement: "text-brand-strong", pick: "text-gold", reflection: "text-brand-strong" };
/** What a post passes on: small, framed, and one tap from the real one. */
function Quoted({ post }: { post: PostView }) {
  return (
    <Link href={`/community/${post.id}`} className="mx-4 mt-2 mb-2 block overflow-hidden rounded-2xl border border-line transition-colors hover:border-brand-mid hover:bg-brand-soft/30">
      <span className="flex items-center gap-2 px-3.5 pt-3 text-sm"><Avatar name={post.author.name} photo={post.author.photo} className="size-6 text-[0.625rem]" /><strong className="truncate font-semibold">{post.author.name}</strong><span className="shrink-0 text-muted">{fmtAgo(post.at)}</span></span>
      <span className="flex gap-3 px-3.5 pt-1.5 pb-3"><span className="line-clamp-4 min-w-0 flex-1 leading-snug break-words whitespace-pre-line"><Emojis text={post.reflection?.title ?? post.pick?.title ?? (plainWords(post.text, true) || (post.image ? (post.image.video ? "A video" : "A photo") : "Some code"))} /></span>{post.image && <Picture image={post.image} alt="" sizes="80px" className="size-20 shrink-0 rounded-xl object-cover" />}</span>
      {post.code && <span className="block max-h-24 overflow-hidden bg-[#1e1b4b] px-3.5 py-2.5 font-mono text-sm leading-relaxed whitespace-pre text-[#e0e7ff]">{post.code.slice(0, 300)}</span>}
    </Link>
  );
}
/** Repost it as it is, or say something about it first. */
function RepostButton({ post, className }: { post: PostView; className: string }) {
  const { pending, run } = useAction(), router = useRouter(), [open, setOpen] = useState(false), [words, setWords] = useState<string | null>(null), [now, setNow] = useState({ on: post.reposted, count: post.reposts }), [hit, setHit] = useState(0), names = useRef<Mention[]>([]);
  const close = () => { setOpen(false); setWords(null); };
  const pass = (on: boolean) => run(() => repost({ id: post.id, on }), () => { setNow({ on, count: Math.max(0, now.count + (on ? 1 : -1)) }); setHit(hit + 1); close(); });
  const item = "flex min-h-14 w-full items-center gap-3.5 rounded-xl px-3 text-left hover:bg-sunken disabled:opacity-55 [&>svg]:size-6 [&>svg]:shrink-0";
  return (
    <>
      <Modal title={words === null ? "Share it again" : "Say something about it"} open={open} onOpenChange={(o) => (o ? setOpen(true) : close())} trigger={<button type="button" aria-label={`${now.on ? "You reposted this" : "Repost"}${now.count ? `, ${plural(now.count, "repost")}` : ""}`} className={cx(className, now.on ? "text-[#047857] dark:text-[#34d399]" : "text-ink hover:text-muted")}><Repeat key={hit} className={cx(hit > 0 && now.on && "around")} />{now.count > 0 && <span className="num">{now.count}</span>}</button>}>
        {words === null ? <div>
          <button className={item} disabled={pending} onClick={() => pass(!now.on)}><Repeat aria-hidden /><span><span className="block font-semibold">{now.on ? "Undo repost" : "Repost"}</span><span className="block text-sm text-muted">{now.on ? "Take it off your profile and the feed" : "Everyone sees it again, with your name on top"}</span></span></button>
          <button className={item} onClick={() => setWords("")}><Marker aria-hidden /><span><span className="block font-semibold">Quote</span><span className="block text-sm text-muted">Add your own words above it</span></span></button>
        </div> : <form onSubmit={(e) => { e.preventDefault(); run(() => createPost({ text: words, mentions: namedIn(words, names.current), quote: post.id }), (made) => { close(); if (made && callsAethria(words)) void asked({ where: "post", id: made.id, href: `/community/${made.id}` }); if (made) router.push(`/community/${made.id}`); }); }}>
          <MentionBox onName={(m) => { names.current = addName(names.current, m); }} aria-label="Your words" autoFocus rows={3} maxLength={1000} value={words} onText={setWords} placeholder="What do you think about it?" className="field resize-none [field-sizing:content]" />
          <div className="pointer-events-none -mx-4" inert><Quoted post={post} /></div>
          <div className="mt-3 flex justify-end gap-2"><Button variant="quiet" onClick={() => setWords(null)}>Back</Button><Button type="submit" disabled={pending || !words.trim()}>{pending ? "Checking" : "Post"}</Button></div>
        </form>}
      </Modal>
    </>
  );
}
/** Every post of this kind. Recommendations have their own section. */
const kindHref = (k: PostKind) => (k === "pick" ? "/community?tab=picks" : k === "reflection" ? "/community?tab=ideas" : `/community?kind=${k}`);
/** A repost is the post itself, with who passed it on written above. */
export function PostCard(p: Parameters<typeof Card>[0]) {
  const { post } = p; if (!post.plain || !post.repost) return <Card {...p} />;
  return <Card {...p} post={post.repost} above={<p className="-mb-1.5 flex items-center gap-2 px-4 pt-3 text-sm font-medium text-muted"><Repeat className="size-4 shrink-0" aria-hidden /><Link href={profileOf(post.author)} className="truncate hover:underline">{post.isOwn ? "You" : post.author.name} reposted</Link></p>} />;
}
function Card({ post: given, onGone, whole, eager, hideGroup, hideKind, above }: { post: PostView; onGone?: () => void; whole?: boolean; eager?: boolean; hideGroup?: boolean; /** Where every post is of one kind, saying so on each is noise. */ hideKind?: boolean; above?: ReactNode }) {
  /** What the writer just changed, until the page is loaded again. */
  const [changed, setChanged] = useState<PostView | null>(null), [editing, setEditing] = useState(false), post = changed ?? given;
  const router = useRouter(), long = !whole && post.text.length > 520, here = `/community/${post.id}`, card = useRef<HTMLDivElement>(null);
  const { save, written, popup } = useLikeNudge(post, Boolean(whole), card), replies = post.replies + written;
  const [like, setLike] = useInstant({ on: post.liked, count: post.likes }, (next) => save(next.on)), [hit, setHit] = useState(0);
  const toggle = (on: boolean) => { if (on === like.on) return; setHit(hit + 1); setLike({ on, count: like.count + (on ? 1 : -1) }); };
  const yt = youtubeId(post.text), link = post.pick || post.reflection ? null : extractFirstLink(post.text);
  const hasMedia = Boolean(post.image || post.images?.length);
  const isWall = !post.repost && !post.gone && !hasMedia && !post.code && !yt && !link && !post.placement && !post.reflection && post.text.length <= SHORT;
  const words = Boolean(post.text && !isWall && !post.pick && !post.reflection);
  const mark = "inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium transition-[color,background-color,scale] hover:bg-sunken active:scale-95 [&_svg]:size-5.5";
  const extraTags = (post.tags ?? []).filter((t) => !new RegExp(`#${t}\\b`, "i").test(post.text));
  return (
    <div ref={card} className="relative">
    <Panel className="overflow-hidden max-sm:-mx-4 max-sm:rounded-none max-sm:border-x-0">
      {above}
      <div className="flex items-center gap-3 py-3 pr-2 pl-4">
        <Link href={profileOf(post.author)} tabIndex={-1} aria-hidden className="shrink-0"><Avatar name={post.author.name} photo={post.author.photo} className="size-10 text-sm" /></Link>
        <div className="min-w-0 flex-1 leading-snug">
          <p className="flex items-center gap-1.5"><Link href={profileOf(post.author)} className="-my-2 truncate py-2 font-semibold hover:underline">{post.author.name}</Link><RoleMark p={post.author} /></p>
          <p className="flex gap-2 text-sm text-muted">
            {post.pick ? <Link href={kindHref("pick")} className={cx("truncate font-medium hover:underline", TONE.pick)}>Recommends {aKind(post.pick.type)}</Link> : post.kind !== "talk" && !hideKind ? <Link href={kindHref(post.kind)} className={cx("truncate font-medium hover:underline", TONE[post.kind])}>{kindFor(post.kind, post.author.role).name}</Link> : null}
            <Link href={here} title={fmtDateTime(post.at)} className="tap shrink-0 hover:underline">{fmtAgo(post.at)}</Link>
          </p>
        </div>
        {!post.isOwn && post.author.id && (post.followingAuthor
          ? <Link href={`/messages/${post.author.id}`} title={`Message ${post.author.name}`} className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-sunken px-3 text-sm font-medium text-ink transition-colors hover:bg-brand-soft hover:text-brand-strong"><MessageCircle className="size-4" aria-hidden /><span className="max-sm:hidden">Message</span></Link>
          : <FollowButton id={post.author.id} on={false} pill withMessage />)}
        <Menu post={post} onGone={onGone ?? (() => router.push("/community"))} onEdit={post.pick && post.isOwn ? () => setEditing(true) : undefined} />
        {post.pick && post.isOwn && <Modal title="Change your recommendation" open={editing} onOpenChange={setEditing}><PickForm post={post} onSaved={(p) => { setChanged(p); setEditing(false); }} /></Modal>}
      </div>
      {post.group && !hideGroup && (
        <div className="-mt-2 flex min-h-11 items-center justify-between gap-3 pr-2 pl-4 text-sm">
          <p className="truncate text-muted">In <Link href={`/community/groups/${post.group.id}`} className="font-semibold text-brand-strong hover:underline">{post.group.name}</Link></p>
          <JoinGroup id={post.group.id} joined={post.group.joined} />
        </div>
      )}
      {post.placement && (
        <p className="mb-3 flex flex-wrap items-center gap-2 px-4">
          {post.placement.company && <Link href={`/community?tab=placement&company=${encodeURIComponent(post.placement.company)}`} className="inline-flex min-h-9 items-center gap-2 rounded-full bg-brand-soft px-3.5 text-sm font-semibold text-brand-strong hover:underline"><Briefcase className="size-4" aria-hidden />{post.placement.company}</Link>}
          {post.placement.subject && <Link href={`/community?tab=placement&subject=${encodeURIComponent(post.placement.subject)}`} className="inline-flex min-h-9 items-center rounded-full bg-sunken px-3.5 text-sm font-medium hover:underline">{post.placement.subject}</Link>}
        </p>
      )}
      {post.reflection ? <ReflectionView reflection={post.reflection} text={post.text} /> : post.pick ? <PickView key={post.pick.link} pick={post.pick} image={post.image} eager={whole || eager} /> : (post.repost || post.gone) && !post.image && !post.code && !yt ? null : <Media post={post} whole={whole} eager={eager} onLike={() => toggle(true)} />}
      {(words || link || post.placement?.link || extraTags.length > 0) && (
        <div className={cx("px-4", (post.image || post.code || yt) && !post.pick ? "pt-3 pb-1" : "pt-1 pb-2")}>
          {words && <RichText text={long ? cutCaption(post.text, 480) : post.text} mentions={post.mentions} className={cx(!post.image && !post.code && !yt && "text-[1.03125rem]")} />}
          {long && <Link href={here} className="tap mt-1.5 inline-block text-sm font-semibold text-brand-strong hover:underline">Read more</Link>}
          {post.placement?.link && (
            <a href={post.placement.link} target="_blank" rel="noopener noreferrer nofollow ugc" className="mt-3 flex min-h-14 items-center gap-3 rounded-xl border border-line px-4 py-2.5 transition-colors hover:border-brand-mid hover:bg-brand-soft">
              <span className="min-w-0 flex-1"><span className="block font-semibold text-brand-strong">Apply</span><span className="block truncate text-sm text-muted">{post.placement.link.replace(/^https?:\/\/(www\.)?/, "")}</span></span><ExternalLink className="size-4.5 shrink-0 text-brand-strong" aria-hidden />
            </a>
          )}
          {link && link.url !== post.placement?.link && <LinkCard url={link.url} label={link.label} />}
          {extraTags.length > 0 && <div className="mt-2.5 flex flex-wrap gap-1.5">{extraTags.map((t) => <Link key={t} href={`/community?tag=${encodeURIComponent(t)}`} className="inline-flex min-h-9 items-center rounded-full bg-sunken px-3 text-sm font-medium text-brand-strong hover:bg-brand-soft">#{t}</Link>)}</div>}
        </div>
      )}
      {post.repost && <Quoted post={post.repost} />}{post.gone && <p className="mx-4 my-2 rounded-2xl border border-dashed border-line px-4 py-3 text-muted">The post this was about isn’t here any more.</p>}
      <div className="px-4 pt-1 pb-1.5">
        <div className="-mx-2.5 flex items-center gap-0.5">
          <button type="button" aria-pressed={like.on} aria-label={`${like.on ? "Remove like" : "Like"}${like.count ? `, ${plural(like.count, "like")}` : ""}`} onClick={() => toggle(!like.on)} className={cx(mark, like.on ? "text-danger" : "text-ink hover:text-muted")}><span className="relative"><Heart key={hit} filled={like.on} className={cx(hit > 0 && like.on && "animate-[burst_320ms_ease-out]")} />{hit > 0 && like.on && <Sparks key={`s${hit}`} />}</span>{like.count > 0 && <span className="num">{like.count}</span>}</button>
          <Link href={whole ? "#comments" : here} aria-label={replies ? plural(replies, "comment") : "Comment"} className={cx(mark, "text-ink hover:text-muted")}><MessageCircle />{replies > 0 && <span className="num">{replies}</span>}</Link>
          <RepostButton post={post} className={mark} /><span className="ml-auto"><Mark on={post.saved} label="Save" offLabel="Remove from saved" icon={Bookmark} tone="text-ink" act={(on) => savePost({ id: post.id, on })} /></span>
        </div>
        {!whole && <Link href={here} className="inline-flex min-h-10 items-center text-sm text-muted hover:text-ink hover:underline">{replies > 0 ? `View ${replies === 1 ? "1 comment" : `all ${replies} comments`}` : "Be the first to comment"}</Link>}
      </div>
    </Panel>
    {popup}
    </div>
  );
}
/** Which post is really being shown: a repost is the one it passes on. */
const inside = (p: PostView) => (p.plain && p.repost ? p.repost.id : p.id);
/** A post in a grid, the way profiles and photos are browsed. */
function Tile({ post: given }: { post: PostView }) {
  const post = given.plain && given.repost ? given.repost : given;
  return (
    <Link href={`/community/${post.id}`} aria-label={`Post by ${post.author.name}: ${plainWords(post.text).slice(0, 60) || (post.image ? (post.image.video ? "a video" : "a photo") : "code")}`} className="group relative block aspect-square overflow-hidden bg-sunken" style={post.image || post.code ? undefined : wall(post.author.id)}>
      {post.image ? <Picture image={post.image} alt="" sizes="(min-width: 640px) 192px, 33vw" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
        : post.code ? <pre className="size-full overflow-hidden bg-[#1e1b4b] p-3 font-mono text-[0.625rem] leading-relaxed text-[#e0e7ff] sm:text-xs">{post.code.slice(0, 400)}</pre>
        : post.reflection ? <span className="flex size-full flex-col items-center justify-center gap-1.5 p-3 text-center text-sm leading-snug font-semibold sm:p-5 sm:text-base"><span className="text-sm font-semibold text-brand-strong">{(DOMAIN_META[post.reflection.domain] ?? IDEA).short}</span><span className="line-clamp-4">{post.reflection.title}</span></span>
        : post.pick ? <span className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center text-sm leading-snug font-semibold sm:p-5 sm:text-base">{(() => { const I = PICK_ICON[post.pick.type]; return <I className="size-6 shrink-0 text-muted" aria-label={PICK[post.pick.type].name} />; })()}<span className="line-clamp-4">{post.pick.title}</span></span>
        : <span className="grid size-full place-items-center p-3 text-center text-sm leading-snug font-semibold sm:p-5 sm:text-base"><span className="line-clamp-5"><Emojis text={plainWords(post.text, true)} /></span></span>}
      {post.image?.video && <span aria-hidden className="absolute top-2 left-2 grid size-7 place-items-center rounded-full bg-[#020617]/60 text-white"><Play filled className="size-4" /></span>}
      {post.images && post.images.length > 1 && <span aria-label={`${post.images.length} photos`} className="num absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#020617]/65 px-2 py-0.5 text-xs font-semibold text-white"><Layers className="size-3.5" aria-hidden />{post.images.length}</span>}
      {given.plain && !(post.images && post.images.length > 1) && <span role="img" aria-label="Reposted" className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-[#020617]/60 text-white"><Repeat className="size-4" /></span>}
      <span aria-hidden className="num absolute inset-0 flex items-center justify-center gap-5 bg-[#020617]/55 font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><span className="flex items-center gap-1.5"><Heart filled className="size-5" />{post.likes}</span><span className="flex items-center gap-1.5"><MessageCircle filled className="size-5" />{post.replies}</span></span>
    </Link>
  );
}

/** The list keeps loading as you scroll. `query` is the same filter the server used for the first page. */
export function Feed({ first, query, name, photo, role, canPost, start, lockedKind, canPostPlacement, placementSubjects, recommend, empty, cards = [], grid }: { first: FeedPage; query: Record<string, string>; name?: string; photo?: string; /** Of the person writing, so the post box speaks to them. */ role?: Role; canPost?: boolean; start?: PostKind; lockedKind?: PostKind; canPostPlacement?: boolean; placementSubjects?: string[]; /** Shows the form for recommending, starting on the kind being looked at. */ recommend?: boolean; empty: ReactNode; cards?: { key: string; node: ReactNode }[]; grid?: boolean }) {
  const [posts, setPosts] = useState(first.posts), [next, setNext] = useState(first.next), [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const end = useRef<HTMLDivElement>(null), busy = useRef(false);
  async function more() {
    if (!next || busy.current) return;
    busy.current = true; setState("loading");
    try {
      const r = await fetch(`/api/community/feed?${new URLSearchParams({ ...query, before: next })}`);
      if (!r.ok) throw new Error();
      const page = (await r.json()) as FeedPage;
      setPosts((p) => [...p, ...page.posts.filter((x) => !p.some((y) => inside(y) === inside(x)))]); setNext(page.next); setState("idle");
    } catch { setState("failed"); }
    busy.current = false;
  }
  const load = useRef(more);
  useEffect(() => { load.current = more; });
  useEffect(() => {
    if (!end.current) return;
    const seen = new IntersectionObserver(([e]) => { if (e?.isIntersecting) void load.current(); }, { rootMargin: "600px" });
    seen.observe(end.current);
    return () => seen.disconnect();
  }, [next]);
  return (
    <div className="space-y-4">
      {canPost && name && <Compose name={name} face={photo} role={role} group={query.group} start={start} lockedKind={lockedKind} canPostPlacement={canPostPlacement} placementSubjects={placementSubjects} onPosted={(p) => { if ((!query.kind || query.kind === p.kind) && (query.tab !== "placement" || p.kind === "placement")) setPosts((x) => [p, ...x]); }} />}
      {recommend && <PickBox start={PICKS.find((t) => t === query.type)} onPosted={(p) => { if (!query.type || query.type === p.pick?.type) setPosts((x) => [p, ...x]); }} />}
      {grid && posts.length > 0 ? <div className="grid grid-cols-3 gap-0.5 overflow-hidden rounded-2xl max-sm:-mx-4 max-sm:rounded-none sm:gap-1">{posts.map((p) => <Tile key={p.id} post={p} />)}</div> : mix(posts, cards).map(({ post: p, card }, i) => p ? <PostCard key={p.id} post={p} eager={i === 0} hideGroup={Boolean(query.group)} hideKind={query.tab === "picks"} onGone={() => setPosts((x) => x.filter((y) => y.id !== p.id))} /> : <div key={card!.key} data-reveal>{card!.node}</div>)}
      {!posts.length && !cards.length && empty}
      {next && <div ref={end} className="flex min-h-16 items-center justify-center text-muted" role="status">{state === "failed" ? <Button variant="secondary" size="sm" onClick={() => void more()}>Load more</Button> : "Loading more posts"}</div>}
    </div>
  );
}

/* ---- People ---- */
/** Circle DPs at the top ONLY for people the user follows. Clicking one filters the feed by that person; clicking again shows all posts. */
export function PeopleRow({ me, following, selectedBy, canPost }: { canPost: boolean; me: { id: string; name: string; photo?: string }; following: (Person & { recent: boolean })[]; selectedBy?: string }) {
  if (!following.length) return null;
  return (
    <ul aria-label="People you follow" className="fade-x -mx-4 mb-5 flex gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      <li className="relative shrink-0">
        <Link href={`/community/people/${me.id}`} className="group block w-18 text-center">
          <span className="mx-auto block size-17 rounded-full bg-line p-[3px] transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
            <span className="block rounded-full border-3 border-bg"><Avatar name={me.name} photo={me.photo} className="size-14 text-lg" /></span>
          </span>
          <span className="mt-1.5 block truncate text-sm">You</span>
        </Link>
        {canPost && <button type="button" aria-label="Write a post" onClick={() => document.getElementById("write")?.focus()} className="tap absolute top-11 right-0.5 grid size-7 place-items-center rounded-full border-3 border-bg bg-brand text-on-brand transition-transform hover:scale-110"><Plus className="size-4" /></button>}
      </li>
      {following.map((p) => {
        const active = selectedBy === p.id;
        return (
          <li key={p.id} className="shrink-0">
            <Link href={active ? "/community" : `/community?by=${p.id}`} scroll={false} aria-current={active ? "true" : undefined} className="group block w-18 text-center">
              <span className={cx("mx-auto block size-17 rounded-full p-[3px] transition-transform duration-200 group-hover:scale-105 group-active:scale-95", active ? "bg-ink ring-2 ring-brand ring-offset-2 ring-offset-bg" : p.recent ? "bg-brand" : "bg-line")}>
                <span className="block rounded-full border-3 border-bg"><Avatar name={p.name} photo={p.photo} className="size-14 text-lg" /></span>
              </span>
              <span className={cx("mt-1.5 block truncate text-sm", active && "font-semibold text-brand-strong")}>{p.name.split(" ")[0]}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
export function InviteButton({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" title="Copy invite link" aria-label={copied ? "Link copied" : "Copy invite link"} className={className} onClick={async () => {
      try { await navigator.clipboard.writeText(`${location.origin}/community`); setCopied(true); toast.success("Link copied. Send it to a friend."); setTimeout(() => setCopied(false), 2000); }
      catch { toast.error("Couldn't copy the link."); }
    }}>
      {copied ? <Check className="size-5 text-brand" aria-hidden /> : <Link2 className="size-5" aria-hidden />}
      <span>{copied ? "Copied" : "Invite"}</span>
    </button>
  );
}
export function RemoveMemberButton({ p }: { p: Profile }) {
  return p.removed
    ? <ActionButton variant="secondary" size="sm" action={removeMember.bind(null, { id: p.id, on: false })}>Restore to community</ActionButton>
    : <ActionButton variant="danger" size="sm" action={removeMember.bind(null, { id: p.id, on: true })} confirm={{ title: `Remove ${p.name} from Community?`, body: "They won't be able to view or post in the community until a teacher restores them. Their classes and exams aren't affected.", cta: "Remove student" }}>Remove from community</ActionButton>;
}
/** Every teacher by name, above what they have posted. */
export const TeacherList = ({ list, me }: { list: (Person & { bio: string; followed: boolean })[]; me: string }) => (
  <section aria-label="All teachers" className="mb-6"><h2 className="mb-3 text-xl">All teachers <span className="num text-base font-normal text-muted">{list.length}</span></h2>
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">{list.map((p) => <li key={p.id} className="flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface p-3"><Link href={`/community/people/${p.id}`} className="group flex min-w-0 flex-1 items-center gap-3"><Avatar name={p.name} photo={p.photo} /><span className="min-w-0"><span className="block font-medium break-words group-hover:text-brand-strong">{p.name}</span><span className="block truncate text-sm text-muted"><Emojis text={p.bio || roleLabel(p.role)} /></span></span></Link>{p.id !== me && <FollowButton id={p.id} on={p.followed} quiet withMessage />}</li>)}</ul></section>
);
export function FollowButton({ id, on, size, quiet, pill, withMessage }: { id: string; on: boolean; size?: "sm" | "md"; quiet?: boolean; /** On a post, where it stands beside other round things. */ pill?: boolean; withMessage?: boolean }) {
  const [now, change] = useInstant(on, (next) => follow({ id, on: next }));
  const btn = <button type="button" aria-pressed={now} className={pill ? cx("tap inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 text-sm font-semibold transition-colors", now ? "bg-sunken text-muted hover:text-ink" : "bg-brand-soft text-brand-strong hover:bg-brand-pale") : quiet ? quietly(now) : buttonClass(now ? "secondary" : "primary", size)} onClick={() => change(!now)}>{now && !quiet && !pill && <Check />}{now ? "Following" : "Follow"}</button>;
  if (!withMessage || !now) return btn;
  return <span className="inline-flex shrink-0 items-center gap-1.5">{btn}<Link href={`/messages/${id}`} aria-label="Message" title="Message" className="grid size-9 place-items-center rounded-full bg-sunken text-ink transition-colors hover:bg-brand-soft hover:text-brand-strong"><MessageCircle className="size-4" aria-hidden /></Link></span>;
}
const normalizeUrl = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
};
/** Lets staff name their collection, change its words, or clear both to take the heading away. */
export function EditPicksHeading({ title = "", about = "" }: { title?: string; about?: string }) {
  const { pending, run } = useAction();
  return <Modal title="Your collection" trigger={<Button variant="secondary" size="sm">{title ? "Edit title" : "Add a title"}</Button>}>{(close) => <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => savePicksHeading({ title: f.get("title"), about: f.get("about") }), close); }}>
    <Field label="Title" hint="Shown above your recommendations. Clear both boxes to remove it."><input name="title" className="field" maxLength={LIMIT.heading} defaultValue={title} placeholder="Books and films I like" /></Field>
    <Field label="What it is about (optional)"><textarea name="about" className="field" rows={5} maxLength={LIMIT.about} defaultValue={about} placeholder="Say in a line or two what students will find here." /></Field>
    <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
  </form>}</Modal>;
}
export function EditBio({ bio, link = "", socials, cta = "Edit profile", variant = "secondary", staff }: { staff?: boolean; bio: string; link?: string; socials?: SocialLinks; cta?: string; variant?: "primary" | "secondary" }) {
  const { pending, run } = useAction(), [words, setWords] = useState(bio);
  return <Modal title="Your bio" trigger={<Button variant={variant}>{cta}</Button>}>{(close) => <form className="space-y-5" onSubmit={(e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(() => saveBio({
      bio: words,
      link: normalizeUrl(f.get("link")),
      socials: {
        github: normalizeUrl(f.get("github")),
        linkedin: normalizeUrl(f.get("linkedin")),
        x: normalizeUrl(f.get("x")),
        instagram: normalizeUrl(f.get("instagram")),
      },
    }), close);
  }}>
    <Field label="About you" hint={<span className="flex justify-between gap-4"><span>Everyone on CodeCitadel can read this. Leave out your phone number and address.</span><span className="num shrink-0">{160 - words.length}</span></span>}><textarea name="bio" className="field" rows={3} maxLength={160} value={words} onChange={(e) => setWords(e.target.value)} placeholder={staff ? "I teach Python and SQL. Ask me about projects and interviews." : "Second year BCA. Learning React and building a mess menu app."} /></Field>
    <div className="space-y-3">
      <p className="font-medium">Social links</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SOCIAL_ITEMS.map((item) => (
          <label key={item.key} className="block">
            <span className="mb-1 flex items-center gap-1.5 text-sm font-medium text-muted"><SocialIcon kind={item.key} className="size-4" />{item.label}</span>
            <input type="text" name={item.key} className="field" maxLength={200} defaultValue={socials?.[item.key] ?? ""} placeholder={item.placeholder} />
          </label>
        ))}
      </div>
    </div>
    <Field label="Website (optional)" hint="Your portfolio or personal page. You can leave it empty."><input type="text" name="link" className="field" maxLength={200} defaultValue={link} placeholder="https://your-site.com" /></Field>
    <Button type="submit" disabled={pending}>Save</Button></form>}</Modal>;
}
/** Asks people without a bio to write one. */
export const AddBio = ({ staff }: { staff?: boolean }) => <Panel className="p-5"><h2 className="text-base!">Who are you?</h2><p className="mt-1 mb-4 text-muted">{staff ? "Write a line about yourself, so students know who you are." : "Write a line about yourself, so classmates know what to ask you."}</p><EditBio staff={staff} bio="" cta="Add your bio" variant="secondary" /></Panel>;
export const PauseButton = ({ p }: { p: Profile }) => p.paused
  ? <ActionButton variant="secondary" size="sm" action={pausePosting.bind(null, { id: p.id, on: false })}>Allow posting again</ActionButton>
  : <ActionButton variant="secondary" size="sm" action={pausePosting.bind(null, { id: p.id, on: true })} confirm={{ title: `Pause posting for ${p.name}?`, body: "They can still read the community, but can't post or reply until you allow it again. Their classes and exams aren't affected.", cta: "Pause posting" }}>Pause posting</ActionButton>;

export function FollowStat({ userId, kind, count }: { userId: string; kind: "followers" | "following"; count: number }) {
  const [people, setPeople] = useState<FollowPerson[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const label = count === 1 ? kind.replace(/s$/, "") : kind;
  const title = kind === "followers" ? "Followers" : "Following";

  async function load() {
    setLoading(true);
    setError("");
    const res = await followList({ id: userId, kind }).catch(() => ({ ok: false as const, message: "The list didn’t load. Check your internet and open it again." }));
    setLoading(false);
    if (!res.ok) setError(res.message);
    else setPeople(res.data ?? []);
  }

  return (
    <Modal
      title={title}
      trigger={
        <button
          type="button"
          onClick={() => void load()}
          className="flex cursor-pointer flex-col-reverse rounded-xl px-3 py-1.5 transition-colors hover:bg-sunken"
        >
          <span className="text-muted">{label}</span>
          <span className="num text-2xl font-semibold">{count}</span>
        </button>
      }
    >
      {(close) => (
        <div className="min-h-32">
          {loading ? (
            <p className="py-8 text-center text-muted">Loading…</p>
          ) : error ? (
            <p className="py-6 text-center text-danger">{error}</p>
          ) : !people?.length ? (
            <p className="py-8 text-center text-muted">{kind === "followers" ? "No followers yet." : "Not following anyone yet."}</p>
          ) : (
            <ul className="max-h-96 space-y-1 overflow-y-auto">
              {people.map((person) => (
                <li key={person.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-sunken">
                  <Link href={`/community/people/${person.id}`} onClick={close} className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={person.name} photo={person.photo} className="size-10 text-sm" />
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium">{person.name}</span>
                      <RoleMark p={person} />
                    </span>
                  </Link>
                  {!person.isMe && <FollowButton id={person.id} on={person.followed} quiet withMessage />}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Opening the activity page is what marks it as read. */
export function Seen() {
  useEffect(() => { void markSeen(); }, []);
  return null;
}

/* ---- Looking after the community ---- */
export function ReviewButtons({ id, what }: { id: string; what: "post" | "reply" }) {
  return <div className="flex gap-2"><ActionButton size="sm" variant="secondary" action={clearReports.bind(null, { id, what })}>Keep it</ActionButton><ActionButton size="sm" variant="danger" action={(what === "post" ? deletePost : deleteReply).bind(null, { id })}>Delete</ActionButton></div>;
}
export const CloseReport = ({ id }: { id: string }) => <ActionButton size="sm" variant="secondary" action={closeReport.bind(null, { id })}>Close report</ActionButton>;
export const CheckOld = () => <ActionButton variant="secondary" action={checkOldPosts}>Check older posts</ActionButton>;
