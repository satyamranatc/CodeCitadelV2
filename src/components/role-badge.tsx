import type { ReactNode } from "react";
import type { Role } from "@/lib/rbac";
import { ROLE_META } from "@/lib/rbac";
import { AETHRIA_TAGLINE, AETHRIA_TITLE } from "@/lib/aethria-fun";
import { cx } from "./ui";

interface RoleStyle {
  pill: string;
  ring: string;
  logo: (cls: string) => ReactNode;
}

const LOOK: Record<Role, RoleStyle> = {
  admin: {
    pill: "bg-brand text-on-brand border-transparent",
    ring: "bg-brand",
    logo: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden>
        <path d="M3.5 17.5L5.5 8.5L10 12.5L12 6L14 12.5L18.5 8.5L20.5 17.5H3.5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="4" y="19" width="16" height="2" rx="1" fill="currentColor" />
      </svg>
    ),
  },
  management: {
    pill: "bg-amber-500/15 text-amber-800 border-amber-500/35 dark:bg-amber-400/15 dark:text-amber-200",
    ring: "bg-amber-400",
    logo: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden>
        <path d="M12 2.5L19.5 5.8V11.6C19.5 16.4 16.3 20.2 12 21.8C7.7 20.2 4.5 16.4 4.5 11.6V5.8L12 2.5Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 7.5L13.2 10.1L16 10.4L13.9 12.3L14.5 15L12 13.6L9.5 15L10.1 12.3L8 10.4L10.8 10.1L12 7.5Z" fill="currentColor" />
      </svg>
    ),
  },
  management_plus: {
    pill: "bg-indigo-500/15 text-indigo-800 border-indigo-500/35 dark:bg-indigo-400/15 dark:text-indigo-200",
    ring: "bg-indigo-500",
    logo: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden>
        <path d="M12 2.5L19.5 5.8V11.6C19.5 16.4 16.3 20.2 12 21.8C7.7 20.2 4.5 16.4 4.5 11.6V5.8L12 2.5Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 8.2V15.8M8.2 12H15.8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    ),
  },
  teacher: {
    pill: "bg-sky-500/15 text-sky-800 border-sky-500/35 dark:bg-sky-400/15 dark:text-sky-200",
    ring: "bg-sky-500",
    logo: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden>
        <path d="M2.5 9.5L12 4.5L21.5 9.5L12 14.5L2.5 9.5Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M6.5 11.8V16.2C6.5 17.8 9 19.2 12 19.2C15 19.2 17.5 17.8 17.5 16.2V11.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M20.5 10.2V15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  fellowship: {
    pill: "bg-emerald-500/15 text-emerald-800 border-emerald-500/35 dark:bg-emerald-400/15 dark:text-emerald-200",
    ring: "bg-emerald-500",
    logo: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden>
        <circle cx="9" cy="9" r="3.5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="15" cy="9" r="3.5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.7" />
        <path d="M4.5 19C4.5 16 7 14.5 12 14.5C17 14.5 19.5 16 19.5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M12 12.2L13.1 10.9C13.6 10.3 13.5 9.4 12.8 9.1C12.4 8.9 12.1 9.1 12 9.4C11.9 9.1 11.6 8.9 11.2 9.1C10.5 9.4 10.4 10.3 10.9 10.9L12 12.2Z" fill="currentColor" />
      </svg>
    ),
  },
  student: {
    pill: "bg-rose-500/12 text-rose-700 border-rose-500/30 dark:bg-rose-400/15 dark:text-rose-200",
    ring: "bg-rose-400",
    logo: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden>
        <path d="M12 20V11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M12 12C12 7.5 15.5 4.5 19.5 4.5C19.5 8.5 16.5 12 12 12Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M12 14.5C12 10.5 8.8 8 5 8C5 11.8 7.8 14.5 12 14.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
    ),
  },
  tester: {
    pill: "bg-fuchsia-500/15 text-fuchsia-800 border-fuchsia-500/35 dark:bg-fuchsia-400/15 dark:text-fuchsia-200",
    ring: "bg-fuchsia-500",
    logo: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden>
        <path d="M9.5 4H14.5M10.5 4V9.2L5.8 17.2C5.2 18.2 5.9 19.5 7.1 19.5H16.9C18.1 19.5 18.8 18.2 18.2 17.2L13.5 9.2V4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M7.6 15.5H16.4L17.6 17.6C17.9 18.1 17.5 18.8 16.9 18.8H7.1C6.5 18.8 6.1 18.1 6.4 17.6L7.6 15.5Z" fill="currentColor" fillOpacity="0.3" />
        <circle cx="11" cy="13.2" r="1" fill="currentColor" />
        <circle cx="13.5" cy="11.5" r="0.8" fill="currentColor" />
      </svg>
    ),
  },
};

/** The one exception to the roles below: Aethria, the AI, with a joke for a title. */
export const AethriaBadge = ({ size = "md" }: { size?: "sm" | "md" }) => (
  <span title={AETHRIA_TAGLINE} className={cx("inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand/25 bg-brand-soft font-semibold whitespace-nowrap text-brand-strong", size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm")}>
    <svg viewBox="0 0 24 24" fill="none" className={cx("shrink-0", size === "sm" ? "size-3.5" : "size-4")} aria-hidden><ellipse cx="12" cy="12" rx="10" ry="4" stroke="currentColor" strokeWidth="1.7" transform="rotate(-24 12 12)" /><path d="M12 6l1.8 4.2L18 12l-4.2 1.8L12 18l-1.8-4.2L6 12l4.2-1.8z" fill="currentColor" /></svg>
    <span>{AETHRIA_TITLE}</span>
  </span>
);
export const AETHRIA_RING = "bg-brand-mid";

/** Matching avatar ring for a profile header. */
export const roleRing = (role: Role) => LOOK[role].ring;

/** Cute branded role pill with a dedicated mini-logo and color palette for every CodeCitadel role. */
export function RoleBadge({
  role,
  size = "md",
  full = true,
  className,
}: {
  role: Role;
  size?: "sm" | "md";
  full?: boolean;
  className?: string;
}) {
  const meta = ROLE_META[role];
  const look = LOOK[role];
  return (
    <span
      title={meta.tagline}
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap",
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm",
        look.pill,
        className,
      )}
    >
      {look.logo(size === "sm" ? "size-3.5 shrink-0" : "size-4 shrink-0")}
      <span>{full ? meta.name : meta.short}</span>
    </span>
  );
}
