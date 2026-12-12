"use client";
/* eslint-disable @next/next/no-img-element -- photos are already small, and private to members, so the public optimiser can't be used */
import { Bookmark, Check, Code2, Flag, Heart, ImagePlus, Link2, MessageCircle, MoreHorizontal, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { fmtAgo, fmtDateTime, plural } from "@/lib/format";
import type { FeedPage, Person, PostView, Profile, ReplyView } from "@/server/community";
import { clearReports, createPost, deletePost, deleteReply, follow, likePost, markSeen, pausePosting, replyTo, report, saveBio, savePost } from "@/server/actions/community";
import { ActionButton, CodeInput, Modal, useAction } from "./client";
import Link from "./link";
import { Avatar, Badge, Button, buttonClass, cx, Empty, Field, Panel } from "./ui";

const profileOf = (p: Person) => (p.id ? `/community/people/${p.id}` : "/community");
const RoleMark = ({ role }: { role: Person["role"] }) => (role === "student" ? null : <Badge tone="brand">{role === "teacher" ? "Teacher" : "Office"}</Badge>);

/** Links and #topics become links. Everything stays text until then, so nothing a person types can run. */
function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"]+|(?<=^|\s)#[\p{L}\p{N}_]{2,30})/gu);
  return (
    <p className={cx("prose-text", className)}>{parts.map((p, i) => i % 2 === 0 ? p
      : p.startsWith("#") ? <Link key={i} href={`/community?tag=${encodeURIComponent(p.slice(1).toLowerCase())}`} className="font-medium text-brand-strong hover:underline">{p}</Link>
      : <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow ugc" className="font-medium text-brand-strong underline underline-offset-4">{p.replace(/^https?:\/\/(www\.)?/, "")}</a>)}</p>
  );
}

/* ---- Writing a post ---- */
interface Photo { data: string; width: number; height: number; url: string }
/** Shrinks the photo here, in the browser. That also strips the location and camera details phones store in it. */
async function shrink(file: File): Promise<Photo> {
  const src = await createImageBitmap(file), canvas = document.createElement("canvas");
  let side = 1280, quality = 0.82;
  for (let i = 0; i < 8; i++) {
    const scale = Math.min(1, side / Math.max(src.width, src.height));
    canvas.width = Math.max(1, Math.round(src.width * scale)); canvas.height = Math.max(1, Math.round(src.height * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", quality), data = url.slice(url.indexOf(",") + 1);
    if (data.length * 0.75 < 190_000) return { data, width: canvas.width, height: canvas.height, url };
    if (quality > 0.6) quality -= 0.1; else side = Math.round(side * 0.8);
  }
  throw new Error("too large");
}

function Compose({ name, onPosted }: { name: string; onPosted: (p: PostView) => void }) {
  const { pending, run } = useAction();
  const [text, setText] = useState(""), [code, setCode] = useState<string | null>(null), [photo, setPhoto] = useState<Photo | null>(null), [busy, setBusy] = useState(false), [open, setOpen] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const reset = () => { setText(""); setCode(null); setPhoto(null); setOpen(false); };
  async function pick(file?: File) {
    if (!file) return;
    setBusy(true); setOpen(true);
    try { setPhoto(await shrink(file)); } catch { toast.error("That photo couldn't be opened. Try a JPEG or PNG."); }
    setBusy(false);
  }
  return (
    <Panel className="p-4 sm:p-5">
      <form onSubmit={(e) => { e.preventDefault(); run(() => createPost({ text, code: code ?? "", image: photo && { data: photo.data, width: photo.width, height: photo.height } }), (p) => { if (p) onPosted(p); reset(); }); }}>
        <div className="flex gap-3">
          <Avatar name={name} className="size-10 text-sm" />
          <textarea aria-label="Write a post" className="min-h-11 w-full resize-none bg-transparent py-2 text-lg leading-snug outline-none [field-sizing:content]" rows={open ? 3 : 1} maxLength={1000} placeholder="Share what you're learning" value={text} onFocus={() => setOpen(true)} onChange={(e) => setText(e.target.value)} />
        </div>
        {code !== null && <div className="relative mt-3"><CodeInput aria-label="Code" value={code} onChange={setCode} maxLength={4000} className="min-h-36" placeholder="Paste your code" /><button type="button" aria-label="Remove code" onClick={() => setCode(null)} className="absolute top-2 right-2 grid size-9 place-items-center rounded-lg bg-surface text-muted hover:text-ink"><X className="size-4" /></button></div>}
        {photo && <div className="relative mt-3 overflow-hidden rounded-2xl border border-line"><img src={photo.url} alt="Your photo" className="max-h-96 w-full object-cover" /><button type="button" aria-label="Remove photo" onClick={() => setPhoto(null)} className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-[#020617]/70 text-white"><X className="size-5" /></button></div>}
        <div className="mt-3 flex items-center gap-1 border-t border-line pt-3">
          <input ref={picker} type="file" accept="image/*" className="hidden" aria-label="Choose a photo" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
          <Button variant="quiet" size="sm" disabled={busy} onClick={() => picker.current?.click()}><ImagePlus />{busy ? "Preparing" : "Photo"}</Button>
          <Button variant="quiet" size="sm" onClick={() => { setOpen(true); setCode(code ?? ""); }}><Code2 />Code</Button>
          {text.length > 800 && <span className="num text-sm text-muted">{1000 - text.length}</span>}
          <Button type="submit" size="sm" className="ml-auto px-5!" disabled={pending || busy || (!text.trim() && !code?.trim() && !photo)}>{pending ? "Posting" : "Post"}</Button>
        </div>
      </form>
    </Panel>
  );
}

/* ---- Reading posts ---- */
function Mark({ on, count, label, offLabel, icon: Icon, act, tone }: { on: boolean; count?: number; label: string; offLabel: string; icon: typeof Heart; act: (on: boolean) => Promise<{ ok: boolean; message?: string }>; tone: string }) {
  const [real, setReal] = useState({ on, count }), [now, setNow] = useOptimistic(real), [, start] = useTransition(), [hit, setHit] = useState(0);
  return (
    <button type="button" aria-pressed={now.on} aria-label={now.on ? offLabel : label} className={cx("flex min-h-11 min-w-11 items-center gap-2 rounded-full px-3 font-medium transition-colors", now.on ? tone : "text-muted hover:bg-sunken hover:text-ink")}
      onClick={() => { const next = { on: !now.on, count: now.count === undefined ? undefined : now.count + (now.on ? -1 : 1) }; setHit(hit + 1); start(async () => { setNow(next); const r = await act(next.on); if (r.ok) setReal(next); else toast.error(r.message ?? "That didn't save."); }); }}>
      <Icon key={hit} className={cx("size-5", now.on && "fill-current", hit > 0 && now.on && "animate-[burst_320ms_ease-out]")} aria-hidden />{now.count ? <span className="num">{now.count}</span> : null}
    </button>
  );
}

function Menu({ post, onGone }: { post: PostView; onGone: () => void }) {
  const { pending, run } = useAction(); const [open, setOpen] = useState(false);
  const item = "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left font-medium hover:bg-sunken disabled:opacity-55 [&_svg]:size-5";
  return (
    <Modal title="Post" open={open} onOpenChange={setOpen} trigger={<button aria-label="More" className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><MoreHorizontal className="size-5" /></button>}>
      <button className={item} onClick={async () => { try { await navigator.clipboard.writeText(`${location.origin}/community/${post.id}`); toast.success("Link copied"); } catch { toast.error("Couldn't copy the link."); } setOpen(false); }}><Link2 aria-hidden />Copy link</button>
      {post.canDelete && <button className={cx(item, "text-danger")} disabled={pending} onClick={() => run(() => deletePost({ id: post.id }), () => { setOpen(false); onGone(); })}><Trash2 aria-hidden />Delete post and its replies</button>}
      <button className={item} disabled={pending || post.reported} onClick={() => run(() => report({ id: post.id, what: "post" }), () => setOpen(false))}><Flag aria-hidden />{post.reported ? "You've reported this" : "Report to a teacher"}</button>
    </Modal>
  );
}

export function PostCard({ post, onGone, whole }: { post: PostView; onGone?: () => void; whole?: boolean }) {
  const router = useRouter(), long = !whole && post.text.length > 420;
  return (
    <Panel className="overflow-hidden">
      <div className="p-4 pb-2 sm:p-5 sm:pb-2">
        <div className="flex items-center gap-3">
          <Link href={profileOf(post.author)} tabIndex={-1} aria-hidden><Avatar name={post.author.name} className="size-11 text-base" /></Link>
          <div className="min-w-0 flex-1 leading-snug"><p className="flex items-center gap-2"><Link href={profileOf(post.author)} className="truncate font-semibold hover:underline">{post.author.name}</Link><RoleMark role={post.author.role} /></p><Link href={`/community/${post.id}`} title={fmtDateTime(post.at)} className="text-sm text-muted hover:underline">{fmtAgo(post.at)}</Link></div>
          <Menu post={post} onGone={onGone ?? (() => router.push("/community"))} />
        </div>
        {post.text && <RichText text={long ? `${post.text.slice(0, 380).trimEnd()}…` : post.text} className={cx("mt-3", post.text.length < 90 && !post.code && !post.image ? "text-xl leading-snug" : "text-[1.0625rem]")} />}
        {long && <Link href={`/community/${post.id}`} className="mt-1 inline-block font-medium text-brand-strong hover:underline">Read more</Link>}
        {post.code && <pre className={cx("code-block mt-3", !whole && "max-h-72")}>{post.code}</pre>}
      </div>
      {post.image && <Link href={`/community/${post.id}`} className="mt-2 block bg-sunken" style={{ aspectRatio: Math.max(post.image.width / post.image.height, 0.8) }}><img src={`/api/community/image/${post.image.id}`} alt={post.text ? `Photo with the post: ${post.text.slice(0, 80)}` : `Photo by ${post.author.name}`} width={post.image.width} height={post.image.height} loading="lazy" decoding="async" className="size-full object-cover" /></Link>}
      <div className="flex items-center gap-1 px-2 py-1.5 sm:px-3">
        <Mark on={post.liked} count={post.likes} label="Like" offLabel="Remove like" icon={Heart} tone="text-danger hover:bg-danger-soft" act={(on) => likePost({ id: post.id, on })} />
        <Link href={`/community/${post.id}`} aria-label={plural(post.replies, "reply", "replies")} className="flex min-h-11 min-w-11 items-center gap-2 rounded-full px-3 font-medium text-muted transition-colors hover:bg-sunken hover:text-ink"><MessageCircle className="size-5" aria-hidden />{post.replies > 0 && <span className="num">{post.replies}</span>}</Link>
        <span className="ml-auto"><Mark on={post.saved} label="Save" offLabel="Remove from saved" icon={Bookmark} tone="text-brand-strong hover:bg-brand-soft" act={(on) => savePost({ id: post.id, on })} /></span>
      </div>
    </Panel>
  );
}

/** The list keeps loading as you scroll. `query` is the same filter the server used for the first page. */
export function Feed({ first, query, name, canPost, empty }: { first: FeedPage; query: Record<string, string>; name?: string; canPost?: boolean; empty: ReactNode }) {
  const [posts, setPosts] = useState(first.posts), [next, setNext] = useState(first.next), [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const end = useRef<HTMLDivElement>(null), busy = useRef(false);
  async function more() {
    if (!next || busy.current) return;
    busy.current = true; setState("loading");
    try {
      const r = await fetch(`/api/community/feed?${new URLSearchParams({ ...query, before: next })}`);
      if (!r.ok) throw new Error();
      const page = (await r.json()) as FeedPage;
      setPosts((p) => [...p, ...page.posts.filter((x) => !p.some((y) => y.id === x.id))]); setNext(page.next); setState("idle");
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
      {canPost && name && <Compose name={name} onPosted={(p) => setPosts((x) => [p, ...x])} />}
      {posts.map((p) => <PostCard key={p.id} post={p} onGone={() => setPosts((x) => x.filter((y) => y.id !== p.id))} />)}
      {!posts.length && empty}
      {next && <div ref={end} className="flex min-h-16 items-center justify-center text-muted" role="status">{state === "failed" ? <Button variant="secondary" size="sm" onClick={() => void more()}>Load more</Button> : "Loading more posts"}</div>}
    </div>
  );
}

/* ---- One post and its replies ---- */
export function Replies({ postId, name, first, canReply }: { postId: string; name: string; first: ReplyView[]; canReply: boolean }) {
  const { pending, run } = useAction(); const [replies, setReplies] = useState(first), [text, setText] = useState("");
  return (
    <Panel className="p-4 sm:p-5">
      <h2 className="mb-4 text-lg">{replies.length ? plural(replies.length, "reply", "replies") : "No replies yet"}</h2>
      {canReply && <form className="mb-5 flex gap-3" onSubmit={(e) => { e.preventDefault(); run(() => replyTo({ id: postId, text }), (r) => { if (r) setReplies(r); setText(""); }); }}><Avatar name={name} className="mt-0.5 size-10 text-sm max-sm:hidden" /><textarea className="field resize-none [field-sizing:content]" rows={1} aria-label="Write a reply" placeholder="Write a helpful reply" maxLength={600} value={text} onChange={(e) => setText(e.target.value)} /><Button type="submit" disabled={pending || !text.trim()}>Reply</Button></form>}
      <ul className="space-y-5">{replies.map((r) => (
        <li key={r.id} className="flex animate-[pop_260ms_ease-out] gap-3"><Link href={profileOf(r.author)} tabIndex={-1} aria-hidden><Avatar name={r.author.name} className="size-10 text-sm" /></Link>
          <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-x-2 text-sm"><Link href={profileOf(r.author)} className="font-semibold hover:underline">{r.author.name}</Link><RoleMark role={r.author.role} /><span className="text-muted">{fmtAgo(r.at)}</span></p><RichText text={r.text} className="mt-0.5" /></div>
          {r.canDelete ? <button aria-label="Delete reply" disabled={pending} className="grid size-11 place-items-center rounded-full text-muted hover:bg-sunken hover:text-danger" onClick={() => run(() => deleteReply({ id: r.id }), () => setReplies((x) => x.filter((y) => y.id !== r.id)))}><Trash2 className="size-4.5" /></button>
            : <button aria-label={r.reported ? "Reported" : "Report reply"} disabled={pending || r.reported} className={cx("grid size-11 place-items-center rounded-full hover:bg-sunken", r.reported ? "text-danger" : "text-muted")} onClick={() => run(() => report({ id: r.id, what: "reply" }), () => setReplies((x) => x.map((y) => (y.id === r.id ? { ...y, reported: true } : y))))}><Flag className="size-4.5" /></button>}</li>
      ))}</ul>
    </Panel>
  );
}

/* ---- People ---- */
export function FollowButton({ id, on, size, light }: { id: string; on: boolean; size?: "sm" | "md"; light?: boolean }) {
  const [real, setReal] = useState(on), [now, setNow] = useOptimistic(real), [, start] = useTransition();
  return <button type="button" aria-pressed={now} className={cx(buttonClass(now ? "secondary" : "primary", size), light && "border-0! bg-white! text-[#1e1b4b]!")} onClick={() => start(async () => { setNow(!now); const r = await follow({ id, on: !now }); if (r.ok) setReal(!now); else toast.error(r.message); })}>{now && <Check />}{now ? "Following" : "Follow"}</button>;
}
export function EditBio({ bio }: { bio: string }) {
  const { pending, run } = useAction();
  return <Modal title="Edit profile" trigger={<button type="button" className={cx(buttonClass(), "bg-white! text-[#1e1b4b]!")}>Edit profile</button>}>{(close) => <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => saveBio({ bio: String(new FormData(e.currentTarget).get("bio")) }), close); }}><Field label="About you" hint="Everyone on CodeCitadel can read this. Leave out your phone number and address."><textarea name="bio" className="field" rows={3} maxLength={160} defaultValue={bio} placeholder="What are you learning right now?" /></Field><Button type="submit" disabled={pending}>Save</Button></form>}</Modal>;
}
export const PauseButton = ({ p }: { p: Profile }) => p.paused
  ? <ActionButton variant="secondary" size="sm" action={pausePosting.bind(null, { id: p.id, on: false })}>Allow posting again</ActionButton>
  : <ActionButton variant="secondary" size="sm" action={pausePosting.bind(null, { id: p.id, on: true })} confirm={{ title: `Pause posting for ${p.name}?`, body: "They can still read the community, but can't post or reply until you allow it again. Their classes and exams aren't affected.", cta: "Pause posting" }}>Pause posting</ActionButton>;

/** Opening the activity page is what marks it as read. */
export function Seen() {
  useEffect(() => { void markSeen(); }, []);
  return null;
}

/* ---- Looking after the community ---- */
export function ReviewButtons({ id, what }: { id: string; what: "post" | "reply" }) {
  return <div className="flex gap-2"><ActionButton size="sm" variant="secondary" action={clearReports.bind(null, { id, what })}>Keep it</ActionButton><ActionButton size="sm" variant="danger" action={(what === "post" ? deletePost : deleteReply).bind(null, { id })}>Delete</ActionButton></div>;
}
export const ClosedForExam = () => <Empty title="Closed until your exam ends">The community opens again as soon as you submit. Good luck.</Empty>;
