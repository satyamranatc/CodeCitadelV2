"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { Check as CheckIcon, Copy, X } from "./icons";
import { LayoutGroup, useDragControls, useMotionValue } from "motion/react";
import * as m from "motion/react-m";
import Link from "./link";
import { unstable_isUnrecognizedActionError as isOldPage, usePathname, useRouter } from "next/navigation";
import { memo, useEffect, useId, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { toast } from "sonner";
import type { Result } from "@/lib/action";
import { Button, buttonClass, cx } from "./ui";

const LOST = "Couldn't reach the server. Check your connection and try again.", OLD = "CodeCitadel was just updated. Refresh this page, then try again.";
/** What to say when a server action never ran. A page left open while the site is updated asks for something the new version doesn't know, and no connection can fix that. */
export const failed = (e: unknown) => ({ ok: false as const, message: isOldPage(e) ? OLD : LOST });
export { isOldPage };

/**
 * Runs a server action, reports the outcome, and says whether it worked. This is plain state on purpose:
 * inside a React transition, one slow save would hold back every page change until it finished.
 */
export function useAction() {
  const [pending, setPending] = useState(false);
  async function run<T>(call: () => Promise<Result<T>>, onDone?: (data: T | undefined) => void) {
    setPending(true);
    try {
      const r = await call();
      if (!r.ok) { toast.error(r.message); return; }
      // More than a few words need longer than the usual four seconds.
      if (r.message) toast.success(r.message, r.message.length > 60 ? { duration: 10_000 } : undefined);
      onDone?.(r.data);
    } catch (e) { toast.error(failed(e).message, isOldPage(e) ? { duration: Infinity, action: { label: "Refresh", onClick: () => location.reload() } } : undefined); }
    finally { setPending(false); }
  }
  return { pending, run: <T,>(call: () => Promise<Result<T>>, onDone?: (data: T | undefined) => void) => void run(call, onDone) };
}
/** Shows a change at once and takes it back if the server refuses. It never holds up page changes either. */
export function useInstant<T>(server: T, save: (next: T) => Promise<{ ok: boolean; message?: string }>) {
  const [mine, setMine] = useState<{ value: T } | null>(null), now = mine ? mine.value : server;
  const change = async (next: T) => {
    setMine({ value: next });
    const r = await save(next).catch(failed);
    if (!r.ok) { setMine({ value: now }); toast.error(r.message ?? "That didn't save."); }
  };
  return [now, (next: T) => void change(next)] as const;
}

/** What a dialog says. While it closes it stays as it was, even if the page has already cleared what it was about. */
export const Still = memo(function Still({ children }: { open: boolean; children: ReactNode }) { return children; }, (_was, now) => !now.open);

/** The box of a dialog. On a phone it follows the finger on its grip, and one let go far enough down leaves from there instead of springing back first. */
function Sheet({ open, close, children, style, ...p }: Omit<ComponentProps<typeof m.div>, "children"> & { open: boolean; close: () => void; children: ReactNode }) {
  const grip = useDragControls(), y = useMotionValue(0);
  // Opened again while it was still leaving: back to its place.
  useEffect(() => { if (open) y.set(0); }, [open, y]);
  return (
    <m.div {...p} style={{ ...style, y }} drag="y" dragListener={false} dragControls={grip} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 1 }} onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 500) { y.stop(); close(); } }}>
      <div aria-hidden onPointerDown={(e) => grip.start(e)} className="-mx-5 flex touch-none justify-center pt-2.5 pb-3 sm:hidden"><span className="h-1.5 w-10 rounded-full bg-line" /></div>
      {children}
    </m.div>
  );
}

/** A centred dialog on larger screens, and a sheet on phones that can be dragged down to close. */
export function Modal({ trigger, title, children, open, onOpenChange, wide }: {
  trigger?: ReactNode; title: string; children: ReactNode | ((close: () => void) => ReactNode); open?: boolean; onOpenChange?: (o: boolean) => void; wide?: boolean;
}) {
  const [inner, setInner] = useState(false);
  const isOpen = open ?? inner, set = onOpenChange ?? setInner;
  return (
    <Dialog.Root open={isOpen} onOpenChange={set}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="veil fixed inset-0 z-40 bg-[#020617]/45" />
        <Dialog.Content asChild aria-describedby={undefined} /* Escape first closes the list under an @, and only then the window. */ onEscapeKeyDown={(e) => { if (document.querySelector("[data-names]")) e.preventDefault(); }}
          /* Closing a notice doesn't close the window under it. */ onInteractOutside={(e) => { if ((e.target as Element | null)?.closest?.("[data-sonner-toaster]")) e.preventDefault(); }}>
          <Sheet open={isOpen} close={() => set(false)} className={cx("sheet fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-surface px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:p-7", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
            <Still open={isOpen}><div className="mb-5 flex items-start justify-between gap-4">
              <Dialog.Title className="text-xl">{title}</Dialog.Title>
              <Dialog.Close className="-mt-1.5 -mr-2 grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken" aria-label="Close"><X className="size-5" /></Dialog.Close>
            </div>
            {typeof children === "function" ? children(() => set(false)) : children}</Still>
          </Sheet>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type BtnLook = Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">;
/** One-click action, or with `confirm` set, a short dialog that says what will happen first. */
export function ActionButton({ action, children, confirm, goTo, variant, size, className }: BtnLook & {
  action: () => Promise<Result<unknown>>; children: ReactNode; goTo?: string; confirm?: { title: string; body: string; cta: string };
}) {
  const { pending, run } = useAction();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const go = () => run(action, () => { setOpen(false); if (goTo) router.push(goTo); });
  if (!confirm) return <Button variant={variant} size={size} className={className} disabled={pending} onClick={go}>{children}</Button>;
  return (
    <Modal title={confirm.title} open={open} onOpenChange={setOpen} trigger={<Button variant={variant} size={size} className={className}>{children}</Button>}>
      <p className="text-muted">{confirm.body}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
        <Button variant={variant === "danger" ? "danger" : "primary"} disabled={pending} onClick={go}>{confirm.cta}</Button>
      </div>
    </Modal>
  );
}

export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={cx(buttonClass("secondary", "sm"), className)} onClick={async () => {
      try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { toast.error(`Copy it by hand: ${text}`); }
    }}>{done ? <CheckIcon /> : <Copy />}{done ? "Copied" : label}</button>
  );
}

/** Scrolls a row of tabs sideways, never the page, so the current one is visible. */
function intoView(el: HTMLElement | null) {
  const row = el?.closest("nav");
  if (el && row) row.scrollLeft = el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2;
}

export function Tabs({ items }: { items: { href: string; label: string; live?: boolean; /** Pages that belong to this tab but live at another address. */ also?: string }[] }) {
  const path = usePathname(), id = useId();
  // The longest match wins, so /classes/1 isn't highlighted while on /classes/1/people.
  const current = items.flatMap((i) => [i.href, i.also].filter((at): at is string => Boolean(at) && (path === at || path.startsWith(`${at}/`))).map((at) => ({ at, href: i.href }))).sort((a, b) => b.at.length - a.at.length)[0]?.href;
  return (
    <m.nav layoutRoot className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 mb-5 flex overflow-x-auto overscroll-x-contain border-b border-line bg-bg px-4 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:mb-8 lg:px-0">
      <LayoutGroup id={id}><ul className={cx("flex gap-1", items.length > 5 && "max-lg:pr-5")}>
        {items.map((i) => (
          <li key={i.href} ref={current === i.href ? intoView : undefined}><Link href={i.href} aria-current={current === i.href ? "page" : undefined} className={cx("relative flex min-h-11 items-center gap-2 px-3 font-medium whitespace-nowrap transition-colors", current === i.href ? "text-brand-strong" : "text-muted hover:text-ink")}>
            {current === i.href && <m.span layoutId="tab" aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-brand" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            {i.label}{i.live && <span className="size-2 animate-[pulse-dot_1.6s_infinite] rounded-full bg-danger" role="img" aria-label="live now" />}
          </Link></li>
        ))}
      </ul></LayoutGroup>
      {/* Fades out at the edge of a phone, so it shows there is more to the right. */}
      {items.length > 5 && <span aria-hidden className="pointer-events-none sticky -right-4 -ml-12 w-12 shrink-0 bg-linear-to-l from-bg to-transparent sm:-right-8 lg:hidden" />}
    </m.nav>
  );
}

/** Plain textarea with the two things code needs: Tab indents, and Enter keeps the indentation. */
export function CodeInput({ value, onChange, className, ...p }: Omit<ComponentProps<"textarea">, "onChange" | "value"> & { value: string; onChange: (v: string) => void }) {
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget, { selectionStart: s, selectionEnd: end } = el;
    let insert = "";
    if (e.key === "Tab" && !e.shiftKey) insert = "    ";
    else if (e.key === "Enter") {
      const line = value.slice(value.lastIndexOf("\n", s - 1) + 1, s);
      insert = "\n" + (line.match(/^\s*/)?.[0] ?? "") + (/[:{([]\s*$/.test(line) ? "    " : "");
    } else if (e.key === "Escape") { el.blur(); return; } // keyboard users need a way out of the Tab trap
    if (!insert) return;
    e.preventDefault();
    onChange(value.slice(0, s) + insert + value.slice(end));
    requestAnimationFrame(() => el.setSelectionRange(s + insert.length, s + insert.length));
  }
  return <textarea spellCheck={false} autoCapitalize="off" autoCorrect="off" value={value} onKeyDown={onKeyDown} onChange={(e) => onChange(e.target.value)}
    className={cx("field min-h-56 resize-y font-mono text-sm leading-relaxed [tab-size:4]", className)} {...p} />;
}

/** Edits a short list of links: Drive files, repos, videos. */
export function LinkFields({ value, onChange, most = 10 }: { value: { label: string; url: string }[]; onChange: (v: { label: string; url: string }[]) => void; most?: number }) {
  const set = (i: number, patch: object) => onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div>
      <span className="mb-1.5 block font-medium">Links</span>
      {value.map((l, i) => (
        <div key={i} className="mb-2 flex gap-2">
          <input className="field w-2/5" aria-label={`Name of link ${i + 1}`} placeholder="Name" value={l.label} onChange={(e) => set(i, { label: e.target.value })} />
          <input className="field" type="url" aria-label={`Address of link ${i + 1}`} placeholder="https://" value={l.url} onChange={(e) => set(i, { url: e.target.value })} />
          <button type="button" aria-label={`Remove link ${i + 1}`} className="grid w-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken" onClick={() => onChange(value.filter((_, j) => j !== i))}><X className="size-4" /></button>
        </div>
      ))}
      {value.length < most && <Button variant="quiet" size="sm" onClick={() => onChange([...value, { label: "", url: "" }])}>Add a link</Button>}
    </div>
  );
}
